import React from 'react';
import { Link } from 'react-router-dom';
import './Hero.css';

/**
 * Hero Component
 * --------------
 * Purpose: The prominent headline section at the top of the homepage.
 * It immediately introduces the StyleKart brand, highlights the current
 * sale campaign, and invites users to take action with CTA buttons.
 */
function Hero() {
  return (
    <section id="home" className="hero-section">
      <div className="container hero-container">
        {/* Left Column: Text Content & Actions */}
        <div className="hero-content">
          <div className="hero-badge">
            <span className="badge-pulse"></span>
            Fresh Collection 2026
          </div>

          <h1 className="hero-title">
            Elevate Your Everyday <span className="highlight-text">Style</span>
          </h1>

          <p className="hero-description">
            Discover carefully curated modern apparel and accessories crafted
            for confidence, comfort, and distinction. Enjoy exclusive discounts
            on our newest arrivals.
          </p>

          <div className="hero-buttons">
            <Link to="/products" className="btn btn-primary">
              Shop Collection →
            </Link>
            <a href="#categories" className="btn btn-secondary">
              Browse Categories
            </a>
          </div>

          {/* Social Proof / Trust Badges */}
          <div className="hero-features">
            <div className="feature-item">
              <span className="feature-icon">🚚</span>
              <div>
                <strong>Free Delivery</strong>
                <p>On orders above $49</p>
              </div>
            </div>

            <div className="feature-item">
              <span className="feature-icon">🔄</span>
              <div>
                <strong>Easy 30-Day Returns</strong>
                <p>Hassle-free guarantee</p>
              </div>
            </div>

            <div className="feature-item">
              <span className="feature-icon">✨</span>
              <div>
                <strong>100% Authentic</strong>
                <p>Direct from top brands</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Hero Visual Image with Floating Badges */}
        <div className="hero-image-wrapper">
          <div className="hero-image-card">
            <img
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=900&auto=format&fit=crop&q=80"
              alt="Fashion Model Showcase"
              className="hero-main-img"
            />
            
            {/* Floating Offer Badge */}
            <div className="floating-badge badge-offer">
              <span className="badge-icon">🏷️</span>
              <div>
                <p className="badge-title">Special Discount</p>
                <p className="badge-subtitle">Flat <strong>50% OFF</strong></p>
              </div>
            </div>

            {/* Floating Rating Badge */}
            <div className="floating-badge badge-rating">
              <span className="badge-icon">⭐</span>
              <div>
                <p className="badge-title">4.9 / 5 Rating</p>
                <p className="badge-subtitle">Over 15,000+ happy buyers</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
