import { categoryService } from '../services/categoryService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * Category Controller
 * -------------------
 * Handles requests for product categories.
 */

// GET /api/categories
export const getCategories = async (req, res, next) => {
  try {
    const categories = await categoryService.getAllCategories();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Successfully retrieved ${categories.length} categories`,
      categories,
      { count: categories.length }
    );
  } catch (error) {
    next(error);
  }
};
