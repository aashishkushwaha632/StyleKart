import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetails from './pages/ProductDetails';
import { products } from './data/products';
import './App.css';

/**
 * App Component (Root Component)
 * ------------------------------
 * Stage 2: Product Listing and Product Details Pages
 *
 * Routes:
 *  - `/`              : Homepage (Hero, Categories, Featured Products)
 *  - `/products`      : Product Listing Page (All Products grid)
 *  - `/products/:id`  : Dynamic Product Details Page
 */
function App() {
  // Global cart state (UI count)
  const [cart, setCart] = useState([]);

  // Toast notification state
  const [notification, setNotification] = useState(null);

  /**
   * Handle adding a product to cart (UI state feedback)
   */
  const handleAddToCart = (product) => {
    setCart((prevCart) => [...prevCart, product]);

    // Show temporary toast message
    setNotification(`"${product.name}" was added to your cart!`);

    // Hide toast after 3 seconds
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

  return (
    <div className="app">
      {/* Scroll restoration helper */}
      <ScrollToTop />

      {/* 1. Sticky Navigation Bar */}
      <Navbar cartCount={cart.length} />

      {/* Floating Notification Toast */}
      {notification && (
        <div className="cart-toast" role="alert">
          <span className="toast-icon">🛍️</span>
          <span>{notification}</span>
        </div>
      )}

      {/* Page Routing */}
      <main>
        <Routes>
          {/* Route 1: Homepage */}
          <Route
            path="/"
            element={<Home products={products} onAddToCart={handleAddToCart} />}
          />

          {/* Route 2: Product Listing Page */}
          <Route
            path="/products"
            element={<Products products={products} onAddToCart={handleAddToCart} />}
          />

          {/* Route 3: Dynamic Product Details Page */}
          <Route
            path="/products/:id"
            element={<ProductDetails products={products} onAddToCart={handleAddToCart} />}
          />
        </Routes>
      </main>

      {/* 2. Footer */}
      <Footer />
    </div>
  );
}

export default App;
