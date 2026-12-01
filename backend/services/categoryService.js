import Category from '../models/Category.js';
import Product from '../models/Product.js';

/**
 * Category Service
 * ----------------
 * Queries MongoDB Category collection and computes active product counts
 * from the MongoDB Product collection.
 */
class CategoryService {
  async getAllCategories() {
    const [categories, productCounts] = await Promise.all([
      Category.find({ isActive: true }).sort({ createdAt: 1, name: 1 }).select('-__v').lean(),
      Product.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ])
    ]);

    const countMap = {};
    for (const row of productCounts) {
      countMap[row._id] = row.count;
    }

    return categories.map((cat) => ({
      name: cat.name,
      slug: cat.slug,
      productCount: countMap[cat.name] || 0
    }));
  }
}

export const categoryService = new CategoryService();
