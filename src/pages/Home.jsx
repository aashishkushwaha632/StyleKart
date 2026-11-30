import React from 'react';
import Hero from '../components/Hero';
import Categories from '../components/Categories';
import FeaturedProducts from '../components/FeaturedProducts';

/**
 * Home Page (src/pages/Home.jsx)
 * --------------------------------
 * PHASE 1: No longer receives `products` as a static prop.
 * FeaturedProducts and Categories now fetch their own data
 * from the backend API directly.
 *
 * Props:
 *  - onAddToCart: Passed down to FeaturedProducts → ProductCard
 */
function Home({ onAddToCart }) {
  return (
    <>
      {/* 1. Hero Section */}
      <Hero />

      {/* 2. Categories — now fetches from GET /api/categories */}
      <Categories />

      {/* 3. Featured Products — now fetches from GET /api/products */}
      <FeaturedProducts onAddToCart={onAddToCart} />
    </>
  );
}

export default Home;
