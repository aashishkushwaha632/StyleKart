import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { productsAPI } from '../services/api';
import './Products.css';

/**
 * Products Page (src/pages/Products.jsx)
 * ----------------------------------------
 * NOW CONNECTED TO BACKEND API:
 *   GET /api/products?search=&category=&minPrice=&maxPrice=&sort=
 *
 * Preserves all existing:
 *  - Search, category filter, price range, sort controls
 *  - ProductCard design and layout
 *  - Responsive grid
 *  - Empty state card
 *
 * NEW:
 *  - Loads products from MongoDB via backend
 *  - Loading skeleton while fetching
 *  - API error state with retry button
 *  - No hardcoded product data shown as real data
 */
function Products({ onAddToCart }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';

  // ─── API state ──────────────────────────────────────────────────────────
  const [products,  setProducts]  = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError,  setApiError]  = useState('');

  // ─── Filter / Search / Sort state ───────────────────────────────────────
  const [searchQuery,       setSearchQuery]       = useState('');
  const [selectedCategory,  setSelectedCategory]  = useState(initialCategory);
  const [minPrice,          setMinPrice]          = useState('');
  const [maxPrice,          setMaxPrice]          = useState('');
  const [sortBy,            setSortBy]            = useState('default');

  // Sync category state if URL query parameter changes (e.g. from Categories section)
  useEffect(() => {
    const urlCategory = searchParams.get('category') || 'all';
    setSelectedCategory(urlCategory);
  }, [searchParams]);

  const categoryOptions = [
    { label: 'All Products', value: 'all' },
    { label: 'Men',          value: 'Men' },
    { label: 'Women',        value: 'Women' },
    { label: 'Shoes',        value: 'Shoes' },
    { label: 'Accessories',  value: 'Accessories' },
  ];

  // ─── Fetch products from backend ─────────────────────────────────────────
  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    try {
      const params = {};
      if (searchQuery.trim())              params.search    = searchQuery.trim();
      if (selectedCategory !== 'all')      params.category  = selectedCategory;
      if (minPrice !== '')                 params.minPrice  = minPrice;
      if (maxPrice !== '')                 params.maxPrice  = maxPrice;
      if (sortBy === 'low-to-high')        params.sort      = 'low-to-high';
      else if (sortBy === 'high-to-low')   params.sort      = 'high-to-low';

      const response = await productsAPI.getAll(params);
      // Backend sends: { success, message, data: [...products], meta: { count } }
      const data = response.data?.data;
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setApiError(
        err.message === 'Network Error'
          ? 'Cannot reach the server. Make sure the backend is running on port 5000.'
          : err.response?.data?.message || 'Failed to load products. Please try again.'
      );
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedCategory, minPrice, maxPrice, sortBy]);

  // Fetch on mount and whenever filter/sort state changes
  useEffect(() => {
    // Debounce search to avoid firing on every keystroke
    const timer = setTimeout(fetchProducts, searchQuery ? 400 : 0);
    return () => clearTimeout(timer);
  }, [fetchProducts, searchQuery]);

  // ─── Helpers ─────────────────────────────────────────────────────────────
  const isFiltered =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    minPrice !== '' ||
    maxPrice !== '' ||
    sortBy !== 'default';

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('default');
    if (searchParams.has('category')) {
      setSearchParams({});
    }
  };

  const handleCategoryChange = (catValue) => {
    setSelectedCategory(catValue);
    if (catValue === 'all') {
      if (searchParams.has('category')) setSearchParams({});
    } else {
      setSearchParams({ category: catValue });
    }
  };

  const isInvalidPriceRange =
    minPrice !== '' &&
    maxPrice !== '' &&
    parseFloat(minPrice) > parseFloat(maxPrice) &&
    !isNaN(parseFloat(minPrice)) &&
    !isNaN(parseFloat(maxPrice));

  // ─── Loading Skeleton ─────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="products-page">
        <div className="container">
          <div className="products-header">
            <span className="section-tag">StyleKart Catalog</span>
            <h1 className="products-page-title">Explore All Products</h1>
          </div>
          <div className="products-listing-grid">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="product-card-skeleton" style={{
                background: '#f3f4f6',
                borderRadius: 'var(--radius)',
                height: '360px',
                animation: 'pulse 1.5s ease-in-out infinite',
              }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ─── API Error State ──────────────────────────────────────────────────────
  if (apiError) {
    return (
      <div className="products-page">
        <div className="container">
          <div className="no-products-found-card" style={{ padding: '3rem 2rem' }}>
            <span className="empty-icon">⚠️</span>
            <h3 className="empty-title">Could Not Load Products</h3>
            <p className="empty-desc">{apiError}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={fetchProducts}
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="products-page">
      <div className="container">
        {/* Page Header */}
        <div className="products-header">
          <span className="section-tag">StyleKart Catalog</span>
          <h1 className="products-page-title">Explore All Products</h1>
          <p className="products-page-subtitle">
            Search, filter, and discover trendsetting apparel, footwear, and accessories.
          </p>
        </div>

        {/* Filter Toolbar */}
        <div className="filter-toolbar">
          {/* Top Row: Search + Sort */}
          <div className="toolbar-top-row">
            {/* Search */}
            <div className="search-box-wrapper">
              <span className="search-box-icon">🔍</span>
              <input
                type="text"
                className="search-box-input"
                placeholder="Search products by name (e.g. jacket, dress)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search products by name"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setSearchQuery('')}
                  title="Clear search"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Sort */}
            <div className="sort-box-wrapper">
              <label htmlFor="sort-select" className="sort-label">Sort by:</label>
              <select
                id="sort-select"
                className="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="default">Default sorting</option>
                <option value="low-to-high">Price: Low to High</option>
                <option value="high-to-low">Price: High to Low</option>
              </select>
            </div>
          </div>

          {/* Bottom Row: Category Pills + Price */}
          <div className="toolbar-bottom-row">
            {/* Category Pills */}
            <div className="category-filter-group">
              <span className="filter-group-label">Category:</span>
              <div className="category-pills">
                {categoryOptions.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    className={`category-pill-btn ${selectedCategory === cat.value ? 'active' : ''}`}
                    onClick={() => handleCategoryChange(cat.value)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="price-filter-group">
              <span className="filter-group-label">Price ($):</span>
              <div className="price-inputs">
                <input
                  type="number"
                  className="price-input"
                  placeholder="Min"
                  min="0"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  aria-label="Minimum price"
                />
                <span className="price-dash">–</span>
                <input
                  type="number"
                  className="price-input"
                  placeholder="Max"
                  min="0"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  aria-label="Maximum price"
                />
              </div>
            </div>

            {/* Clear Filters */}
            {isFiltered && (
              <button
                type="button"
                className="clear-filters-btn"
                onClick={handleClearFilters}
                title="Reset all filters"
              >
                <span className="clear-icon">↺</span> Clear Filters
              </button>
            )}
          </div>

          {/* Price validation warning */}
          {isInvalidPriceRange && (
            <div className="price-validation-warning" role="alert">
              ⚠️ Minimum price (${minPrice}) is higher than Maximum price (${maxPrice}). Please adjust the values.
            </div>
          )}
        </div>

        {/* Results Info Bar */}
        <div className="results-info-bar">
          <span className="results-count">
            Showing <strong>{products.length}</strong> products
            {isFiltered ? ' matching your filters' : ''}
          </span>

          {/* Active Filter Chips */}
          {isFiltered && (
            <div className="active-filters-chips">
              {searchQuery && (
                <span className="filter-chip">
                  Search: "{searchQuery}"
                  <button type="button" onClick={() => setSearchQuery('')}>✕</button>
                </span>
              )}
              {selectedCategory !== 'all' && (
                <span className="filter-chip">
                  Category: {selectedCategory}
                  <button type="button" onClick={() => setSelectedCategory('all')}>✕</button>
                </span>
              )}
              {minPrice !== '' && (
                <span className="filter-chip">
                  Min: ${minPrice}
                  <button type="button" onClick={() => setMinPrice('')}>✕</button>
                </span>
              )}
              {maxPrice !== '' && (
                <span className="filter-chip">
                  Max: ${maxPrice}
                  <button type="button" onClick={() => setMaxPrice('')}>✕</button>
                </span>
              )}
              {sortBy !== 'default' && (
                <span className="filter-chip">
                  Sort: {sortBy === 'low-to-high' ? 'Low to High' : 'High to Low'}
                  <button type="button" onClick={() => setSortBy('default')}>✕</button>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Product Grid or Empty State */}
        {products.length > 0 ? (
          <div className="products-listing-grid">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        ) : (
          <div className="no-products-found-card">
            <span className="empty-icon">🔍</span>
            <h3 className="empty-title">No Products Found</h3>
            <p className="empty-desc">
              We couldn't find any products matching your current search or filter combination.
              Try adjusting your keywords, clearing filters, or resetting your price range.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleClearFilters}
            >
              Reset All Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default Products;
