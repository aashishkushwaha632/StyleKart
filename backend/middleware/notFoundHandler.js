import { sendError } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';

/**
 * 404 Route Not Found Middleware
 */
export const notFoundHandler = (req, res) => {
  return sendError(
    res,
    HTTP_STATUS.NOT_FOUND,
    `Resource not found: ${req.method} ${req.originalUrl}`
  );
};
