/**
 * src/services/api.js
 * -------------------
 * Centralized Axios API client for StyleKart frontend.
 *
 * - Base URL from VITE_API_URL environment variable (defaults to localhost:5000/api)
 * - Automatically attaches JWT token from localStorage to every request
 * - Handles 401 Unauthorized by clearing stale auth state and redirecting to /login
 * - All response data is returned as-is; callers handle errors via try/catch
 */

import axios from 'axios';

// ─── Create Axios instance ────────────────────────────────────────────────────
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000, // 15 second timeout
});

// ─── Request Interceptor ──────────────────────────────────────────────────────
// Attach JWT token to every outgoing request if one exists in localStorage
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('stylekart_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor ─────────────────────────────────────────────────────
// Handle 401 Unauthorized globally — clear token and redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear stale auth data
      localStorage.removeItem('stylekart_token');
      localStorage.removeItem('stylekart_user');

      // Redirect to login only if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// ─── Auth API helpers ─────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login', data),
  getMe:    ()     => api.get('/auth/me'),
  logout:   ()     => api.post('/auth/logout'),
};

// ─── Products API helpers ─────────────────────────────────────────────────────
export const productsAPI = {
  getAll: (params) => api.get('/products', { params }),
  getById: (id)   => api.get(`/products/${id}`),
};

// ─── Categories API helpers ───────────────────────────────────────────────────
export const categoriesAPI = {
  getAll: () => api.get('/categories'),
};

// ─── Cart API helpers (protected) ─────────────────────────────────────────────
export const cartAPI = {
  getCart:    ()                              => api.get('/cart'),
  addItem:    (data)                          => api.post('/cart/add', data),
  updateItem: (productId, quantity)           => api.put('/cart/update', { productId, quantity }),
  removeItem: (productId)                     => api.delete(`/cart/remove/${productId}`),
  clearCart:  ()                              => api.delete('/cart/clear'),
};

// ─── Wishlist API helpers (protected) ─────────────────────────────────────────
export const wishlistAPI = {
  getWishlist: ()          => api.get('/wishlist'),
  addItem:     (productId) => api.post('/wishlist/add', { productId }),
  removeItem:  (productId) => api.delete(`/wishlist/remove/${productId}`),
};

// ─── Order / Checkout API helpers (protected) ─────────────────────────────────
export const orderAPI = {
  checkout:     (data)   => api.post('/orders/checkout', data),
  getMyOrders:  (params) => api.get('/orders/my-orders', { params }),
  getOrderById: (id)     => api.get(`/orders/${id}`),
  cancelOrder:  (id)     => api.put(`/orders/cancel/${id}`),
};

// ─── Admin API helpers (protected: JWT + role=admin) ──────────────────────────
export const adminAPI = {
  getDashboardStats:   ()               => api.get('/admin/dashboard/stats'),
  getRecentOrders:     (limit = 5)      => api.get('/admin/dashboard/recent-orders', { params: { limit } }),
  getSalesTrend:       (days = 7)       => api.get('/admin/dashboard/sales', { params: { days } }),
  getOrders:           (params)         => api.get('/admin/orders', { params }),
  getOrderById:        (id)             => api.get(`/admin/orders/${id}`),
  updateOrderStatus:   (id, status)     => api.patch(`/admin/orders/${id}/status`, { status }),
  getProducts:         (params)         => api.get('/admin/products', { params }),
  createProduct:       (data)           => api.post('/admin/products', data),
  updateProduct:       (id, data)       => api.put(`/admin/products/${id}`, data),
  deleteProduct:       (id)             => api.delete(`/admin/products/${id}`),
  updateProductStatus:  (id, isActive)   => api.patch(`/admin/products/${id}/status`, { isActive }),
  getCategories:        ()               => api.get('/admin/categories'),
  createCategory:       (data)           => api.post('/admin/categories', data),
  updateCategory:       (id, data)       => api.put(`/admin/categories/${id}`, data),
  updateCategoryStatus: (id, isActive)   => api.patch(`/admin/categories/${id}/status`, { isActive }),
  deleteCategory:       (id)             => api.delete(`/admin/categories/${id}`),
  getCustomers:         (params)         => api.get('/admin/customers', { params }),
  getCustomerById:      (id)             => api.get(`/admin/customers/${id}`),
};
