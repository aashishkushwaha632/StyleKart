import Cart from '../models/Cart.js';
import { productService } from '../services/productService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';

// Maximum quantity per product line item
const MAX_QUANTITY = 50;

/**
 * Helper: Format cart for API response
 * Computes subtotal per item + grand total
 */
const formatCartResponse = (cart) => {
  const items = cart.items.map((item) => ({
    productId: item.productId,
    name: item.name,
    price: item.price,
    image: item.image,
    category: item.category,
    quantity: item.quantity,
    selectedSize: item.selectedSize,
    selectedColor: item.selectedColor,
    subtotal: parseFloat((item.price * item.quantity).toFixed(2))
  }));

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const total = parseFloat(items.reduce((sum, i) => sum + i.subtotal, 0).toFixed(2));

  return {
    cartId: cart._id,
    userId: cart.user,
    items,
    totalItems,
    total,
    updatedAt: cart.updatedAt
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/cart
// Retrieve the current user's cart with item details and totals
// ─────────────────────────────────────────────────────────────────────────────
export const getCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.userId });

    // If no cart exists yet, return empty cart structure
    if (!cart) {
      return sendSuccess(res, HTTP_STATUS.OK, 'Cart is empty', {
        cartId: null,
        userId: req.userId,
        items: [],
        totalItems: 0,
        total: 0
      });
    }

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Cart retrieved successfully (${cart.items.length} item${cart.items.length !== 1 ? 's' : ''})`,
      formatCartResponse(cart)
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/cart/add
// Add a product to cart (or increment quantity if already present)
// Body: { productId: Number, quantity?: Number, selectedSize?: String, selectedColor?: String }
// ─────────────────────────────────────────────────────────────────────────────
export const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1, selectedSize = '', selectedColor = '' } = req.body;

    // ── Validate productId ──────────────────────────────────────────────
    if (productId === undefined || productId === null) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'productId is required');
    }
    const numericProductId = parseInt(productId, 10);
    if (isNaN(numericProductId) || numericProductId <= 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'productId must be a positive integer');
    }

    // ── Validate quantity ───────────────────────────────────────────────
    const numericQty = parseInt(quantity, 10);
    if (isNaN(numericQty) || numericQty <= 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'quantity must be a positive integer (minimum 1)');
    }
    if (numericQty > MAX_QUANTITY) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, `quantity cannot exceed ${MAX_QUANTITY} per product`);
    }

    // ── Verify product exists in data store (source of truth for price) ─
    const product = await productService.getProductById(numericProductId);
    if (!product) {
      return sendError(
        res,
        HTTP_STATUS.NOT_FOUND,
        `Product with ID ${numericProductId} not found`
      );
    }

    // ── Find or create user's cart ──────────────────────────────────────
    let cart = await Cart.findOne({ user: req.userId });
    if (!cart) {
      cart = new Cart({ user: req.userId, items: [] });
    }

    // ── Check if product already in cart ───────────────────────────────
    const existingItemIndex = cart.items.findIndex(
      (item) => item.productId === numericProductId
    );

    if (existingItemIndex > -1) {
      // Product already exists: increment quantity
      const newQty = cart.items[existingItemIndex].quantity + numericQty;

      if (newQty > MAX_QUANTITY) {
        return sendError(
          res,
          HTTP_STATUS.BAD_REQUEST,
          `Total quantity would exceed the maximum of ${MAX_QUANTITY} units for this product. Current quantity: ${cart.items[existingItemIndex].quantity}`
        );
      }

      cart.items[existingItemIndex].quantity = newQty;
      // Update size/color if newly provided
      if (selectedSize) cart.items[existingItemIndex].selectedSize = selectedSize;
      if (selectedColor) cart.items[existingItemIndex].selectedColor = selectedColor;

      await cart.save();

      return sendSuccess(
        res,
        HTTP_STATUS.OK,
        `Quantity updated for "${product.name}" in your cart`,
        formatCartResponse(cart)
      );
    }

    // ── New item: add to cart ───────────────────────────────────────────
    cart.items.push({
      productId: numericProductId,
      name: product.name,
      price: product.price,          // ← always from server
      image: product.image,
      category: product.category || '',
      quantity: numericQty,
      selectedSize: selectedSize || (product.sizes && product.sizes[0]) || '',
      selectedColor: selectedColor || (product.colors && product.colors[0]) || ''
    });

    await cart.save();

    return sendSuccess(
      res,
      HTTP_STATUS.CREATED,
      `"${product.name}" added to your cart`,
      formatCartResponse(cart)
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PUT /api/cart/update
// Update the quantity of a specific product in the cart
// Body: { productId: Number, quantity: Number }
// ─────────────────────────────────────────────────────────────────────────────
export const updateCartItem = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;

    // ── Validate inputs ─────────────────────────────────────────────────
    if (productId === undefined || productId === null) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'productId is required');
    }
    const numericProductId = parseInt(productId, 10);
    if (isNaN(numericProductId) || numericProductId <= 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'productId must be a positive integer');
    }
    if (quantity === undefined || quantity === null) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'quantity is required');
    }
    const numericQty = parseInt(quantity, 10);
    if (isNaN(numericQty) || numericQty <= 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'quantity must be a positive integer (minimum 1)');
    }
    if (numericQty > MAX_QUANTITY) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, `quantity cannot exceed ${MAX_QUANTITY} per product`);
    }

    // ── Find cart ───────────────────────────────────────────────────────
    const cart = await Cart.findOne({ user: req.userId });
    if (!cart || cart.items.length === 0) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Your cart is empty');
    }

    // ── Find item in cart ───────────────────────────────────────────────
    const itemIndex = cart.items.findIndex((i) => i.productId === numericProductId);
    if (itemIndex === -1) {
      return sendError(
        res,
        HTTP_STATUS.NOT_FOUND,
        `Product ID ${numericProductId} is not in your cart`
      );
    }

    // ── Verify product still exists ─────────────────────────────────────
    const product = await productService.getProductById(numericProductId);
    if (!product) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Product ID ${numericProductId} no longer exists`);
    }

    // ── Update quantity and refresh price from server ───────────────────
    cart.items[itemIndex].quantity = numericQty;
    cart.items[itemIndex].price = product.price; // Keep price fresh from data

    await cart.save();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Quantity updated to ${numericQty} for "${cart.items[itemIndex].name}"`,
      formatCartResponse(cart)
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/cart/remove/:productId
// Remove a single product from the cart
// ─────────────────────────────────────────────────────────────────────────────
export const removeFromCart = async (req, res, next) => {
  try {
    const numericProductId = parseInt(req.params.productId, 10);

    if (isNaN(numericProductId) || numericProductId <= 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'productId must be a positive integer');
    }

    const cart = await Cart.findOne({ user: req.userId });
    if (!cart || cart.items.length === 0) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Your cart is empty');
    }

    const itemIndex = cart.items.findIndex((i) => i.productId === numericProductId);
    if (itemIndex === -1) {
      return sendError(
        res,
        HTTP_STATUS.NOT_FOUND,
        `Product ID ${numericProductId} is not in your cart`
      );
    }

    const removedName = cart.items[itemIndex].name;
    cart.items.splice(itemIndex, 1);
    await cart.save();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `"${removedName}" removed from your cart`,
      formatCartResponse(cart)
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/cart/clear
// Remove all items from the current user's cart
// ─────────────────────────────────────────────────────────────────────────────
export const clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.userId });

    if (!cart || cart.items.length === 0) {
      return sendSuccess(res, HTTP_STATUS.OK, 'Cart is already empty', {
        items: [],
        totalItems: 0,
        total: 0
      });
    }

    cart.items = [];
    await cart.save();

    return sendSuccess(res, HTTP_STATUS.OK, 'Cart cleared successfully', {
      items: [],
      totalItems: 0,
      total: 0
    });
  } catch (err) {
    next(err);
  }
};
