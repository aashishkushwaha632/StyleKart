import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import ProductStock from '../models/ProductStock.js';
import { productService } from '../services/productService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import {
  HTTP_STATUS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  CANCELLABLE_STATUSES,
  SHIPPING_THRESHOLD,
  SHIPPING_CHARGE,
  DEFAULT_PRODUCT_STOCK
} from '../utils/constants.js';

// ─────────────────────────────────────────────────────────────────────────────
// Helper: Validate shipping address fields
// ─────────────────────────────────────────────────────────────────────────────
const validateShippingAddress = (addr) => {
  if (!addr || typeof addr !== 'object') {
    return 'shippingAddress is required';
  }
  const required = ['fullName', 'phone', 'addressLine1', 'city', 'state', 'pincode'];
  for (const field of required) {
    if (!addr[field] || String(addr[field]).trim() === '') {
      return `shippingAddress.${field} is required`;
    }
  }
  if (!/^\d{6}$/.test(String(addr.pincode).trim())) {
    return 'shippingAddress.pincode must be a 6-digit number';
  }
  if (!/^\d{10}$/.test(String(addr.phone).trim())) {
    return 'shippingAddress.phone must be a 10-digit number';
  }
  return null; // valid
};

// ─────────────────────────────────────────────────────────────────────────────
// Helper: Format a single order for API response
// ─────────────────────────────────────────────────────────────────────────────
const formatOrder = (order) => ({
  orderId: order._id,
  orderNumber: order.orderNumber,
  status: order.status,
  paymentStatus: order.paymentStatus,
  paymentMethod: order.paymentMethod,
  items: order.items,
  shippingAddress: order.shippingAddress,
  subtotal: order.subtotal,
  shippingCharge: order.shippingCharge,
  discount: order.discount,
  total: order.total,
  notes: order.notes,
  createdAt: order.createdAt,
  updatedAt: order.updatedAt
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/checkout
// ─────────────────────────────────────────────────────────────────────────────
export const checkout = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const { shippingAddress, paymentMethod = 'cod', notes = '', idempotencyKey } = req.body;

    // ── 1. Validate shipping address ────────────────────────────────────────
    const addressError = validateShippingAddress(shippingAddress);
    if (addressError) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, addressError);
    }

    // ── 2. Idempotency check: prevent duplicate order on retry ───────────────
    if (idempotencyKey) {
      const existing = await Order.findOne({
        user: req.userId,
        idempotencyKey
      });
      if (existing) {
        return sendSuccess(
          res,
          HTTP_STATUS.OK,
          'Order already placed (duplicate request detected)',
          formatOrder(existing)
        );
      }
    }

    // ── 3. Load user's cart ─────────────────────────────────────────────────
    const cart = await Cart.findOne({ user: req.userId });
    if (!cart || cart.items.length === 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Your cart is empty. Add products before checking out.');
    }

    // ── 4. Validate every cart item against live product data & stock ────────
    const enrichedItems = [];
    const stockChecks = []; // { productId, qty, currentStock }

    for (const cartItem of cart.items) {
      // 4a. Verify product still exists
      const product = await productService.getProductById(cartItem.productId);
      if (!product) {
        return sendError(
          res,
          HTTP_STATUS.BAD_REQUEST,
          `Product "${cartItem.name}" (ID: ${cartItem.productId}) is no longer available. Please update your cart.`
        );
      }

      // 4b. Check stock
      const currentStock = await ProductStock.getStock(cartItem.productId);
      if (currentStock < cartItem.quantity) {
        return sendError(
          res,
          HTTP_STATUS.BAD_REQUEST,
          `Insufficient stock for "${product.name}". Available: ${currentStock}, Requested: ${cartItem.quantity}.`
        );
      }

      // 4c. Build enriched item with LIVE price (never from frontend/cart)
      const subtotal = parseFloat((product.price * cartItem.quantity).toFixed(2));
      enrichedItems.push({
        productId: cartItem.productId,
        name: product.name,
        image: product.image,
        category: product.category || '',
        price: product.price,
        originalPrice: product.originalPrice || product.price,
        quantity: cartItem.quantity,
        subtotal,
        selectedSize: cartItem.selectedSize || '',
        selectedColor: cartItem.selectedColor || ''
      });

      stockChecks.push({ productId: cartItem.productId, qty: cartItem.quantity });
    }

    // ── 5. Calculate totals on backend (never trust frontend) ────────────────
    const subtotal = parseFloat(
      enrichedItems.reduce((sum, i) => sum + i.subtotal, 0).toFixed(2)
    );
    const shippingCharge = subtotal >= SHIPPING_THRESHOLD ? 0 : SHIPPING_CHARGE;
    const discount = 0; // coupon system in future stage
    const total = parseFloat((subtotal + shippingCharge - discount).toFixed(2));

    // ── 6. Run stock decrement + order creation inside a transaction ─────────
    session.startTransaction();

    // 6a. Decrement stock for all items atomically
    for (const { productId, qty } of stockChecks) {
      const success = await ProductStock.decrementStock(productId, qty, session);
      if (!success) {
        await session.abortTransaction();
        const product = await productService.getProductById(productId);
        return sendError(
          res,
          HTTP_STATUS.BAD_REQUEST,
          `Stock just sold out for "${product?.name || 'ID: ' + productId}". Please reduce quantity.`
        );
      }
    }

    // 6b. Create the order document
    const [newOrder] = await Order.create(
      [
        {
          user: req.userId,
          items: enrichedItems,
          shippingAddress: {
            fullName: shippingAddress.fullName.trim(),
            phone: shippingAddress.phone.trim(),
            addressLine1: shippingAddress.addressLine1.trim(),
            addressLine2: (shippingAddress.addressLine2 || '').trim(),
            city: shippingAddress.city.trim(),
            state: shippingAddress.state.trim(),
            pincode: shippingAddress.pincode.trim(),
            country: (shippingAddress.country || 'India').trim()
          },
          subtotal,
          shippingCharge,
          discount,
          total,
          status: ORDER_STATUS.PENDING,
          paymentStatus: PAYMENT_STATUS.UNPAID,
          paymentMethod: paymentMethod || 'cod',
          notes: notes.trim(),
          idempotencyKey: idempotencyKey || null
        }
      ],
      { session }
    );

    // 6c. Clear the user's cart after successful order creation
    cart.items = [];
    await cart.save({ session });

    // 6d. Commit transaction
    await session.commitTransaction();

    return sendSuccess(
      res,
      HTTP_STATUS.CREATED,
      `Order placed successfully! Order #${newOrder.orderNumber}`,
      formatOrder(newOrder)
    );
  } catch (err) {
    // Abort the transaction on any error to prevent partial data
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    next(err);
  } finally {
    session.endSession();
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/my-orders
// Returns all orders for the authenticated user (newest first, paginated)
// ─────────────────────────────────────────────────────────────────────────────
export const getMyOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      Order.find({ user: req.userId })
        .sort({ createdAt: -1 }) // newest first
        .skip(skip)
        .limit(limit)
        .select('-idempotencyKey -__v'),
      Order.countDocuments({ user: req.userId })
    ]);

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `${total} order${total !== 1 ? 's' : ''} found`,
      {
        orders: orders.map(formatOrder),
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          hasNextPage: page * limit < total,
          hasPrevPage: page > 1
        }
      }
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/:id
// Get complete details of one order (must belong to authenticated user)
// ─────────────────────────────────────────────────────────────────────────────
export const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, `Invalid order ID format: "${id}"`);
    }

    const order = await Order.findById(id).select('-idempotencyKey -__v');

    if (!order) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Order with ID "${id}" not found`);
    }

    // Security: Verify this order belongs to the requesting user
    if (order.user.toString() !== req.userId.toString()) {
      return sendError(
        res,
        HTTP_STATUS.FORBIDDEN,
        'Access denied. This order does not belong to your account.'
      );
    }

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Order #${order.orderNumber} retrieved successfully`,
      formatOrder(order)
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/orders/cancel/:id
// Cancel an order (only by owner, only if status is pending/confirmed)
// Restores product stock exactly once after successful cancellation.
// ─────────────────────────────────────────────────────────────────────────────
export const cancelOrder = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;

    // ── 1. Validate ObjectId ────────────────────────────────────────────────
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, `Invalid order ID format: "${id}"`);
    }

    // ── 2. Find the order ───────────────────────────────────────────────────
    const order = await Order.findById(id);
    if (!order) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Order with ID "${id}" not found`);
    }

    // ── 3. Ownership check ──────────────────────────────────────────────────
    if (order.user.toString() !== req.userId.toString()) {
      return sendError(
        res,
        HTTP_STATUS.FORBIDDEN,
        'Access denied. You can only cancel your own orders.'
      );
    }

    // ── 4. Status eligibility check ─────────────────────────────────────────
    if (order.status === ORDER_STATUS.CANCELLED) {
      return sendError(res, HTTP_STATUS.CONFLICT, 'This order has already been cancelled.');
    }
    if (order.status === ORDER_STATUS.DELIVERED) {
      return sendError(res, HTTP_STATUS.CONFLICT, 'Delivered orders cannot be cancelled.');
    }
    if (!CANCELLABLE_STATUSES.includes(order.status)) {
      return sendError(
        res,
        HTTP_STATUS.CONFLICT,
        `Orders in "${order.status}" status cannot be cancelled. Only pending or confirmed orders can be cancelled.`
      );
    }

    // ── 5. Cancel order + restore stock inside a transaction ─────────────────
    session.startTransaction();

    // 5a. Update order status to CANCELLED
    order.status = ORDER_STATUS.CANCELLED;
    await order.save({ session });

    // 5b. Restore stock for each item (exactly once)
    for (const item of order.items) {
      await ProductStock.restoreStock(item.productId, item.quantity, session);
    }

    await session.commitTransaction();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Order #${order.orderNumber} has been cancelled and stock restored.`,
      formatOrder(order)
    );
  } catch (err) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    next(err);
  } finally {
    session.endSession();
  }
};
