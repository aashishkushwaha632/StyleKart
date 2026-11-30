import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import './ProductCard.css';

/**
 * ProductCard Component (Reusable)
 * --------------------------------
 * Purpose: Reusable card component to display product details (image,
 * name, category, price, discount badge) with a 'View Details' link
 * and an interactive 'Add to Cart' button.
 *
 * Props:
 *  - product: Product object with id, name, category, price, originalPrice, etc.
 *  - onAddToCart: Function called when 'Add to Cart' is clicked.
 */
function ProductCard({ product, onAddToCart }) {
  // Local state for interactive button feedback
  const [isAdded, setIsAdded] = useState(false);
  const { isAuthenticated } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const navigate = useNavigate();

  const wishlisted = isAuthenticated && isInWishlist(product.id);

  // Calculate discount percentage
  const discountPercent = Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100
  );

  const handleAdd = (e) => {
    e.preventDefault();
    if (onAddToCart) {
      onAddToCart(product);
    }
    setIsAdded(true);

    // Reset button text after 1.5 seconds
    setTimeout(() => {
      setIsAdded(false);
    }, 1500);
  };

  const handleWishlistToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    toggleWishlist(product.id);
  };

  return (
    <div className="product-card">
      {/* Clickable Image Container */}
      <Link
        to={`/products/${product.id}`}
        className="product-image-container"
        title={`View ${product.name}`}
      >
        <img
          src={product.image}
          alt={product.name}
          className="product-image"
          loading="lazy"
        />

        {/* Tag badge (e.g., Best Seller, Trending) */}
        {product.tag && (
          <span className="product-tag">{product.tag}</span>
        )}

        {/* Discount badge */}
        <span className="product-discount">-{discountPercent}%</span>

        {/* Wishlist Heart Toggle */}
        <button
          type="button"
          className={`wishlist-heart-btn ${wishlisted ? 'wishlisted' : ''}`}
          onClick={handleWishlistToggle}
          title={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
          aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
        >
          {wishlisted ? '❤️' : '🤍'}
        </button>
      </Link>

      {/* Product Information */}
      <div className="product-info">
        <span className="product-category">{product.category}</span>
        <h4 className="product-name">
          <Link to={`/products/${product.id}`} title={product.name}>
            {product.name}
          </Link>
        </h4>

        {/* Ratings */}
        <div className="product-rating">
          <span className="stars">★ {product.rating}</span>
          <span className="reviews">({product.reviews})</span>
        </div>

        {/* Price Section */}
        <div className="product-price-row">
          <div className="prices">
            <span className="current-price">${product.price.toFixed(2)}</span>
            <span className="original-price">${product.originalPrice.toFixed(2)}</span>
          </div>
        </div>

        {/* Dual Actions: View Details + Add to Cart */}
        <div className="product-card-actions">
          <Link
            to={`/products/${product.id}`}
            className="view-details-btn"
          >
            View Details
          </Link>
          <button
            type="button"
            className={`add-to-cart-btn ${isAdded ? 'added' : ''}`}
            onClick={handleAdd}
          >
            {isAdded ? '✓ Added' : '+ Cart'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
