import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import ProductStock from '../models/ProductStock.js';
import { DEFAULT_PRODUCT_STOCK } from '../utils/constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const productsFilePath = path.join(__dirname, '../data/products.json');

const toSlug = (name) =>
  String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/**
 * Safe One-Time Catalog Migration Script
 * --------------------------------------
 * Reads backend/data/products.json and idempotently seeds:
 *  - Product documents (preserving numeric ids 1..8)
 *  - Category documents (unique name + slug)
 *  - ProductStock documents (only if missing; never overwrites existing stock)
 *
 * Run: node scripts/migrateCatalog.js
 */
const migrateCatalog = async () => {
  try {
    if (!fs.existsSync(productsFilePath)) {
      throw new Error(`Products JSON file not found at ${productsFilePath}`);
    }

    const raw = fs.readFileSync(productsFilePath, 'utf-8');
    const jsonProducts = JSON.parse(raw);

    if (!Array.isArray(jsonProducts) || jsonProducts.length === 0) {
      throw new Error('products.json is empty or not an array');
    }

    await connectDB();

    // Ensure unique indexes are built before upserts
    await Promise.all([
      Product.init(),
      Category.init(),
      ProductStock.init()
    ]);

    let productsInserted = 0;
    let productsSkipped = 0;
    let categoriesInserted = 0;
    let categoriesSkipped = 0;
    let stockInitialized = 0;
    let stockPreserved = 0;

    // 1. Migrate Products & Stock
    const uniqueCategoryNames = new Set();

    for (const item of jsonProducts) {
      if (item.category) {
        uniqueCategoryNames.add(item.category.trim());
      }

      const prodRes = await Product.updateOne(
        { id: item.id },
        {
          $setOnInsert: {
            id: item.id,
            name: item.name,
            category: item.category,
            price: item.price,
            originalPrice: item.originalPrice ?? item.price,
            rating: item.rating ?? 0,
            reviews: item.reviews ?? 0,
            tag: item.tag ?? '',
            image: item.image,
            description: item.description ?? '',
            sizes: Array.isArray(item.sizes) ? item.sizes : [],
            colors: Array.isArray(item.colors) ? item.colors : [],
            isActive: true
          }
        },
        { upsert: true }
      );

      if (prodRes.upsertedCount > 0) productsInserted++;
      else productsSkipped++;

      const stockRes = await ProductStock.updateOne(
        { productId: item.id },
        {
          $setOnInsert: {
            productId: item.id,
            stock: DEFAULT_PRODUCT_STOCK
          }
        },
        { upsert: true }
      );

      if (stockRes.upsertedCount > 0) stockInitialized++;
      else stockPreserved++;
    }

    // 2. Migrate Categories
    for (const catName of uniqueCategoryNames) {
      const slug = toSlug(catName);
      const catRes = await Category.updateOne(
        { slug },
        {
          $setOnInsert: {
            name: catName,
            slug,
            description: '',
            image: '',
            isActive: true
          }
        },
        { upsert: true }
      );

      if (catRes.upsertedCount > 0) categoriesInserted++;
      else categoriesSkipped++;
    }

    // 3. Verification Summary
    const [totalProducts, totalCategories, totalStocks, allProducts, allStocks] = await Promise.all([
      Product.countDocuments(),
      Category.countDocuments(),
      ProductStock.countDocuments(),
      Product.find({}, { id: 1, name: 1, category: 1, _id: 0 }).sort({ id: 1 }).lean(),
      ProductStock.find({}, { productId: 1, stock: 1, _id: 0 }).sort({ productId: 1 }).lean()
    ]);

    console.log('\n=========================================');
    console.log('📦 CATALOG MIGRATION REPORT');
    console.log('=========================================');
    console.log(`Products   → inserted: ${productsInserted}, skipped (existing): ${productsSkipped}, total in DB: ${totalProducts}`);
    console.log(`Categories → inserted: ${categoriesInserted}, skipped (existing): ${categoriesSkipped}, total in DB: ${totalCategories}`);
    console.log(`Stock      → initialized: ${stockInitialized}, preserved (existing): ${stockPreserved}, total in DB: ${totalStocks}`);
    console.log('Product IDs in DB:', allProducts.map((p) => p.id).join(', '));
    console.log('Stock snapshot:', allStocks.map((s) => `#${s.productId}:${s.stock}`).join(' | '));
    console.log('=========================================\n');
  } catch (err) {
    console.error('❌ Catalog migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

migrateCatalog();
