import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import ProductStock from '../models/ProductStock.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS, DEFAULT_PRODUCT_STOCK } from '../utils/constants.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/admin/products
 * Lists active & inactive products with live ProductStock.stock,
 * search, category filter, status filter, and pagination.
 */
export const getAdminProducts = async (req, res, next) => {
  try {
    const { search = '', category = 'all', status = 'all' } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (search && search.trim() !== '') {
      filter.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
    }
    if (category && category.toLowerCase() !== 'all') {
      filter.category = { $regex: `^${escapeRegex(category.trim())}$`, $options: 'i' };
    }
    if (status === 'active') filter.isActive = true;
    else if (status === 'inactive') filter.isActive = false;

    const [products, total] = await Promise.all([
      Product.find(filter).sort({ id: 1 }).skip(skip).limit(limit).select('-__v').lean(),
      Product.countDocuments(filter)
    ]);

    const productIds = products.map((p) => p.id);
    const stockDocs = await ProductStock.find({ productId: { $in: productIds } }).lean();
    const stockMap = new Map(stockDocs.map((s) => [s.productId, s.stock]));

    const enriched = products.map((p) => ({
      ...p,
      stock: stockMap.has(p.id) ? stockMap.get(p.id) : DEFAULT_PRODUCT_STOCK
    }));

    return sendSuccess(res, HTTP_STATUS.OK, 'Admin products retrieved successfully', {
      products: enriched,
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
 * POST /api/admin/products
 * Creates a new product with concurrency-safe numeric ID allocation
 * and initializes ProductStock in a transaction.
 */
export const createAdminProduct = async (req, res, next) => {
  try {
    const {
      name,
      category,
      price,
      originalPrice,
      tag = '',
      image,
      description = '',
      sizes = [],
      colors = [],
      stock = DEFAULT_PRODUCT_STOCK,
      isActive = true
    } = req.body;

    if (!name || !String(name).trim()) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Product name is required');
    }
    if (!category || !String(category).trim()) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Product category is required');
    }
    if (!image || !String(image).trim()) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Product image URL is required');
    }

    const numericPrice = Number(price);
    if (price === undefined || price === null || isNaN(numericPrice) || numericPrice < 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'price must be a non-negative number');
    }

    const numericOriginalPrice =
      originalPrice !== undefined && originalPrice !== null ? Number(originalPrice) : numericPrice;
    if (isNaN(numericOriginalPrice) || numericOriginalPrice < 0) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'originalPrice must be a non-negative number');
    }

    const numericStock = parseInt(stock, 10);
    if (isNaN(numericStock) || numericStock < 0 || String(numericStock) !== String(stock).trim()) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'stock must be a non-negative integer');
    }

    const activeCat = await Category.findOne({
      name: { $regex: `^${escapeRegex(String(category).trim())}$`, $options: 'i' },
      isActive: true
    }).lean();

    if (!activeCat) {
      return sendError(
        res,
        HTTP_STATUS.BAD_REQUEST,
        `Category "${String(category).trim()}" does not exist or is inactive`
      );
    }

    // Concurrency-safe numeric ID allocation (retries on duplicate key 11000)
    let createdProduct = null;
    const maxAttempts = 5;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const session = await mongoose.startSession();
      try {
        session.startTransaction();

        const lastProduct = await Product.findOne({}, { id: 1 }, { session })
          .sort({ id: -1 })
          .lean();
        const nextId = (lastProduct?.id || 0) + 1;

        const [doc] = await Product.create(
          [
            {
              id: nextId,
              name: String(name).trim(),
              category: activeCat.name,
              price: numericPrice,
              originalPrice: numericOriginalPrice,
              tag: String(tag).trim(),
              image: String(image).trim(),
              description: String(description).trim(),
              sizes: Array.isArray(sizes) ? sizes : [],
              colors: Array.isArray(colors) ? colors : [],
              isActive: Boolean(isActive)
            }
          ],
          { session }
        );

        await ProductStock.create([{ productId: nextId, stock: numericStock }], { session });

        await session.commitTransaction();
        createdProduct = { ...doc.toJSON(), stock: numericStock };
        break;
      } catch (err) {
        if (session.inTransaction()) {
          await session.abortTransaction();
        }
        if (err.code === 11000 && attempt < maxAttempts - 1) {
          continue; // Retry with next id on concurrent insert
        }
        throw err;
      } finally {
        session.endSession();
      }
    }

    return sendSuccess(
      res,
      HTTP_STATUS.CREATED,
      `Product "${createdProduct.name}" created successfully`,
      createdProduct
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/admin/products/:id
 * Updates product fields and/or live stock by numeric product ID.
 */
export const updateAdminProduct = async (req, res, next) => {
  try {
    const numericId = parseInt(req.params.id, 10);
    if (isNaN(numericId) || numericId <= 0 || String(numericId) !== String(req.params.id)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Product ID must be a positive integer');
    }

    const product = await Product.findOne({ id: numericId });
    if (!product) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Product with ID ${numericId} not found`);
    }

    const {
      name,
      category,
      price,
      originalPrice,
      tag,
      image,
      description,
      sizes,
      colors,
      isActive,
      stock
    } = req.body;

    if (name !== undefined) {
      if (!String(name).trim()) {
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Product name cannot be empty');
      }
      product.name = String(name).trim();
    }

    if (category !== undefined) {
      const activeCat = await Category.findOne({
        name: { $regex: `^${escapeRegex(String(category).trim())}$`, $options: 'i' },
        isActive: true
      }).lean();
      if (!activeCat) {
        return sendError(
          res,
          HTTP_STATUS.BAD_REQUEST,
          `Category "${String(category).trim()}" does not exist or is inactive`
        );
      }
      product.category = activeCat.name;
    }

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (isNaN(numericPrice) || numericPrice < 0) {
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'price must be a non-negative number');
      }
      product.price = numericPrice;
    }

    if (originalPrice !== undefined) {
      const numericOrig = Number(originalPrice);
      if (isNaN(numericOrig) || numericOrig < 0) {
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'originalPrice must be a non-negative number');
      }
      product.originalPrice = numericOrig;
    }

    if (tag !== undefined) product.tag = String(tag).trim();
    if (image !== undefined) {
      if (!String(image).trim()) {
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Product image URL cannot be empty');
      }
      product.image = String(image).trim();
    }
    if (description !== undefined) product.description = String(description).trim();
    if (sizes !== undefined) {
      if (!Array.isArray(sizes)) {
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'sizes must be an array');
      }
      product.sizes = sizes;
    }
    if (colors !== undefined) {
      if (!Array.isArray(colors)) {
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'colors must be an array');
      }
      product.colors = colors;
    }
    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'isActive must be a boolean');
      }
      product.isActive = isActive;
    }

    let updatedStock = null;
    if (stock !== undefined) {
      const numericStock = parseInt(stock, 10);
      if (isNaN(numericStock) || numericStock < 0 || String(numericStock) !== String(stock).trim()) {
        return sendError(res, HTTP_STATUS.BAD_REQUEST, 'stock must be a non-negative integer');
      }
      const stockDoc = await ProductStock.findOneAndUpdate(
        { productId: numericId },
        { $set: { stock: numericStock } },
        { upsert: true, returnDocument: 'after' }
      );
      updatedStock = stockDoc.stock;
    } else {
      updatedStock = await ProductStock.getStock(numericId);
    }

    await product.save();

    return sendSuccess(res, HTTP_STATUS.OK, `Product #${numericId} updated successfully`, {
      ...product.toJSON(),
      stock: updatedStock
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/admin/products/:id
 * Safe soft deletion: sets isActive = false.
 */
export const deleteAdminProduct = async (req, res, next) => {
  try {
    const numericId = parseInt(req.params.id, 10);
    if (isNaN(numericId) || numericId <= 0 || String(numericId) !== String(req.params.id)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Product ID must be a positive integer');
    }

    const product = await Product.findOneAndUpdate(
      { id: numericId },
      { $set: { isActive: false } },
      { returnDocument: 'after' }
    );

    if (!product) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Product with ID ${numericId} not found`);
    }

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Product "${product.name}" deactivated (soft deleted) successfully`,
      product.toJSON()
    );
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/products/:id/status
 * Toggles product isActive status.
 */
export const updateAdminProductStatus = async (req, res, next) => {
  try {
    const numericId = parseInt(req.params.id, 10);
    if (isNaN(numericId) || numericId <= 0 || String(numericId) !== String(req.params.id)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'Product ID must be a positive integer');
    }

    const { isActive } = req.body;
    if (typeof isActive !== 'boolean') {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'isActive (boolean) is required');
    }

    const product = await Product.findOneAndUpdate(
      { id: numericId },
      { $set: { isActive } },
      { returnDocument: 'after' }
    );

    if (!product) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Product with ID ${numericId} not found`);
    }

    return sendSuccess(
      res,
      HTTP_STATUS.OK,
      `Product "${product.name}" is now ${isActive ? 'active' : 'inactive'}`,
      product.toJSON()
    );
  } catch (err) {
    next(err);
  }
};
