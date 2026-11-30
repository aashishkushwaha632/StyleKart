import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ScrollToTop from './components/ScrollToTop';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';
import { products } from './data/products';
import { useCart } from './context/CartContext';
import './App.css';

/**
 * App Component (Root Component)
 * ------------------------------
 * Stage 4: Shopping Cart Integration
 *
 * Routes:
 *  - `/`              : Homepage (Hero, Categories, Featured Products)
 *  - `/products`      : Product Listing Page (with Search, Filter, Sort)
 *  - `/products/:id`  : Dynamic Product Details Page
 *  - `/cart`          : Dedicated Shopping Cart Page
 */
function App() {
  // Access cart functions and states from CartContext
  const { totalItems, addToCart, notification } = useCart();

  return (
    <div className="app">
      {/* Scroll restoration helper */}
      <ScrollToTop />

      {/* 1. Sticky Navigation Bar with Live Cart Count */}
      <Navbar cartCount={totalItems} />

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
            element={<Home products={products} onAddToCart={addToCart} />}
          />

          {/* Route 2: Product Listing Page */}
          <Route
            path="/products"
            element={<Products products={products} onAddToCart={addToCart} />}
          />

          {/* Route 3: Dynamic Product Details Page */}
          <Route
            path="/products/:id"
            element={<ProductDetails products={products} onAddToCart={addToCart} />}
          />

          {/* Route 4: Shopping Cart Page */}
          <Route
            path="/cart"
            element={<Cart />}
          />
        </Routes>
      </main>

      {/* 2. Footer */}
      <Footer />
    </div>
  );
}

export default App;
