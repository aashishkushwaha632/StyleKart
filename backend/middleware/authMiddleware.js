import jwt from 'jsonwebtoken';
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
