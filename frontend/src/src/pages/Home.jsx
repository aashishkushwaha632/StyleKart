import React from 'react';
import Hero from '../components/Hero';
import Categories from '../components/Categories';
import FeaturedProducts from '../components/FeaturedProducts';

/**
 * Home Page Component (src/pages/Home.jsx)
 * ----------------------------------------
 * Purpose: Preserves the Stage 1 Homepage layout exactly as designed.
 * Renders the Hero banner, Men's & Women's category cards, and the
 * Featured Products section.
 *
 * Props:
 *  - products: Array of sample products.
 *  - onAddToCart: Function to handle adding items to cart.
 */
function Home({ products, onAddToCart }) {
  return (
    <>
      {/* 1. Hero Section */}
      <Hero />

      {/* 2. Men's and Women's Categories */}
      <Categories />

      {/* 3. Featured Products Section */}
      <FeaturedProducts
        products={products}
        onAddToCart={onAddToCart}
      />
    </>
  );
}

export default Home;
