import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import Checkout from './pages/Checkout';
import OrderSuccess from './pages/OrderSuccess';
import MyOrders from './pages/MyOrders';
import OrderDetails from './pages/OrderDetails';
import Login from './pages/Login';
import Register from './pages/Register';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import AdminLayout from './components/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProducts from './pages/admin/AdminProducts';
import AdminCategories from './pages/admin/AdminCategories';
import AdminOrders from './pages/admin/AdminOrders';
import AdminCustomers from './pages/admin/AdminCustomers';
import { useCart } from './context/CartContext';
import { useAuth } from './context/AuthContext';
import { useWishlist } from './context/WishlistContext';
import './App.css';

/**
 * App Component (Root)
 * --------------------
 * PHASE 1 INTEGRATION:
 *  - Added /login and /register routes
 *  - Removed static products prop (pages now fetch from API directly)
 *  - Products and ProductDetails fetch their own data via useEffect + API
 *  - FeaturedProducts and Categories fetch their own data
 *  - AuthContext provides login/logout state across all components
 *  - Existing routes /, /products, /products/:id, /cart preserved
 *
 * Routes:
 *  /            → Home
 *  /products    → Products (fetches from API)
 *  /products/:id → ProductDetails (fetches from API)
 *  /cart        → Cart (localStorage — Phase 2 will connect to backend)
 *  /login       → Login page
 *  /register    → Register page
 */
function App() {
  const { totalItems, addToCart, notification } = useCart();
  const { isLoading: authLoading } = useAuth();
  const { wishlistToast } = useWishlist();
  const location = useLocation();
  const activeToast = notification || wishlistToast;
  const isAdminRoute = location.pathname.startsWith('/admin');

  // Show nothing while restoring auth session on first mount
  // (Prevents flash of unauthenticated state)
  if (authLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--light-bg)',
      }}>
        <div style={{
          width: 40, height: 40,
          border: '3px solid #e5e7eb',
          borderTopColor: 'var(--primary-color)',
          borderRadius: '50%',
          animation: 'spin 0.7s linear infinite',
        }} />
      </div>
    );
  }

  return (
    <div className="app">
      <ScrollToTop />

      {/* Sticky Navbar (storefront only) */}
      {!isAdminRoute && <Navbar cartCount={totalItems} />}

      {/* Cart / Wishlist Toast Notification */}
      {activeToast && (
        <div className="cart-toast" role="alert">
          <span className="toast-icon">🛍️</span>
          <span>{activeToast}</span>
        </div>
      )}

      {/* Page Routes */}
      <main>
        <Routes>
          {/* Existing routes — preserved */}
          <Route path="/"           element={<Home onAddToCart={addToCart} />} />
          <Route path="/products"   element={<Products onAddToCart={addToCart} />} />
          <Route path="/products/:id" element={<ProductDetails onAddToCart={addToCart} />} />
          <Route path="/cart"       element={<Cart />} />
          <Route
            path="/wishlist"
            element={
              <ProtectedRoute>
                <Wishlist />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <Checkout />
              </ProtectedRoute>
            }
          />
          <Route
            path="/order-success"
            element={
              <ProtectedRoute>
                <OrderSuccess />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <MyOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute>
                <OrderDetails />
              </ProtectedRoute>
            }
          />

          {/* Phase 1: Auth routes */}
          <Route path="/login"    element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Phase 4.1: Admin routes (protected by AdminRoute) */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout />
              </AdminRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="customers" element={<AdminCustomers />} />
          </Route>

          {/* Catch-all: redirect unknown paths to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {!isAdminRoute && <Footer />}
    </div>
  );
}

export default App;
