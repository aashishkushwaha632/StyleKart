import { Router } from 'express';
import { protect, requireAdmin } from '../middleware/authMiddleware.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';
import {
  getDashboardStats,
  getRecentOrders,
  getSalesTrend
} from '../controllers/adminDashboardController.js';
import {
  getAdminProducts,
  createAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
  updateAdminProductStatus
} from '../controllers/adminProductController.js';
import {
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  updateAdminCategoryStatus,
  deleteAdminCategory
} from '../controllers/adminCategoryController.js';
import {
  getAdminOrders,
  getAdminOrderById,
  updateAdminOrderStatus
} from '../controllers/adminOrderController.js';
import {
  getAdminCustomers,
  getAdminCustomerById
} from '../controllers/adminCustomerController.js';

/**
 * Admin Routes — Phase 1 + Phase 3
 * --------------------------------
 * All routes below require a valid JWT AND verified admin role in MongoDB.
 */
const router = Router();

// Global admin security guard
router.use(protect, requireAdmin);

// Phase 1: Auth verification test route
router.get('/test', (req, res) => {
  return sendSuccess(res, HTTP_STATUS.OK, 'Admin authorization verified successfully.', {
    userId: req.adminUser._id,
    name: req.adminUser.name,
    email: req.adminUser.email,
    role: req.adminUser.role
  });
});

// Dashboard Analytics
router.get('/dashboard/stats', getDashboardStats);
router.get('/dashboard/recent-orders', getRecentOrders);
router.get('/dashboard/sales', getSalesTrend);

// Product Management
router.get('/products', getAdminProducts);
router.post('/products', createAdminProduct);
router.put('/products/:id', updateAdminProduct);
router.delete('/products/:id', deleteAdminProduct);
router.patch('/products/:id/status', updateAdminProductStatus);

// Category Management
router.get('/categories', getAdminCategories);
router.post('/categories', createAdminCategory);
router.put('/categories/:id', updateAdminCategory);
router.patch('/categories/:id/status', updateAdminCategoryStatus);
router.delete('/categories/:id', deleteAdminCategory);

// Order Management
router.get('/orders', getAdminOrders);
router.get('/orders/:id', getAdminOrderById);
router.patch('/orders/:id/status', updateAdminOrderStatus);

// Customer Management
router.get('/customers', getAdminCustomers);
router.get('/customers/:id', getAdminCustomerById);

export default router;
