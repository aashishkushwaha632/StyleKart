import React, { useState } from 'react';
import ProductCard from './ProductCard';
import './FeaturedProducts.css';

/**
 * FeaturedProducts Component
 * --------------------------
 * Purpose: Displays the collection of featured products with
 * interactive category filter tabs (All, Men's Wear, Women's Wear, etc.).
 *
 * Props:
 *  - products: Array of product objects.
 *  - onAddToCart: Handler function passed down to ProductCard.
 */
function FeaturedProducts({ products, onAddToCart }) {
  // Category filter state: 'all' by default
  const [activeCategory, setActiveCategory] = useState('all');

  const filterCategories = [
    { label: 'All Items', value: 'all' },
    { label: "Men's Wear", value: "Men's Wear" },
    { label: "Women's Wear", value: "Women's Wear" },
    { label: 'Footwear', value: 'Footwear' },
    { label: 'Accessories', value: 'Accessories' }
  ];

  // Filter products according to selected tab
  const filteredProducts = activeCategory === 'all'
    ? products
    : products.filter((item) => item.category === activeCategory);

  return (
    <section id="featured" className="featured-section">
      <div className="container">
        {/* Section Heading */}
        <div className="section-header">
          <span className="section-tag">Most Popular</span>
          <h2 className="section-title">Featured Products</h2>
          <p className="section-subtitle">
            Explore our bestselling picks crafted with premium materials and modern silhouettes.
          </p>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="filter-tabs">
          {filterCategories.map((tab) => (
            <button
              key={tab.value}
              className={`filter-btn ${activeCategory === tab.value ? 'active' : ''}`}
              onClick={() => setActiveCategory(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Product Grid */}
        <div className="products-grid">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturedProducts;
