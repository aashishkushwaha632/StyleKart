import Product from '../models/Product.js';
import { SORT_OPTIONS } from '../utils/constants.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Product Service
 * ---------------
 * Queries MongoDB Product collection while preserving all existing
 * method signatures, query filters, category aliases, and numeric IDs.
 */
class ProductService {
  /**
   * Retrieve all active products with optional filtering, search, and sorting.
   */
  async getAllProducts(queryParams = {}) {
    const {
      search = '',
      category = 'all',
      minPrice = '',
      maxPrice = '',
      sort = SORT_OPTIONS.DEFAULT
    } = queryParams;

    const filter = { isActive: true };

    // 1. Text Search by Name (case-insensitive & partial match)
    if (search && search.trim() !== '') {
      filter.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }

    // 2. Category Filter (preserving existing aliases: Men, Women, Shoes, Accessories)
    if (category && category.toLowerCase() !== 'all') {
      const selected = category.toLowerCase().trim();
      if (selected === 'men') {
        filter.category = { $regex: /^((?!women).)*men/i };
      } else if (selected === 'women') {
        filter.category = { $regex: /women/i };
      } else if (selected === 'shoes') {
        filter.category = { $regex: /footwear|shoes/i };
      } else if (selected === 'accessories') {
        filter.category = { $regex: /accessories/i };
      } else {
        filter.category = { $regex: `^${escapeRegex(category.trim())}$`, $options: 'i' };
      }
    }

    // 3. Price Range Filtering
    const min = parseFloat(minPrice);
    const max = parseFloat(maxPrice);
    if ((!isNaN(min) && min >= 0) || (!isNaN(max) && max >= 0)) {
      filter.price = {};
      if (!isNaN(min) && min >= 0) filter.price.$gte = min;
      if (!isNaN(max) && max >= 0) filter.price.$lte = max;
    }

    // 4. Sorting
    let sortSpec = { id: 1 };
    if (sort === SORT_OPTIONS.LOW_TO_HIGH) {
      sortSpec = { price: 1, id: 1 };
    } else if (sort === SORT_OPTIONS.HIGH_TO_LOW) {
      sortSpec = { price: -1, id: 1 };
    }

    return Product.find(filter).sort(sortSpec).select('-__v').lean();
  }

  /**
   * Retrieve a single active product by numeric ID.
   */
  async getProductById(productId) {
    const numericId = parseInt(productId, 10);
    if (isNaN(numericId) || numericId <= 0) {
      return null;
    }

    return Product.findOne({ id: numericId, isActive: true }).select('-__v').lean();
  }
}

export const productService = new ProductService();
