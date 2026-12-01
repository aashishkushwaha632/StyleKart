import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * protect middleware
 * ------------------
 * Validates the JWT token from the Authorization header.
 * If valid, attaches req.userId so the next handler knows who is logged in.
 *
 * Usage: add `protect` as middleware before any route that requires login.
 * Example: router.get('/me', protect, getMe);
 */
export const protect = (req, res, next) => {
  try {
    // 1. Read the Authorization header: "Bearer <token>"
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        'Access denied. No token provided. Please log in.'
      );
    }

    // 2. Extract the raw token (everything after "Bearer ")
    const token = authHeader.split(' ')[1];

    if (!token) {
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        'Access denied. Token is missing.'
      );
    }

    // 3. Verify the token with our secret key
    const decoded = jwt.verify(token, config.jwtSecret);

    // 4. Attach the user's ID to req so controllers can use it
    req.userId = decoded.id;
    req.userRole = decoded.role;

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        'Session expired. Please log in again.'
      );
    }
    return sendError(
      res,
      HTTP_STATUS.UNAUTHORIZED,
      'Invalid token. Please log in again.'
    );
  }
};

/**
 * requireAdmin middleware
 * -----------------------
 * Must run AFTER `protect`.
 * Verifies the user's current role directly from MongoDB rather than
 * trusting only the JWT role claim.
 */
export const requireAdmin = async (req, res, next) => {
  try {
    if (!req.userId) {
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        'Authentication required. Please log in.'
      );
    }

    const user = await User.findById(req.userId).select('name email role');

    if (!user) {
      return sendError(
        res,
        HTTP_STATUS.UNAUTHORIZED,
        'Authenticated user account no longer exists.'
      );
    }

    if (user.role !== 'admin') {
      return sendError(
        res,
        HTTP_STATUS.FORBIDDEN,
        'Access denied. Admin privileges required.'
      );
    }

    req.adminUser = user;
    next();
  } catch (err) {
    return sendError(
      res,
      HTTP_STATUS.INTERNAL_SERVER_ERROR,
      'Failed to verify admin authorization.'
    );
  }
};
