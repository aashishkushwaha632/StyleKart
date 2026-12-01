import mongoose from 'mongoose';
import Order from '../models/Order.js';
import ProductStock from '../models/ProductStock.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS, ORDER_STATUS, PAYMENT_STATUS } from '../utils/constants.js';

const ALLOWED_TRANSITIONS = {
  [ORDER_STATUS.PENDING]: [
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.PROCESSING,
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.CANCELLED
  ],
  [ORDER_STATUS.CONFIRMED]: [
    ORDER_STATUS.PROCESSING,
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.CANCELLED
  ],
  [ORDER_STATUS.PROCESSING]: [
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.CANCELLED
  ],
  [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.CANCELLED]: []
};

/**
 * GET /api/admin/orders
 * Lists all orders with pagination, status filter, orderNumber search,
 * and populated customer info.
 */
export const getAdminOrders = async (req, res, next) => {
  try {
    const { status = 'all', search = '' } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = {};

    if (status && status.toLowerCase() !== 'all') {
      if (!Object.values(ORDER_STATUS).includes(status)) {
        return sendError(res, HTTP_STATUS.BAD_REQUEST, `Invalid order status filter "${status}"`);
      }
      filter.status = status;
    }

    if (search && search.trim() !== '') {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.orderNumber = { $regex: escaped, $options: 'i' };
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email')
        .select('-idempotencyKey -__v')
        .lean(),
      Order.countDocuments(filter)
    ]);

    return sendSuccess(res, HTTP_STATUS.OK, 'Admin orders retrieved successfully', {
      orders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/orders/:id
 * Returns full order details and customer info.
 */
export const getAdminOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, `Invalid order ID format: "${id}"`);
    }

    const order = await Order.findById(id)
      .populate('user', 'name email createdAt')
      .select('-idempotencyKey -__v')
      .lean();

    if (!order) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Order with ID "${id}" not found`);
    }

    return sendSuccess(res, HTTP_STATUS.OK, `Order #${order.orderNumber} retrieved`, order);
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/orders/:id/status
 * Updates order status (and optionally paymentStatus) with strict transition checks
 * and transactional stock restoration when cancelling an order.
 */
export const updateAdminOrderStatus = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { id } = req.params;
    const { status, paymentStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, `Invalid order ID format: "${id}"`);
    }

    if (!status && !paymentStatus) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Provide status or paymentStatus to update');
    }

    if (status !== undefined && !Object.values(ORDER_STATUS).includes(status)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, `Invalid order status: "${status}"`);
    }

    if (paymentStatus !== undefined && !Object.values(PAYMENT_STATUS).includes(paymentStatus)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, `Invalid payment status: "${paymentStatus}"`);
    }

    session.startTransaction();

    const order = await Order.findById(id).session(session);
    if (!order) {
      await session.abortTransaction();
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Order with ID "${id}" not found`);
    }

    const previousStatus = order.status;

    // 1. Validate order status transition
    if (status !== undefined && status !== previousStatus) {
      const allowed = ALLOWED_TRANSITIONS[previousStatus] || [];
      if (!allowed.includes(status)) {
        await session.abortTransaction();
        return sendError(
          res,
          HTTP_STATUS.CONFLICT,
          `Cannot transition order from "${previousStatus}" to "${status}"`
        );
      }

      // Restore stock exactly once when transitioning into cancelled
      if (status === ORDER_STATUS.CANCELLED) {
        for (const item of order.items) {
          await ProductStock.restoreStock(item.productId, item.quantity, session);
        }
      }

      order.status = status;
    }

    // 2. Validate payment status update
    if (paymentStatus !== undefined && paymentStatus !== order.paymentStatus) {
      if (order.status === ORDER_STATUS.CANCELLED && paymentStatus === PAYMENT_STATUS.PAID) {
        await session.abortTransaction();
        return sendError(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Cancelled orders cannot be marked as paid'
        );
      }
      if (order.paymentStatus === PAYMENT_STATUS.PAID && paymentStatus === PAYMENT_STATUS.UNPAID) {
        await session.abortTransaction();
        return sendError(
          res,
          HTTP_STATUS.CONFLICT,
          'Paid orders cannot be reverted to unpaid'
        );
      }
      if (
        paymentStatus === PAYMENT_STATUS.REFUNDED &&
        order.paymentStatus !== PAYMENT_STATUS.PAID &&
        order.status !== ORDER_STATUS.CANCELLED
      ) {
        await session.abortTransaction();
        return sendError(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Only paid or cancelled orders can be marked as refunded'
        );
      }
      order.paymentStatus = paymentStatus;
    }

    await order.save({ session });
    await session.commitTransaction();

    const populated = await Order.findById(order._id)
      .populate('user', 'name email')
      .select('-idempotencyKey -__v')
      .lean();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Order #${order.orderNumber} updated successfully`,
      populated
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
