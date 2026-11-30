import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { SORT_OPTIONS } from '../utils/constants.js';

// Resolve directory name for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Path to sample products JSON
const productsFilePath = path.join(__dirname, '../data/products.json');

/**
 * Load products from JSON data store
 */
const loadProductsData = () => {
  try {
    const rawData = fs.readFileSync(productsFilePath, 'utf-8');
    return JSON.parse(rawData);
  } catch (error) {
    console.error('Failed to read products data:', error);
    return [];
  }
};

/**
 * Product Service
 * ---------------
 * Encapsulates all product-related business logic, query filtering, and sorting.
 */
class ProductService {
  /**
   * Retrieve all products with optional filtering, search, and sorting.
   */
  async getAllProducts(queryParams = {}) {
    const {
      search = '',
      category = 'all',
      minPrice = '',
      maxPrice = '',
      sort = SORT_OPTIONS.DEFAULT
    } = queryParams;

    let products = loadProductsData();

    // 1. Text Search by Name (case-insensitive & partial match)
    if (search && search.trim() !== '') {
      const query = search.toLowerCase().trim();
      products = products.filter((p) => p.name.toLowerCase().includes(query));
    }

    // 2. Category Filter
    if (category && category.toLowerCase() !== 'all') {
      const selected = category.toLowerCase().trim();
      products = products.filter((p) => {
        const prodCat = p.category.toLowerCase();
        return (
          prodCat === selected ||
          (selected === 'men' && prodCat.includes('men') && !prodCat.includes('women')) ||
          (selected === 'women' && prodCat.includes('women')) ||
          (selected === 'shoes' && (prodCat.includes('footwear') || prodCat.includes('shoes'))) ||
          (selected === 'accessories' && prodCat.includes('accessories'))
        );
      });
    }

    // 3. Price Range Filtering
    const min = parseFloat(minPrice);
    const max = parseFloat(maxPrice);

    if (!isNaN(min) && min >= 0) {
      products = products.filter((p) => p.price >= min);
    }
    if (!isNaN(max) && max >= 0) {
      products = products.filter((p) => p.price <= max);
    }

    // 4. Sorting (without mutating original data)
    if (sort === SORT_OPTIONS.LOW_TO_HIGH) {
      products.sort((a, b) => a.price - b.price);
    } else if (sort === SORT_OPTIONS.HIGH_TO_LOW) {
      products.sort((a, b) => b.price - a.price);
    }

    return products;
  }

  /**
   * Retrieve a single product by numeric ID.
   */
  async getProductById(productId) {
    const numericId = parseInt(productId, 10);
    if (isNaN(numericId) || numericId <= 0) {
      return null;
    }

    const products = loadProductsData();
    return products.find((p) => p.id === numericId) || null;
  }
}

export const productService = new ProductService();
