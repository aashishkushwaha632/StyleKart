import connectDB from './config/db.js';
import express from 'express';
import cors from 'cors';
import { config } from './config/env.js';
import { requestLogger } from './middleware/logger.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

// Initialize Express Application
const app = express();

// ==========================================
// Middleware Pipeline
// ==========================================

// 1. CORS Configuration (Allows requests from Vite frontend)
const allowedOrigins = [
  config.clientUrl,
  'http://localhost:5173',
  'http://127.0.0.1:5173'
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else if (config.isProduction) {
        callback(new Error('Not allowed by CORS'));
      } else {
        callback(null, true); // Permissive in development
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
  })
);

// 2. Body Parser for JSON payloads
app.use(express.json());

// 3. HTTP Request Logger
app.use(requestLogger);

// ==========================================
// Route Mounts
// ==========================================

// API root welcome endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to StyleKart REST API',
    version: '1.0.0',
    documentation: '/api/health',
    endpoints: {
      health: '/api/health',
      products: '/api/products',
      singleProduct: '/api/products/:id',
      categories: '/api/categories'
    }
  });
});

// Primary API Router mounted at /api
app.use('/api', apiRoutes);

// ==========================================
// Error Handling Pipeline
// ==========================================

// Catch-all for unhandled 404 routes
app.use(notFoundHandler);

// Centralized error handling middleware
app.use(errorHandler);

// ==========================================
// Server Initialization
// ==========================================
const PORT = config.port;

const startServer = async () => {
  try {
    // First connect to MongoDB
    await connectDB();

    // Start Express only after successful DB connection
    app.listen(PORT, () => {
      console.log('=========================================');
      console.log('🚀 StyleKart Backend Server Running');
      console.log(`📡 URL: http://localhost:${PORT}`);
      console.log(`🌍 Environment: ${config.nodeEnv}`);
      console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
      console.log(`🛍️ Products API: http://localhost:${PORT}/api/products`);
      console.log(`📂 Categories API: http://localhost:${PORT}/api/categories`);
      console.log('=========================================');
    });
  } catch (error) {
    console.error('❌ Server startup failed:', error.message);
    process.exit(1);
  }
};

startServer();

export default app;