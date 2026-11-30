import React from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import './Wishlist.css';

/**
 * Wishlist Page (src/pages/Wishlist.jsx)
 * --------------------------------------
 * PHASE 2.2: Connected to backend GET /api/wishlist, DELETE /api/wishlist/remove/:productId
 *
 * Displays:
 *  - Product image, name, price, category
 *  - Product details link
 *  - Remove from wishlist button
 *  - Add to cart button (calls CartContext without removing from wishlist)
 *  - Loading state, error state with retry, and empty state
 */
function Wishlist() {
  const {
    wishlistItems,
    isWishlistLoading,
    wishlistError,
    refreshWishlist,
    removeFromWishlist,
  } = useWishlist();

  const { addToCart } = useCart();

  // Loading state
  if (isWishlistLoading) {
    return (
      <div className="wishlist-page">
        <div className="container">
          <div className="wishlist-header">
            <span className="section-tag">Saved Favorites</span>
            <h1 className="wishlist-page-title">My Wishlist</h1>
          </div>
          <div className="wishlist-grid">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="wishlist-card-skeleton"
                style={{
                  background: '#f3f4f6',
                  borderRadius: 'var(--radius)',
                  height: '360px',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (wishlistError && wishlistItems.length === 0) {
    return (
      <div className="wishlist-page empty-wishlist-page">
        <div className="container">
          <div className="empty-wishlist-card">
            <span className="empty-wishlist-icon">⚠️</span>
            <h1 className="empty-wishlist-title">Could Not Load Wishlist</h1>
            <p className="empty-wishlist-desc">{wishlistError}</p>
            <button type="button" className="btn btn-primary" onClick={refreshWishlist}>
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Empty state
  if (wishlistItems.length === 0) {
    return (
      <div className="wishlist-page empty-wishlist-page">
        <div className="container">
          <div className="empty-wishlist-card">
            <span className="empty-wishlist-icon">🤍</span>
            <h1 className="empty-wishlist-title">Your Wishlist is Empty</h1>
            <p className="empty-wishlist-desc">
              Save your favorite fashion pieces here to revisit or move to your cart anytime.
            </p>
            <Link to="/products" className="btn btn-primary">
              Explore Products →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wishlist-page">
      <div className="container">
        {/* Breadcrumb */}
        <nav className="wishlist-breadcrumb" aria-label="Breadcrumb">
          <Link to="/" className="breadcrumb-link">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link to="/products" className="breadcrumb-link">Products</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Wishlist ({wishlistItems.length})</span>
        </nav>

        {/* Page Header */}
        <div className="wishlist-header">
          <div>
            <span className="section-tag">Saved Favorites</span>
            <h1 className="wishlist-page-title">
              My Wishlist <span className="wishlist-count-pill">({wishlistItems.length})</span>
            </h1>
          </div>
          <Link to="/products" className="continue-shopping-link">
            ← Continue Shopping
          </Link>
        </div>

        {/* Inline error banner if a remove failed */}
        {wishlistError && (
          <div className="wishlist-error-banner" role="alert">
            <span>⚠️ {wishlistError}</span>
          </div>
        )}

        {/* Wishlist Grid */}
        <div className="wishlist-grid">
          {wishlistItems.map((item) => (
            <div key={item.productId} className="wishlist-card">
              <Link
                to={`/products/${item.productId}`}
                className="wishlist-img-link"
                title={item.name}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="wishlist-img"
                  loading="lazy"
                />
                {item.tag && <span className="wishlist-tag">{item.tag}</span>}
              </Link>

              <div className="wishlist-card-body">
                {item.category && (
                  <span className="wishlist-category">{item.category}</span>
                )}
                <h3 className="wishlist-item-name">
                  <Link to={`/products/${item.productId}`}>{item.name}</Link>
                </h3>

                <div className="wishlist-price-row">
                  <span className="wishlist-price">₹{item.price.toFixed(2)}</span>
                  {item.originalPrice > item.price && (
                    <span className="wishlist-original-price">
                      ₹{item.originalPrice.toFixed(2)}
                    </span>
                  )}
                </div>

                <div className="wishlist-card-actions">
                  <button
                    type="button"
                    className="wishlist-add-cart-btn"
                    onClick={() => addToCart(item)}
                  >
                    + Add to Cart
                  </button>
                  <div className="wishlist-secondary-actions">
                    <Link
                      to={`/products/${item.productId}`}
                      className="wishlist-details-link"
                    >
                      View Details
                    </Link>
                    <button
                      type="button"
                      className="wishlist-remove-btn"
                      onClick={() => removeFromWishlist(item.productId)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Wishlist;
