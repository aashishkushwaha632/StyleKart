import React, { useState, useMemo } from 'react';
import ProductCard from '../components/ProductCard';
import './Products.css';

/**
 * Products Page (src/pages/Products.jsx)
 * -------------------------------------
 * Stage 3 Implementation:
 *  - Real-time case-insensitive name search with quick-clear button.
 *  - Category filter pills (All Products, Men, Women, Shoes, Accessories).
 *  - Price range inputs (Min and Max) with validation.
 *  - Sorting dropdown (Default, Price: Low to High, Price: High to Low).
 *  - "Clear Filters" button to reset all controls at once.
 *  - Results counter and responsive empty-state card when no products match.
 *
 * Props:
 *  - products: Array of sample fashion products from src/data/products.js.
 *  - onAddToCart: Function to register cart additions (UI state).
 */
function Products({ products, onAddToCart }) {
  // 1. Search Query State
  const [searchQuery, setSearchQuery] = useState('');

  // 2. Category Filter State ('all', 'Men', 'Women', 'Shoes', 'Accessories')
  const [selectedCategory, setSelectedCategory] = useState('all');

  // 3. Price Filter States (Min & Max)
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // 4. Sorting State ('default', 'low-to-high', 'high-to-low')
  const [sortBy, setSortBy] = useState('default');

  // Defined Category Options according to Stage 3 specifications
  const categoryOptions = [
    { label: 'All Products', value: 'all' },
    { label: 'Men', value: 'Men' },
    { label: 'Women', value: 'Women' },
    { label: 'Shoes', value: 'Shoes' },
    { label: 'Accessories', value: 'Accessories' }
  ];

  // Helper to check if any non-default filter is currently active
  const isFiltered =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'all' ||
    minPrice !== '' ||
    maxPrice !== '' ||
    sortBy !== 'default';

  // Handler to reset all search, filter, and sorting states
  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('default');
  };

  /**
   * Combined Filter & Sort Pipeline
   * -------------------------------
   * Uses React's `useMemo` so that filtering and sorting only re-compute
   * when one of the dependencies (products, search, category, price, sort) changes.
   */
  const filteredProducts = useMemo(() => {
    // Step 1: Filter the products
    const filtered = products.filter((product) => {
      // A. Search by Name (case-insensitive, partial matching)
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        const matchesName = product.name.toLowerCase().includes(query);
        if (!matchesName) {
          return false;
        }
      }

      // B. Filter by Category
      if (selectedCategory !== 'all') {
        const productCat = product.category.toLowerCase();
        const selected = selectedCategory.toLowerCase();

        // Match against existing categories in products.js:
        // "Men's Wear", "Women's Wear", "Footwear", "Accessories"
        const matchesCategory =
          productCat === selected ||
          (selected === 'men' && productCat.includes('men') && !productCat.includes('women')) ||
          (selected === 'women' && productCat.includes('women')) ||
          (selected === 'shoes' && (productCat.includes('footwear') || productCat.includes('shoes'))) ||
          (selected === 'accessories' && productCat.includes('accessories'));

        if (!matchesCategory) {
          return false;
        }
      }

      // C. Filter by Price Range
      const min = parseFloat(minPrice);
      const max = parseFloat(maxPrice);

      // Validate and apply Min Price
      if (!isNaN(min) && min >= 0) {
        if (product.price < min) {
          return false;
        }
      }

      // Validate and apply Max Price
      if (!isNaN(max) && max >= 0) {
        if (product.price > max) {
          return false;
        }
      }

      return true;
    });

    // Step 2: Sort the filtered products (without mutating original array)
    const sorted = [...filtered];

    if (sortBy === 'low-to-high') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'high-to-low') {
      sorted.sort((a, b) => b.price - a.price);
    }

    return sorted;
  }, [products, searchQuery, selectedCategory, minPrice, maxPrice, sortBy]);

  // Validation warning if minPrice > maxPrice
  const isInvalidPriceRange =
    minPrice !== '' &&
    maxPrice !== '' &&
    parseFloat(minPrice) > parseFloat(maxPrice) &&
    !isNaN(parseFloat(minPrice)) &&
    !isNaN(parseFloat(maxPrice));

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

        {/* =========================================================
            STAGE 3: SEARCH, FILTER, AND SORT TOOLBAR
            ========================================================= */}
        <div className="filter-toolbar">
          {/* Top Row: Search Input & Sort Dropdown */}
          <div className="toolbar-top-row">
            {/* A. Search Bar */}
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

            {/* D. Sorting Dropdown */}
            <div className="sort-box-wrapper">
              <label htmlFor="sort-select" className="sort-label">
                Sort by:
              </label>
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

          {/* Middle Row: Category Pills & Price Inputs */}
          <div className="toolbar-bottom-row">
            {/* B. Category Filter Tabs */}
            <div className="category-filter-group">
              <span className="filter-group-label">Category:</span>
              <div className="category-pills">
                {categoryOptions.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    className={`category-pill-btn ${selectedCategory === cat.value ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat.value)}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* C. Price Range Inputs */}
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

            {/* E. Clear Filters Button */}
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

          {/* Price Range Validation Warning (if applicable) */}
          {isInvalidPriceRange && (
            <div className="price-validation-warning" role="alert">
              ⚠️ Minimum price (${minPrice}) is higher than Maximum price (${maxPrice}). Please adjust the values.
            </div>
          )}
        </div>

        {/* F. Results Information Bar */}
        <div className="results-info-bar">
          <span className="results-count">
            Showing <strong>{filteredProducts.length}</strong> of {products.length} products
          </span>

          {/* Active Filter Badges */}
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
        {filteredProducts.length > 0 ? (
          <div className="products-listing-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>
        ) : (
          /* Empty State View */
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
