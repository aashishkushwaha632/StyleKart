import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './Navbar.css';

/**
 * Navbar Component
 * ----------------
 * Purpose: Provides top-level branding, site navigation links,
 * search bar, and cart badge indicator.
 *
 * Props:
 *  - cartCount (number): Current total quantity of items in cart.
 */
function Navbar({ cartCount }) {
  // Local state to toggle the navigation menu on mobile devices
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <header className="navbar-wrapper">
      {/* Top promotional announcement strip */}
      <div className="top-banner">
        <span>🎉 Special Offer: Flat 50% OFF on your first purchase! Use code <strong>STYLE50</strong></span>
      </div>

      <nav className="navbar container">
        {/* Brand Logo */}
        <div className="navbar-brand">
          <Link to="/" className="logo">
            <span className="logo-icon">🛍️</span>
            Style<span className="logo-highlight">Kart</span>
          </Link>
        </div>

        {/* Search Bar */}
        <div className="navbar-search">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search fashion, brands, collections..."
            aria-label="Search"
          />
        </div>

        {/* Navigation Links */}
        <ul className={`nav-links ${isMenuOpen ? 'open' : ''}`}>
          <li><Link to="/" onClick={() => setIsMenuOpen(false)}>Home</Link></li>
          <li><Link to="/products" onClick={() => setIsMenuOpen(false)}>Products</Link></li>
          <li><a href="/#categories" onClick={() => setIsMenuOpen(false)}>Categories</a></li>
          <li><a href="/#featured" onClick={() => setIsMenuOpen(false)}>Featured</a></li>
          <li><a href="#footer" onClick={() => setIsMenuOpen(false)}>Contact</a></li>
        </ul>

        {/* Action Icons (Wishlist, Cart, Login) */}
        <div className="navbar-actions">
          <button className="action-btn" title="Wishlist" aria-label="Wishlist">
            <span className="action-icon">🤍</span>
            <span className="action-label">Wishlist</span>
          </button>

          {/* Cart Action Button linking to /cart */}
          <Link to="/cart" className="action-btn cart-btn" title="Shopping Cart" aria-label="Cart">
            <span className="action-icon">🛒</span>
            <span className="action-label">Cart</span>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </Link>

          <button className="login-btn">Sign In</button>

          {/* Mobile Hamburger Button */}
          <button
            className="hamburger-btn"
            onClick={toggleMenu}
            aria-label="Toggle Navigation"
          >
            {isMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
