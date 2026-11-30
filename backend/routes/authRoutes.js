import { Router } from 'express';
import { register, login, getMe, logout } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

/**
 * Auth Routes
 * -----------
 * POST   /api/auth/register  → Create a new account
 * POST   /api/auth/login     → Login and receive a JWT token
 * GET    /api/auth/me        → Get current user profile (protected)
 * POST   /api/auth/logout    → Logout (client discards token)
 */
const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/logout', logout);

export default router;
