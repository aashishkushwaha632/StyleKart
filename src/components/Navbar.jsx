import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import './Navbar.css';

/**
 * Navbar Component (src/components/Navbar.jsx)
 * ---------------------------------------------
 * PHASE 1 INTEGRATION:
 *  - "Sign In" button now navigates to /login
 *  - Shows authenticated user's name when logged in
 *  - Shows "Logout" button when authenticated
 *  - Preserves all existing design and layout
 *
 * Props:
 *  - cartCount (number): Current total quantity of items in cart.
 */
function Navbar({ cartCount }) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, isAuthenticated, logout, isLoading } = useAuth();
  const { wishlistCount } = useWishlist();
  const navigate = useNavigate();

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  const handleLogout = async () => {
    await logout();
    navigate('/');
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
          <li><Link to="/"         onClick={() => setIsMenuOpen(false)}>Home</Link></li>
          <li><Link to="/products" onClick={() => setIsMenuOpen(false)}>Products</Link></li>
          <li><a href="/#categories" onClick={() => setIsMenuOpen(false)}>Categories</a></li>
          <li><a href="/#featured"   onClick={() => setIsMenuOpen(false)}>Featured</a></li>
          <li><a href="#footer"      onClick={() => setIsMenuOpen(false)}>Contact</a></li>
        </ul>

        {/* Action Icons */}
        <div className="navbar-actions">
          {/* Wishlist — Phase 2.2 */}
          <Link to="/wishlist" className="action-btn cart-btn" title="Wishlist" aria-label="Wishlist">
            <span className="action-icon">{wishlistCount > 0 ? '❤️' : '🤍'}</span>
            <span className="action-label">Wishlist</span>
            {wishlistCount > 0 && <span className="cart-badge">{wishlistCount}</span>}
          </Link>

          {/* Cart */}
          <Link to="/cart" className="action-btn cart-btn" title="Shopping Cart" aria-label="Cart">
            <span className="action-icon">🛒</span>
            <span className="action-label">Cart</span>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </Link>

          {/* Auth: loading → nothing, authenticated → admin(if admin)+orders+user+logout, guest → Sign In */}
          {!isLoading && (
            isAuthenticated ? (
              <>
                {user?.role === 'admin' && (
                  <Link to="/admin" className="action-btn" title="Admin Dashboard" aria-label="Admin Dashboard">
                    <span className="action-icon">🛡️</span>
                    <span className="action-label">Admin</span>
                  </Link>
                )}
                <Link to="/orders" className="action-btn" title="My Orders" aria-label="My Orders">
                  <span className="action-icon">📦</span>
                  <span className="action-label">Orders</span>
                </Link>
                <span className="action-btn" style={{ cursor: 'default', gap: '0.3rem' }}>
                  <span className="action-icon">👤</span>
                  <span className="action-label" style={{ maxWidth: '80px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user?.name?.split(' ')[0] || 'Account'}
                  </span>
                </span>
                <button className="login-btn" onClick={handleLogout} title="Logout">
                  Logout
                </button>
              </>
            ) : (
              <button className="login-btn" onClick={() => navigate('/login')}>
                Sign In
              </button>
            )
          )}

          {/* Mobile Hamburger */}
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
