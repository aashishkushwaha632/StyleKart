import { sendSuccess } from '../utils/apiResponse.js';
import { HTTP_STATUS } from '../utils/constants.js';

export const checkHealth = (req, res) => {
  const healthData = {
    service: 'StyleKart Backend API',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'development'
  };

  return sendSuccess(res, HTTP_STATUS.OK, 'StyleKart Backend API is running smoothly', healthData);
};
