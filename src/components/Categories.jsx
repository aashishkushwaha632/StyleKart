import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { categoriesAPI } from '../services/api';
import './Categories.css';

/**
 * Categories Component (src/components/Categories.jsx)
 * -----------------------------------------------------
 * NOW CONNECTED TO BACKEND API:
 *   GET /api/categories
 *   Response: { success, message, data: [ { name, slug, productCount }, ... ] }
 *
 * Preserves existing:
 *  - Category card design and layout
 *  - Overlay, badge, Explore Now button
 *
 * NEW:
 *  - Derives real category metadata from backend
 *  - Loading skeleton while fetching
 *  - Graceful fallback if API fails (shows static cards)
 *
 * Category images and display names are mapped locally since the
 * backend only provides name/slug/count — it does not store images.
 */

// Visual mapping: backend category name → display info
const CATEGORY_META = {
  "Men's Wear": {
    title:    "Men's Collection",
    subtitle: "Casuals, Formal, Streetwear & Footwear",
    image:    "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=800&auto=format&fit=crop&q=80",
    tag:      "Trending 2026",
    link:     "/products?category=Men",
  },
  "Women's Wear": {
    title:    "Women's Collection",
    subtitle: "Dresses, Tops, Cardigans & Handbags",
    image:    "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&auto=format&fit=crop&q=80",
    tag:      "Best Sellers",
    link:     "/products?category=Women",
  },
  "Footwear": {
    title:    "Footwear",
    subtitle: "Sneakers, Boots & Sandals",
    image:    "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80",
    tag:      "New Arrivals",
    link:     "/products?category=Shoes",
  },
  "Accessories": {
    title:    "Accessories",
    subtitle: "Bags, Belts & More",
    image:    "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=800&auto=format&fit=crop&q=80",
    tag:      "Trending",
    link:     "/products?category=Accessories",
  },
};

// Static fallback (shown only if API completely fails)
const FALLBACK_CATEGORIES = [
  {
    id:       'men',
    title:    "Men's Collection",
    subtitle: "Casuals, Formal, Streetwear & Footwear",
    itemCount: "Shop Now",
    image:    "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?w=800&auto=format&fit=crop&q=80",
    tag:      "Trending 2026",
    link:     "/products",
  },
  {
    id:       'women',
    title:    "Women's Collection",
    subtitle: "Dresses, Tops, Cardigans & Handbags",
    itemCount: "Shop Now",
    image:    "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&auto=format&fit=crop&q=80",
    tag:      "Best Sellers",
    link:     "/products",
  },
];

function Categories() {
  const [categories, setCategories] = useState([]);
  const [isLoading,  setIsLoading]  = useState(true);
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await categoriesAPI.getAll();
        // Response: { success, message, data: [ { name, slug, productCount } ] }
        const data = response.data?.data;
        if (Array.isArray(data) && data.length > 0) {
          // Map backend data to display-ready objects
          const mapped = data
            .filter((cat) => CATEGORY_META[cat.name]) // only show categories we have images for
            .map((cat) => ({
              id:        cat.slug || cat.name,
              name:      cat.name,
              itemCount: `${cat.productCount} Items`,
              ...CATEGORY_META[cat.name],
            }));

          setCategories(mapped.length > 0 ? mapped : FALLBACK_CATEGORIES);
        } else {
          setUseFallback(true);
          setCategories(FALLBACK_CATEGORIES);
        }
      } catch {
        // API failed — use fallback silently so the homepage still looks great
        setUseFallback(true);
        setCategories(FALLBACK_CATEGORIES);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCategories();
  }, []);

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
          {isLoading
            ? // Loading skeleton
              [1, 2].map((i) => (
                <div key={i} className="category-card" style={{
                  background: '#f3f4f6',
                  minHeight: '300px',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }} />
              ))
            : categories.map((category) => (
                <div key={category.id} className="category-card">
                  <div className="category-image-container">
                    <img
                      src={category.image}
                      alt={category.title}
                      className="category-img"
                      loading="lazy"
                    />
                    <div className="category-overlay" />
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
