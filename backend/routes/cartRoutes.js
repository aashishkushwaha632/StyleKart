import { Router } from 'express';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart
} from '../controllers/cartController.js';
import { protect } from '../middleware/authMiddleware.js';

/**
 * Cart Routes — all protected by JWT
 * ------------------------------------
 * GET    /api/cart              → Get current user's cart
 * POST   /api/cart/add          → Add product to cart (or increment qty)
 * PUT    /api/cart/update       → Update quantity of a cart item
 * DELETE /api/cart/remove/:id   → Remove one product from cart
 * DELETE /api/cart/clear        → Remove ALL products from cart
 */
const router = Router();

// All cart routes require authentication
router.use(protect);

router.get('/', getCart);
router.post('/add', addToCart);
router.put('/update', updateCartItem);
router.delete('/remove/:productId', removeFromCart);
router.delete('/clear', clearCart);

export default router;
