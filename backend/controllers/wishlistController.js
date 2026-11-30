import Wishlist from '../models/Wishlist.js';
import { productService } from '../services/productService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Helper: Format wishlist for API response
 */
const formatWishlistResponse = (wishlist) => ({
  wishlistId: wishlist._id,
  userId: wishlist.user,
  products: wishlist.products,
  count: wishlist.products.length,
  updatedAt: wishlist.updatedAt
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/wishlist
// Retrieve the current user's complete wishlist
// ─────────────────────────────────────────────────────────────────────────────
export const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.userId });

    if (!wishlist) {
      return sendSuccess(res, HTTP_STATUS.OK, 'Wishlist is empty', {
        wishlistId: null,
        userId: req.userId,
        products: [],
        count: 0
      });
    }

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Wishlist retrieved (${wishlist.products.length} item${wishlist.products.length !== 1 ? 's' : ''})`,
      formatWishlistResponse(wishlist)
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/wishlist/add
// Add a product to the wishlist (duplicates are prevented)
// Body: { productId: Number }
// ─────────────────────────────────────────────────────────────────────────────
export const addToWishlist = async (req, res, next) => {
  try {
    const { productId } = req.body;

    // ── Validate productId ──────────────────────────────────────────────
    if (productId === undefined || productId === null) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'productId is required');
    }
    const numericProductId = parseInt(productId, 10);
    if (isNaN(numericProductId) || numericProductId <= 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'productId must be a positive integer');
    }

    // ── Verify product exists ───────────────────────────────────────────
    const product = await productService.getProductById(numericProductId);
    if (!product) {
      return sendError(
        res,
        HTTP_STATUS.NOT_FOUND,
        `Product with ID ${numericProductId} not found`
      );
    }

    // ── Find or create user's wishlist ──────────────────────────────────
    let wishlist = await Wishlist.findOne({ user: req.userId });
    if (!wishlist) {
      wishlist = new Wishlist({ user: req.userId, products: [] });
    }

    // ── Prevent duplicates ──────────────────────────────────────────────
    const alreadyInWishlist = wishlist.products.some(
      (p) => p.productId === numericProductId
    );
    if (alreadyInWishlist) {
      return sendError(
        res,
        HTTP_STATUS.CONFLICT,
        `"${product.name}" is already in your wishlist`
      );
    }

    // ── Add to wishlist ─────────────────────────────────────────────────
    wishlist.products.push({
      productId: numericProductId,
      name: product.name,
      price: product.price,
      image: product.image,
      category: product.category || '',
      originalPrice: product.originalPrice || product.price,
      rating: product.rating || 0,
      tag: product.tag || '',
      addedAt: new Date()
    });

    await wishlist.save();

    return sendSuccess(
      res,
      HTTP_STATUS.CREATED,
      `"${product.name}" added to your wishlist`,
      formatWishlistResponse(wishlist)
    );
  } catch (err) {
    next(err);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/wishlist/remove/:productId
// Remove a product from the wishlist
// ─────────────────────────────────────────────────────────────────────────────
export const removeFromWishlist = async (req, res, next) => {
  try {
    const numericProductId = parseInt(req.params.productId, 10);

    if (isNaN(numericProductId) || numericProductId <= 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'productId must be a positive integer');
    }

    const wishlist = await Wishlist.findOne({ user: req.userId });

    if (!wishlist || wishlist.products.length === 0) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, 'Your wishlist is empty');
    }

    const itemIndex = wishlist.products.findIndex(
      (p) => p.productId === numericProductId
    );

    if (itemIndex === -1) {
      return sendError(
        res,
        HTTP_STATUS.NOT_FOUND,
        `Product ID ${numericProductId} is not in your wishlist`
      );
    }

    const removedName = wishlist.products[itemIndex].name;
    wishlist.products.splice(itemIndex, 1);
    await wishlist.save();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `"${removedName}" removed from your wishlist`,
      formatWishlistResponse(wishlist)
    );
  } catch (err) {
    next(err);
  }
};
