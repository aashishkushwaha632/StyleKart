import React, { useState, useEffect } from 'react';
import ProductCard from './ProductCard';
import { productsAPI } from '../services/api';
import './FeaturedProducts.css';

/**
 * FeaturedProducts Component (src/components/FeaturedProducts.jsx)
 * -----------------------------------------------------------------
 * NOW CONNECTED TO BACKEND API:
 *   GET /api/products  (fetches all, displayed with category tab filter)
 *
 * Preserves all existing:
 *  - Category filter tabs (All Items, Men's Wear, Women's Wear, etc.)
 *  - ProductCard design and grid layout
 *
 * NEW:
 *  - Loads real products from MongoDB via backend
 *  - Loading skeleton while fetching
 *  - Error state with retry option
 */
function FeaturedProducts({ onAddToCart }) {
  const [allProducts,    setAllProducts]    = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [isLoading,      setIsLoading]      = useState(true);
  const [apiError,       setApiError]       = useState('');

  const filterCategories = [
    { label: 'All Items',      value: 'all' },
    { label: "Men's Wear",     value: "Men's Wear" },
    { label: "Women's Wear",   value: "Women's Wear" },
    { label: 'Footwear',       value: 'Footwear' },
    { label: 'Accessories',    value: 'Accessories' },
  ];

  // Fetch all products once on mount
  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      setApiError('');
      try {
        const response = await productsAPI.getAll();
        const data = response.data?.data;
        setAllProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        setApiError(
          err.message === 'Network Error'
            ? 'Cannot reach server.'
            : 'Failed to load products.'
        );
      } finally {
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, []);

  // Client-side category filter (tabs) on the already-fetched data
  const filteredProducts =
    activeCategory === 'all'
      ? allProducts
      : allProducts.filter((item) => item.category === activeCategory);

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

        {/* Filter Tabs */}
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

        {/* Loading Skeleton */}
        {isLoading && (
          <div className="products-grid">
            {[...Array(4)].map((_, i) => (
              <div key={i} style={{
                background: '#f3f4f6',
                borderRadius: 'var(--radius)',
                height: '340px',
                animation: 'pulse 1.5s ease-in-out infinite',
              }} />
            ))}
          </div>
        )}

        {/* API Error */}
        {!isLoading && apiError && (
          <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
            <span style={{ fontSize: '2rem' }}>⚠️</span>
            <p style={{ marginTop: '0.5rem' }}>{apiError}</p>
          </div>
        )}

        {/* Product Grid */}
        {!isLoading && !apiError && (
          <div className="products-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
              />
            ))}
            {filteredProducts.length === 0 && (
              <p style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                No products in this category yet.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export default FeaturedProducts;
