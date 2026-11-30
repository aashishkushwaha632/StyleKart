import mongoose from 'mongoose';
import { DEFAULT_PRODUCT_STOCK } from '../utils/constants.js';

/**
 * ProductStock Model
 * ------------------
 * Tracks the available inventory for each product in MongoDB.
 *
 * Products live in products.json (static). This model EXTENDS them
 * with a live, mutable stock count stored in MongoDB Atlas.
 *
 * Usage:
 *  - Lazily initialized on first order (stock = DEFAULT_PRODUCT_STOCK).
 *  - Decremented when an order is placed.
 *  - Restored when an order is cancelled.
 *
 * productId: Numeric, matches products.json[].id (1–8+)
 */
const productStockSchema = new mongoose.Schema(
  {
    productId: {
      type: Number,
      required: [true, 'productId is required'],
      unique: true,
      min: [1, 'productId must be a positive integer']
    },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Stock cannot be negative'],
      default: DEFAULT_PRODUCT_STOCK
    }
  },
  { timestamps: true }
);

/**
 * Static helper: Get stock for a product.
 * Returns DEFAULT_PRODUCT_STOCK if no record exists yet.
 */
productStockSchema.statics.getStock = async function (productId) {
  const record = await this.findOne({ productId });
  return record ? record.stock : DEFAULT_PRODUCT_STOCK;
};

/**
 * Static helper: Decrement stock safely.
 * Creates the record with DEFAULT_PRODUCT_STOCK if it doesn't exist yet.
 * Returns false if insufficient stock, true on success.
 */
productStockSchema.statics.decrementStock = async function (productId, qty, session) {
  const opts = session ? { session } : {};

  // Ensure a stock document exists (lazy init with default stock)
  const existing = await this.findOne({ productId }, null, opts);
  const currentStock = existing ? existing.stock : DEFAULT_PRODUCT_STOCK;

  if (currentStock < qty) return false; // insufficient stock

  if (!existing) {
    // Create the record with default stock minus qty
    await this.create([{ productId, stock: DEFAULT_PRODUCT_STOCK - qty }], opts);
  } else {
    // Decrement atomically using $inc
    const updated = await this.findOneAndUpdate(
      { productId, stock: { $gte: qty } },
      { $inc: { stock: -qty } },
      { new: true, ...opts }
    );
    if (!updated) return false; // race condition guard
  }
  return true;
};

/**
 * Static helper: Restore stock (used on cancellation).
 * Increments stock by qty. Never goes below 0.
 */
productStockSchema.statics.restoreStock = async function (productId, qty, session) {
  const opts = session ? { session } : {};
  await this.findOneAndUpdate(
    { productId },
    { $inc: { stock: qty } },
    { upsert: true, new: true, ...opts }
  );
};

const ProductStock = mongoose.model('ProductStock', productStockSchema);

export default ProductStock;
