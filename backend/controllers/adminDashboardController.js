import Order from '../models/Order.js';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import ProductStock from '../models/ProductStock.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS, ORDER_STATUS, PAYMENT_STATUS } from '../utils/constants.js';

/**
 * GET /api/admin/dashboard/stats
 * Returns revenue (paid & non-cancelled), order counts, customer count,
 * product/category counts, and low-stock products (stock <= 10).
 */
export const getDashboardStats = async (req, res, next) => {
  try {
    const [
      revenueAgg,
      totalOrders,
      statusAgg,
      totalCustomers,
      activeProducts,
      inactiveProducts,
      totalCategories,
      lowStockRecords
    ] = await Promise.all([
      Order.aggregate([
        {
          $match: {
            status: { $ne: ORDER_STATUS.CANCELLED },
            paymentStatus: PAYMENT_STATUS.PAID
          }
        },
        { $group: { _id: null, totalRevenue: { $sum: '$total' } } }
      ]),
      Order.countDocuments(),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      User.countDocuments({ role: 'user' }),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: false }),
      Category.countDocuments(),
      ProductStock.find({ stock: { $lte: 10 } })
        .sort({ stock: 1, productId: 1 })
        .lean()
    ]);

    const ordersByStatus = Object.values(ORDER_STATUS).reduce((acc, st) => {
      acc[st] = 0;
      return acc;
    }, {});
    for (const row of statusAgg) {
      if (row._id) ordersByStatus[row._id] = row.count;
    }

    // Enrich low-stock entries with product metadata
    let lowStockProducts = [];
    if (lowStockRecords.length > 0) {
      const productIds = lowStockRecords.map((r) => r.productId);
      const products = await Product.find({ id: { $in: productIds } })
        .select('id name category isActive')
        .lean();
      const prodMap = new Map(products.map((p) => [p.id, p]));

      lowStockProducts = lowStockRecords.map((rec) => {
        const prod = prodMap.get(rec.productId);
        return {
          productId: rec.productId,
          name: prod?.name || `Product #${rec.productId}`,
          category: prod?.category || '',
          isActive: prod?.isActive ?? true,
          stock: rec.stock
        };
      });
    }

    const totalRevenue = parseFloat((revenueAgg[0]?.totalRevenue || 0).toFixed(2));

    return sendSuccess(res, HTTP_STATUS.OK, 'Dashboard stats retrieved successfully', {
      totalRevenue,
      totalOrders,
      ordersByStatus,
      totalCustomers,
      activeProducts,
      inactiveProducts,
      totalCategories,
      lowStockProducts
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/dashboard/recent-orders?limit=5
 * Returns latest orders (max 20) populated with customer name & email.
 */
export const getRecentOrders = async (req, res, next) => {
  try {
    const rawLimit = req.query.limit;
    if (rawLimit !== undefined && (isNaN(parseInt(rawLimit, 10)) || parseInt(rawLimit, 10) < 1)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'limit must be a positive integer');
    }

    const limit = Math.min(20, Math.max(1, parseInt(rawLimit, 10) || 5));

    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('user', 'name email')
      .select('-idempotencyKey -__v')
      .lean();

    return sendSuccess(res, HTTP_STATUS.OK, 'Recent orders retrieved successfully', {
      orders,
      limit
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/dashboard/sales?days=7
 * Returns daily revenue & order count for paid, non-cancelled orders.
 */
export const getSalesTrend = async (req, res, next) => {
  try {
    const rawDays = req.query.days;
    const days = rawDays !== undefined ? parseInt(rawDays, 10) : 7;

    if (isNaN(days) || days < 1 || days > 90) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, 'days must be an integer between 1 and 90');
    }

    const endDate = new Date();
    endDate.setUTCHours(23, 59, 59, 999);

    const startDate = new Date(endDate);
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));
    startDate.setUTCHours(0, 0, 0, 0);

    const agg = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate, $lte: endDate },
          status: { $ne: ORDER_STATUS.CANCELLED },
          paymentStatus: PAYMENT_STATUS.PAID
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$total' },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const dayMap = new Map(agg.map((row) => [row._id, row]));
    const series = [];

    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      const match = dayMap.get(dateStr);
      series.push({
        date: dateStr,
        revenue: parseFloat((match?.revenue || 0).toFixed(2)),
        orderCount: match?.orderCount || 0
      });
    }

    return sendSuccess(res, HTTP_STATUS.OK, `Sales data for last ${days} days retrieved`, {
      days,
      sales: series
    });
  } catch (err) {
    next(err);
  }
};
