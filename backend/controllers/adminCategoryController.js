import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';

const toSlug = (name) =>
  String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const findCategoryByIdOrSlug = async (idOrSlug, session = null) => {
  const opts = session ? { session } : {};
  if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
    const byId = await Category.findById(idOrSlug, null, opts);
    if (byId) return byId;
  }
  return Category.findOne({ slug: String(idOrSlug).toLowerCase().trim() }, null, opts);
};

/**
 * GET /api/admin/categories
 * Returns all categories (active & inactive) with total & active product counts.
 */
export const getAdminCategories = async (req, res, next) => {
  try {
    const [categories, productAgg] = await Promise.all([
      Category.find().sort({ createdAt: 1, name: 1 }).select('-__v').lean(),
      Product.aggregate([
        {
          $group: {
            _id: '$category',
            totalProductCount: { $sum: 1 },
            activeProductCount: {
              $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
            }
          }
        }
      ])
    ]);

    const countMap = new Map(productAgg.map((row) => [row._id, row]));

    const enriched = categories.map((cat) => {
      const counts = countMap.get(cat.name);
      return {
        ...cat,
        totalProductCount: counts?.totalProductCount || 0,
        activeProductCount: counts?.activeProductCount || 0
      };
    });

    return sendSuccess(res, HTTP_STATUS.OK, 'Admin categories retrieved successfully', {
      categories: enriched,
      count: enriched.length
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/admin/categories
 * Creates a new category with auto-generated slug & duplicate check.
 */
export const createAdminCategory = async (req, res, next) => {
  try {
    const { name, description = '', image = '', isActive = true } = req.body;

    if (!name || !String(name).trim()) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Category name is required');
    }

    const trimmedName = String(name).trim();
    const slug = toSlug(trimmedName);
    if (!slug) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Category name must contain alphanumeric characters');
    }

    const duplicate = await Category.findOne({
      $or: [
        { slug },
        { name: { $regex: `^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } }
      ]
    }).lean();

    if (duplicate) {
      return sendError(
        res,
        HTTP_STATUS.CONFLICT,
        `Category "${trimmedName}" already exists`
      );
    }

    const category = await Category.create({
      name: trimmedName,
      slug,
      description: String(description).trim(),
      image: String(image).trim(),
      isActive: Boolean(isActive)
    });

    return sendSuccess(
      res,
      HTTP_STATUS.CREATED,
      `Category "${category.name}" created successfully`,
      category.toJSON()
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/admin/categories/:id
 * Updates category (by MongoDB _id or slug).
 * When name changes, updates all related Product.category values inside a transaction.
 */
export const updateAdminCategory = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { name, description, image, isActive } = req.body;

    session.startTransaction();

    const category = await findCategoryByIdOrSlug(req.params.id, session);
    if (!category) {
      await session.abortTransaction();
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Category "${req.params.id}" not found`);
    }

    const oldName = category.name;
    let nameChanged = false;

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        await session.abortTransaction();
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Category name cannot be empty');
      }
      const newSlug = toSlug(trimmedName);
      if (!newSlug) {
        await session.abortTransaction();
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Category name must contain alphanumeric characters');
      }

      if (trimmedName !== oldName) {
        const conflict = await Category.findOne(
          {
            _id: { $ne: category._id },
            $or: [{ slug: newSlug }, { name: trimmedName }]
          },
          null,
          { session }
        ).lean();

        if (conflict) {
          await session.abortTransaction();
          return sendError(res, HTTP_STATUS.CONFLICT, `Category "${trimmedName}" already exists`);
        }

        category.name = trimmedName;
        category.slug = newSlug;
        nameChanged = true;
      }
    }

    if (description !== undefined) category.description = String(description).trim();
    if (image !== undefined) category.image = String(image).trim();
    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        await session.abortTransaction();
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'isActive must be a boolean');
      }
      category.isActive = isActive;
    }

    await category.save({ session });

    if (nameChanged) {
      await Product.updateMany(
        { category: oldName },
        { $set: { category: category.name } },
        { session }
      );
    }

    await session.commitTransaction();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Category "${category.name}" updated successfully`,
      category.toJSON()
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

/**
 * PATCH /api/admin/categories/:id/status
 * Activates or deactivates a category.
 */
export const updateAdminCategoryStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'isActive (boolean) is required');
    }

    const category = await findCategoryByIdOrSlug(req.params.id);
    if (!category) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Category "${req.params.id}" not found`);
    }

    category.isActive = isActive;
    await category.save();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Category "${category.name}" is now ${isActive ? 'active' : 'inactive'}`,
      category.toJSON()
    );
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/admin/categories/:id
 * Safe deactivation: sets isActive = false so referenced products are never orphaned.
 */
export const deleteAdminCategory = async (req, res, next) => {
  try {
    const category = await findCategoryByIdOrSlug(req.params.id);
    if (!category) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Category "${req.params.id}" not found`);
    }

    category.isActive = false;
    await category.save();

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Category "${category.name}" deactivated (safe delete) successfully`,
      category.toJSON()
    );
  } catch (err) {
    next(err);
  }
};
