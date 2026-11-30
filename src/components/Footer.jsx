import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

/**
 * Footer Component
 * ----------------
 * Purpose: Provides bottom navigation links, brand mission,
 * newsletter subscription, customer support details, and copyright.
 */
function Footer() {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setIsSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer id="footer" className="footer">
      <div className="container">
        {/* Main Footer Grid */}
        <div className="footer-grid">
          {/* Column 1: Brand Info & Bio */}
          <div className="footer-col brand-col">
            <Link to="/" className="footer-logo">
              <span className="logo-icon">🛍️</span>
              Style<span className="logo-highlight">Kart</span>
            </Link>
            <p className="footer-desc">
              Your go-to online fashion destination for modern apparel, premium
              essentials, and trendsetting styles designed to empower your everyday look.
            </p>
            <div className="social-links">
              <a href="#" aria-label="Facebook">📘</a>
              <a href="#" aria-label="Instagram">📸</a>
              <a href="#" aria-label="Twitter">🐦</a>
              <a href="#" aria-label="Pinterest">📌</a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="footer-col">
            <h4 className="footer-heading">Quick Links</h4>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/products">All Products</Link></li>
              <li><Link to="/products">Men's Fashion</Link></li>
              <li><Link to="/products">Women's Fashion</Link></li>
              <li><Link to="/products">Featured Products</Link></li>
            </ul>
          </div>

          {/* Column 3: Customer Care */}
          <div className="footer-col">
            <h4 className="footer-heading">Customer Care</h4>
            <ul className="footer-links">
              <li><a href="#">Track Your Order</a></li>
              <li><a href="#">Shipping & Returns</a></li>
              <li><a href="#">Size Guide</a></li>
              <li><a href="#">FAQ & Support</a></li>
              <li><a href="#">Terms of Service</a></li>
            </ul>
          </div>

          {/* Column 4: Newsletter */}
          <div className="footer-col">
            <h4 className="footer-heading">Stay in Style</h4>
            <p className="newsletter-text">
              Subscribe to get special discounts, free giveaways, and once-in-a-lifetime deals.
            </p>

            {isSubscribed ? (
              <div className="subscribe-success">
                🎉 Thank you for subscribing! Check your inbox soon.
              </div>
            ) : (
              <form className="newsletter-form" onSubmit={handleSubscribe}>
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <button type="submit" className="subscribe-btn">
                  Join
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="footer-bottom">
          <p>© 2026 StyleKart. All rights reserved. Built with React & Vite.</p>
          <div className="payment-badges">
            <span>🔒 Secure Checkout</span>
            <span>•</span>
            <span>💳 Cards Accepted</span>
            <span>•</span>
            <span>⚡ Fast Shipping</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
