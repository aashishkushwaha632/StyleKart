import React from 'react';
import { Link } from 'react-router-dom';
import './Categories.css';

/**
 * Categories Component
 * --------------------
 * Purpose: Displays the dedicated Men's and Women's fashion categories.
 * Allows users to easily browse collections tailored to their preferences.
 */
function Categories() {
  const categoriesList = [
    {
      id: 'men',
      title: "Men's Collection",
      subtitle: "Casuals, Formal, Streetwear & Footwear",
      itemCount: "140+ Items",
      image: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=800&auto=format&fit=crop&q=80",
      tag: "Trending 2026",
      link: "/products"
    },
    {
      id: 'women',
      title: "Women's Collection",
      subtitle: "Dresses, Tops, Cardigans & Handbags",
      itemCount: "220+ Items",
      image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&auto=format&fit=crop&q=80",
      tag: "Best Sellers",
      link: "/products"
    }
  ];

  return (
    <section id="categories" className="categories-section">
      <div className="container">
        {/* Section Heading */}
        <div className="section-header">
          <span className="section-tag">Featured Collections</span>
          <h2 className="section-title">Shop by Category</h2>
          <p className="section-subtitle">
            Find the perfect look with our hand-picked styles for men and women.
          </p>
        </div>

        {/* Category Cards Grid */}
        <div className="categories-grid">
          {categoriesList.map((category) => (
            <div key={category.id} className="category-card">
              <div className="category-image-container">
                <img
                  src={category.image}
                  alt={category.title}
                  className="category-img"
                  loading="lazy"
                />
                <div className="category-overlay"></div>
              </div>

              <div className="category-content">
                <span className="category-badge">{category.tag}</span>
                <h3 className="category-name">{category.title}</h3>
                <p className="category-desc">{category.subtitle}</p>
                <span className="category-count">{category.itemCount}</span>

                <Link to={category.link} className="category-link-btn">
                  Explore Now →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Categories;
