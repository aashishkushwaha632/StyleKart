import { Router } from 'express';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';

/**
 * Wishlist Routes — all protected by JWT
 * ----------------------------------------
 * GET    /api/wishlist              → Get current user's wishlist
 * POST   /api/wishlist/add          → Add product to wishlist (no duplicates)
 * DELETE /api/wishlist/remove/:id   → Remove product from wishlist
 */
const router = Router();

// All wishlist routes require authentication
router.use(protect);

router.get('/', getWishlist);
router.post('/add', addToWishlist);
router.delete('/remove/:productId', removeFromWishlist);

export default router;
