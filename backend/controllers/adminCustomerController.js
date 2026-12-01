import mongoose from 'mongoose';
import User from '../models/User.js';
import Order from '../models/Order.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS, ORDER_STATUS } from '../utils/constants.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * GET /api/admin/customers
 * Paginated list of customers (role = 'user') with search, orderCount,
 * totalSpending, and latestOrder info. Passwords are never returned.
 */
export const getAdminCustomers = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = { role: 'user' };
    if (search && search.trim() !== '') {
      const rx = { $regex: escapeRegex(search.trim()), $options: 'i' };
      filter.$or = [{ name: rx }, { email: rx }];
    }

    const [customers, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('name email role createdAt updatedAt')
        .lean(),
      User.countDocuments(filter)
    ]);

    const customerIds = customers.map((c) => c._id);

    const orderAgg =
      customerIds.length > 0
        ? await Order.aggregate([
            { $match: { user: { $in: customerIds } } },
            { $sort: { createdAt: -1 } },
            {
              $group: {
                _id: '$user',
                orderCount: { $sum: 1 },
                totalSpending: {
                  $sum: {
                    $cond: [{ $ne: ['$status', ORDER_STATUS.CANCELLED] }, '$total', 0]
                  }
                },
                latestOrder: {
                  $first: {
                    orderId: '$_id',
                    orderNumber: '$orderNumber',
                    total: '$total',
                    status: '$status',
                    createdAt: '$createdAt'
                  }
                }
              }
            }
          ])
        : [];

    const statsMap = new Map(orderAgg.map((row) => [row._id.toString(), row]));

    const enriched = customers.map((c) => {
      const st = statsMap.get(c._id.toString());
      return {
        _id: c._id,
        name: c.name,
        email: c.email,
        role: c.role,
        createdAt: c.createdAt,
        orderCount: st?.orderCount || 0,
        totalSpending: parseFloat((st?.totalSpending || 0).toFixed(2)),
        latestOrder: st?.latestOrder || null
      };
    });

    return sendSuccess(res, HTTP_STATUS.OK, 'Customers retrieved successfully', {
      customers: enriched,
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
 * GET /api/admin/customers/:id
 * Returns customer profile, total orders, total spending, and recent orders.
 */
export const getAdminCustomerById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return sendError(res, HTTP_STATUS.BAD_REQUEST, `Invalid customer ID format: "${id}"`);
    }

    const customer = await User.findOne({ _id: id, role: 'user' })
      .select('name email role createdAt updatedAt')
      .lean();

    if (!customer) {
      return sendError(res, HTTP_STATUS.NOT_FOUND, `Customer with ID "${id}" not found`);
    }

    const [agg, recentOrders] = await Promise.all([
      Order.aggregate([
        { $match: { user: customer._id } },
        {
          $group: {
            _id: '$user',
            totalOrders: { $sum: 1 },
            totalSpending: {
              $sum: {
                $cond: [{ $ne: ['$status', ORDER_STATUS.CANCELLED] }, '$total', 0]
              }
            }
          }
        }
      ]),
      Order.find({ user: customer._id })
        .sort({ createdAt: -1 })
        .limit(10)
        .select('orderNumber total status paymentStatus paymentMethod createdAt')
        .lean()
    ]);

    return sendSuccess(res, HTTP_STATUS.OK, 'Customer details retrieved successfully', {
      customer,
      totalOrders: agg[0]?.totalOrders || 0,
      totalSpending: parseFloat((agg[0]?.totalSpending || 0).toFixed(2)),
      recentOrders
    });
  } catch (err) {
    next(err);
  }
};
