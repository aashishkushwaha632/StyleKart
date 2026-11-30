import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import './ProductDetails.css';

/**
 * ProductDetails Page (src/pages/ProductDetails.jsx)
 * -------------------------------------------------
 * Purpose: Dynamic Product Details page for a specific item.
 * Reads the product `id` from the URL via React Router's `useParams()`.
 *
 * Features:
 *  - Large showcase image.
 *  - Product name, category, price, and discount calculations.
 *  - Detailed fabric/style description.
 *  - Size selector and Color options (interactive UI state).
 *  - Functional 'Add to Cart' with chosen size/color.
 *  - 'Back to Products' navigation link.
 *  - Friendly 'Product Not Found' fallback for invalid IDs.
 *
 * Props:
 *  - products: Array of product objects.
 *  - onAddToCart: Function to register cart addition.
 */
function ProductDetails({ products, onAddToCart }) {
  // Extract dynamic `id` from URL route (/products/:id)
  const { id } = useParams();

  // Find the matching product by ID
  const product = products.find((item) => item.id === parseInt(id, 10));

  // Local state for UI selections (size, color, and button feedback)
  const [selectedSize, setSelectedSize] = useState(
    product && product.sizes && product.sizes.length > 0 ? product.sizes[0] : ''
  );
  const [selectedColor, setSelectedColor] = useState(
    product && product.colors && product.colors.length > 0 ? product.colors[0] : ''
  );
  const [isAdded, setIsAdded] = useState(false);

  // If ID does not match any existing product, render "Product Not Found"
  if (!product) {
    return (
      <div className="product-not-found-page">
        <div className="container">
          <div className="not-found-card">
            <span className="not-found-icon">🔍</span>
            <h1 className="not-found-title">Product Not Found</h1>
            <p className="not-found-message">
              We could not find any item matching ID "<strong>{id}</strong>".
              The link may be broken, or the item might have been moved.
            </p>
            <Link to="/products" className="btn btn-primary">
              ← Back to All Products
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Calculate discount percentage
  const discountPercent = Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100
  );

  // Handle Add to Cart button click with chosen variant options
  const handleAddToCart = () => {
    if (onAddToCart) {
      onAddToCart({
        ...product,
        selectedSize,
        selectedColor
      });
    }
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
  };

  return (
    <div className="product-details-page">
      <div className="container">
        {/* Breadcrumb / Back Link */}
        <nav className="details-breadcrumb" aria-label="Breadcrumb">
          <Link to="/" className="breadcrumb-link">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link to="/products" className="breadcrumb-link">Products</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{product.name}</span>
        </nav>

        {/* Back to Products Shortcut */}
        <Link to="/products" className="back-to-products-btn">
          ← Back to Products
        </Link>

        {/* Main Product Showcase Grid */}
        <div className="details-grid">
          {/* Left Column: Large Product Image */}
          <div className="details-image-wrapper">
            <div className="details-image-card">
              <img
                src={product.image}
                alt={product.name}
                className="details-main-img"
              />
              {product.tag && (
                <span className="details-tag-badge">{product.tag}</span>
              )}
              <span className="details-discount-badge">-{discountPercent}% OFF</span>
            </div>
          </div>

          {/* Right Column: Detailed Product Information */}
          <div className="details-info-wrapper">
            <span className="details-category">{product.category}</span>
            <h1 className="details-title">{product.name}</h1>

            {/* Ratings & Reviews */}
            <div className="details-rating-row">
              <span className="details-stars">★ {product.rating}</span>
              <span className="details-reviews">
                ({product.reviews} verified customer reviews)
              </span>
            </div>

            {/* Pricing Section */}
            <div className="details-price-row">
              <span className="details-current-price">
                ${product.price.toFixed(2)}
              </span>
              <span className="details-original-price">
                ${product.originalPrice.toFixed(2)}
              </span>
              <span className="details-save-label">
                Save ${(product.originalPrice - product.price).toFixed(2)}
              </span>
            </div>

            {/* Product Description */}
            <div className="details-section">
              <h3 className="details-section-title">Description</h3>
              <p className="details-description">{product.description}</p>
            </div>

            {/* Size Selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="details-section">
                <div className="details-label-row">
                  <h3 className="details-section-title">Available Sizes</h3>
                  <span className="selected-hint">Selected: <strong>{selectedSize}</strong></span>
                </div>
                <div className="size-options">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`size-btn ${selectedSize === size ? 'active' : ''}`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Available Colors */}
            {product.colors && product.colors.length > 0 && (
              <div className="details-section">
                <div className="details-label-row">
                  <h3 className="details-section-title">Available Colors</h3>
                  <span className="selected-hint">Selected: <strong>{selectedColor}</strong></span>
                </div>
                <div className="color-options">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`color-pill ${selectedColor === color ? 'active' : ''}`}
                      onClick={() => setSelectedColor(color)}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons: Add to Cart */}
            <div className="details-actions">
              <button
                type="button"
                className={`detail-add-btn ${isAdded ? 'added' : ''}`}
                onClick={handleAddToCart}
              >
                {isAdded ? '✓ Added to Cart!' : '+ Add to Cart'}
              </button>
            </div>

            {/* Value Highlights */}
            <div className="details-perks">
              <div className="perk-item">
                <span className="perk-icon">🚚</span>
                <span>Free delivery on orders over ₹999</span>
              </div>
              <div className="perk-item">
                <span className="perk-icon">🔄</span>
                <span>Easy 30-day returns and exchanges</span>
              </div>
              <div className="perk-item">
                <span className="perk-icon">✨</span>
                <span>100% Genuine, authentic brand product</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductDetails;
