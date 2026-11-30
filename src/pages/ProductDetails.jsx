import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import './ProductDetails.css';

/**
 * ProductDetails Page (src/pages/ProductDetails.jsx)
 * ---------------------------------------------------
 * NOW CONNECTED TO BACKEND API:
 *   GET /api/products/:id  (id is a positive integer)
 *
 * Preserves all existing:
 *  - Product showcase layout (image left, info right)
 *  - Size selector, color selector
 *  - Add to Cart button with feedback
 *  - Breadcrumb, back link
 *  - Perks section
 *
 * NEW:
 *  - Fetches product data from backend on mount
 *  - Loading state while fetching
 *  - 404 / error state for invalid or missing products
 */
function ProductDetails({ onAddToCart }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();

  // ─── API state ───────────────────────────────────────────────────────────
  const [product,   setProduct]   = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError,  setApiError]  = useState('');

  // ─── UI state ────────────────────────────────────────────────────────────
  const [selectedSize,  setSelectedSize]  = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [isAdded,       setIsAdded]       = useState(false);

  // ─── Fetch product ────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchProduct = async () => {
      setIsLoading(true);
      setApiError('');
      setProduct(null);

      try {
        const response = await productsAPI.getById(id);
        // Backend sends: { success, message, data: { product object } }
        const data = response.data?.data;
        if (data) {
          setProduct(data);
          setSelectedSize(data.sizes?.[0]  || '');
          setSelectedColor(data.colors?.[0] || '');
        } else {
          setApiError('Product data not available.');
        }
      } catch (err) {
        if (err.response?.status === 404) {
          setApiError('not_found');
        } else if (err.response?.status === 400) {
          setApiError('not_found');
        } else if (err.message === 'Network Error') {
          setApiError('Cannot connect to server. Make sure the backend is running.');
        } else {
          setApiError(err.response?.data?.message || 'Failed to load product.');
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // ─── Add to Cart ─────────────────────────────────────────────────────────
  const handleAddToCart = () => {
    if (onAddToCart && product) {
      onAddToCart({ ...product, selectedSize, selectedColor });
    }
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  // ─── Loading State ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="product-details-page">
        <div className="container">
          <div style={{
            display: 'flex',
            gap: '2rem',
            marginTop: '2rem',
            animation: 'pulse 1.5s ease-in-out infinite',
          }}>
            <div style={{ width: '50%', height: '480px', background: '#f3f4f6', borderRadius: 'var(--radius)' }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {[80, 50, 30, 100, 60, 40].map((w, i) => (
                <div key={i} style={{ width: `${w}%`, height: '20px', background: '#f3f4f6', borderRadius: '6px' }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Not Found / Error ────────────────────────────────────────────────────
  if (apiError === 'not_found' || (!product && !isLoading)) {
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

  if (apiError) {
    return (
      <div className="product-not-found-page">
        <div className="container">
          <div className="not-found-card">
            <span className="not-found-icon">⚠️</span>
            <h1 className="not-found-title">Could Not Load Product</h1>
            <p className="not-found-message">{apiError}</p>
            <Link to="/products" className="btn btn-primary">← Back to All Products</Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── Render Product ───────────────────────────────────────────────────────
  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div className="product-details-page">
      <div className="container">
        {/* Breadcrumb */}
        <nav className="details-breadcrumb" aria-label="Breadcrumb">
          <Link to="/" className="breadcrumb-link">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link to="/products" className="breadcrumb-link">Products</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{product.name}</span>
        </nav>

        {/* Back link */}
        <Link to="/products" className="back-to-products-btn">
          ← Back to Products
        </Link>

        {/* Main Grid */}
        <div className="details-grid">
          {/* Left: Image */}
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
              {discountPercent > 0 && (
                <span className="details-discount-badge">-{discountPercent}% OFF</span>
              )}
            </div>
          </div>

          {/* Right: Info */}
          <div className="details-info-wrapper">
            <span className="details-category">{product.category}</span>
            <h1 className="details-title">{product.name}</h1>

            {/* Rating */}
            <div className="details-rating-row">
              <span className="details-stars">★ {product.rating}</span>
              <span className="details-reviews">
                ({product.reviews} verified customer reviews)
              </span>
            </div>

            {/* Price */}
            <div className="details-price-row">
              <span className="details-current-price">
                ${product.price?.toFixed(2)}
              </span>
              {product.originalPrice && (
                <span className="details-original-price">
                  ${product.originalPrice.toFixed(2)}
                </span>
              )}
              {product.originalPrice && (
                <span className="details-save-label">
                  Save ${(product.originalPrice - product.price).toFixed(2)}
                </span>
              )}
            </div>

            {/* Description */}
            <div className="details-section">
              <h3 className="details-section-title">Description</h3>
              <p className="details-description">{product.description}</p>
            </div>

            {/* Sizes */}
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

            {/* Colors */}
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

            {/* Add to Cart + Wishlist */}
            <div className="details-actions">
              <button
                type="button"
                className={`detail-add-btn ${isAdded ? 'added' : ''}`}
                onClick={handleAddToCart}
              >
                {isAdded ? '✓ Added to Cart!' : '+ Add to Cart'}
              </button>
              <button
                type="button"
                className={`detail-wishlist-btn ${isAuthenticated && isInWishlist(product.id) ? 'wishlisted' : ''}`}
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate('/login');
                    return;
                  }
                  toggleWishlist(product.id);
                }}
                aria-label={isAuthenticated && isInWishlist(product.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
              >
                {isAuthenticated && isInWishlist(product.id) ? '❤️ Wishlisted' : '🤍 Add to Wishlist'}
              </button>
            </div>

            {/* Perks */}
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
