import React from 'react';
import ProductCard from '../components/ProductCard';
import './Products.css';

/**
 * Products Page (src/pages/Products.jsx)
 * -------------------------------------
 * Purpose: Dedicated Product Listing Page for StyleKart.
 * Displays all sample fashion products in a clean, responsive
 * grid using the reusable ProductCard component.
 *
 * Props:
 *  - products: Array of product objects from src/data/products.js.
 *  - onAddToCart: Function to handle adding items to cart (for UI state).
 */
function Products({ products, onAddToCart }) {
  return (
    <div className="products-page">
      <div className="container">
        {/* Page Header */}
        <div className="products-header">
          <span className="section-tag">StyleKart Catalog</span>
          <h1 className="products-page-title">Explore All Products</h1>
          <p className="products-page-subtitle">
            Discover our complete range of trendsetting fashion, premium essentials,
            and timeless everyday wear.
          </p>
          <div className="products-meta">
            <span className="product-count">
              Showing <strong>{products.length}</strong> Products
            </span>
          </div>
        </div>

        {/* Responsive Product Grid */}
        <div className="products-listing-grid">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default Products;
