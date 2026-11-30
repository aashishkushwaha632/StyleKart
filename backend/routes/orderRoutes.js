import { Router } from 'express';
import {
  checkout,
  getMyOrders,
  getOrderById,
  cancelOrder
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';

/**
 * Order Routes — all protected by JWT
 * -------------------------------------
 * POST  /api/orders/checkout      → Place a new order from cart
 * GET   /api/orders/my-orders     → Get authenticated user's order history
 * GET   /api/orders/:id           → Get single order details
 * PUT   /api/orders/cancel/:id    → Cancel an eligible order
 */
const router = Router();

// All order routes require authentication
router.use(protect);

// IMPORTANT: specific routes BEFORE /:id to prevent route shadowing
router.post('/checkout', checkout);
router.get('/my-orders', getMyOrders);
router.get('/:id', getOrderById);
router.put('/cancel/:id', cancelOrder);

export default router;
