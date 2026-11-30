import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { wishlistAPI } from '../services/api';
import { useAuth } from './AuthContext';

/**
 * WishlistContext (src/context/WishlistContext.jsx)
 * -------------------------------------------------
 * PHASE 2.2: Backend Wishlist Integration
 *  - Authenticated users: wishlist is fetched from and persisted in MongoDB
 *    via GET /api/wishlist, POST /api/wishlist/add, DELETE /api/wishlist/remove/:productId.
 *  - On login / page reload: fetches user's saved MongoDB wishlist.
 *  - On logout: clears in-memory wishlist state without deleting MongoDB data.
 *  - Prevents duplicate API requests from repeated clicks using an in-flight Set.
 */

const WishlistContext = createContext(null);

const normalizeWishlistProducts = (products = []) =>
  products.map((item) => ({
    id: item.productId,
    productId: item.productId,
    name: item.name,
    price: item.price,
    originalPrice: item.originalPrice || item.price,
    image: item.image,
    category: item.category || '',
    rating: item.rating || 0,
    tag: item.tag || '',
    addedAt: item.addedAt,
  }));

export function WishlistProvider({ children }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const [wishlistItems, setWishlistItems] = useState([]);
  const [isWishlistLoading, setIsWishlistLoading] = useState(false);
  const [wishlistError, setWishlistError] = useState('');
  const [wishlistToast, setWishlistToast] = useState(null);

  // Track product IDs currently in-flight to prevent duplicate requests on rapid clicks
  const pendingIdsRef = useRef(new Set());

  const showToast = useCallback((message) => {
    setWishlistToast(message);
    setTimeout(() => {
      setWishlistToast((current) => (current === message ? null : current));
    }, 3000);
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlistItems([]);
      setWishlistError('');
      return;
    }

    setIsWishlistLoading(true);
    setWishlistError('');
    try {
      const response = await wishlistAPI.getWishlist();
      const products = response.data?.data?.products || [];
      setWishlistItems(normalizeWishlistProducts(products));
    } catch (err) {
      setWishlistError(
        err.response?.data?.message || 'Failed to load your wishlist.'
      );
    } finally {
      setIsWishlistLoading(false);
    }
  }, [isAuthenticated]);

  // Sync wishlist with auth state (login, page refresh, logout)
  useEffect(() => {
    if (authLoading) return;

    if (isAuthenticated) {
      refreshWishlist();
    } else {
      // Clear in-memory wishlist on logout; never delete saved MongoDB wishlist
      setWishlistItems([]);
      setWishlistError('');
    }
  }, [isAuthenticated, authLoading, refreshWishlist]);

  const isInWishlist = useCallback(
    (productId) => {
      const numId = parseInt(productId, 10);
      return wishlistItems.some((item) => item.productId === numId);
    },
    [wishlistItems]
  );

  const addToWishlist = useCallback(
    async (productId) => {
      const numId = parseInt(productId, 10);
      if (isNaN(numId) || numId <= 0 || pendingIdsRef.current.has(numId)) {
        return false;
      }

      pendingIdsRef.current.add(numId);
      setWishlistError('');
      try {
        const response = await wishlistAPI.addItem(numId);
        const products = response.data?.data?.products || [];
        setWishlistItems(normalizeWishlistProducts(products));
        showToast(response.data?.message || 'Added to your wishlist!');
        return true;
      } catch (err) {
        const msg = err.response?.data?.message || 'Could not add item to wishlist.';
        setWishlistError(msg);
        showToast(msg);
        return false;
      } finally {
        pendingIdsRef.current.delete(numId);
      }
    },
    [showToast]
  );

  const removeFromWishlist = useCallback(
    async (productId) => {
      const numId = parseInt(productId, 10);
      if (isNaN(numId) || numId <= 0 || pendingIdsRef.current.has(numId)) {
        return false;
      }

      pendingIdsRef.current.add(numId);
      setWishlistError('');
      try {
        const response = await wishlistAPI.removeItem(numId);
        const products = response.data?.data?.products || [];
        setWishlistItems(normalizeWishlistProducts(products));
        showToast(response.data?.message || 'Removed from your wishlist.');
        return true;
      } catch (err) {
        const msg = err.response?.data?.message || 'Could not remove item from wishlist.';
        setWishlistError(msg);
        showToast(msg);
        return false;
      } finally {
        pendingIdsRef.current.delete(numId);
      }
    },
    [showToast]
  );

  const toggleWishlist = useCallback(
    async (productId) => {
      if (isInWishlist(productId)) {
        return removeFromWishlist(productId);
      }
      return addToWishlist(productId);
    },
    [isInWishlist, addToWishlist, removeFromWishlist]
  );

  const value = {
    wishlistItems,
    wishlistCount: wishlistItems.length,
    isWishlistLoading,
    wishlistError,
    wishlistToast,
    refreshWishlist,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist,
  };

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used inside <WishlistProvider>');
  }
  return ctx;
}
