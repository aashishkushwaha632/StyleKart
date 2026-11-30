import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Resolve directory name for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const productsFilePath = path.join(__dirname, '../data/products.json');

const loadProductsData = () => {
  try {
    const rawData = fs.readFileSync(productsFilePath, 'utf-8');
    return JSON.parse(rawData);
  } catch (error) {
    console.error('Failed to read products data for categories:', error);
    return [];
  }
};

/**
 * Category Service
 * ----------------
 * Derives available product categories, item counts, and metadata.
 */
class CategoryService {
  async getAllCategories() {
    const products = loadProductsData();

    // Compute unique categories and item counts
    const categoryCountMap = {};
    products.forEach((product) => {
      const cat = product.category;
      categoryCountMap[cat] = (categoryCountMap[cat] || 0) + 1;
    });

    // Format list of categories with friendly metadata
    const categories = Object.keys(categoryCountMap).map((name) => ({
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      productCount: categoryCountMap[name]
    }));

    return categories;
  }
}

export const categoryService = new CategoryService();
