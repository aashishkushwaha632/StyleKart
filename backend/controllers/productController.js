import { productService } from '../services/productService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Product Controller
 * ------------------
 * Handles incoming HTTP requests for products.
 */

// GET /api/products
export const getProducts = async (req, res, next) => {
  try {
    const { search, category, minPrice, maxPrice, sort } = req.query;

    // Validate min/max price if both provided
    if (minPrice && maxPrice && parseFloat(minPrice) > parseFloat(maxPrice)) {
      return sendError(
        res,
        HTTP_STATUS.BAD_REQUEST,
        'Invalid price filter: Minimum price cannot exceed Maximum price'
      );
    }

    const products = await productService.getAllProducts({
      search,
      category,
      minPrice,
      maxPrice,
      sort
    });

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Successfully retrieved ${products.length} products`,
      products,
      { count: products.length }
    );
  } catch (error) {
    next(error);
  }
};

// GET /api/products/:id
export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Parameter validation: Ensure ID is an integer
    const numericId = parseInt(id, 10);
    if (isNaN(numericId) || numericId <= 0 || String(numericId) !== String(id)) {
      return sendError(
        res,
        HTTP_STATUS.BAD_REQUEST,
        `Invalid product ID format "${id}". ID must be a positive integer.`
      );
    }

    const product = await productService.getProductById(numericId);

    if (!product) {
      return sendError(
        res,
        HTTP_STATUS.NOT_FOUND,
        `Product with ID ${numericId} not found`
      );
    }

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      'Product retrieved successfully',
      product
    );
  } catch (error) {
    next(error);
  }
};
