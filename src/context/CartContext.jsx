import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartAPI } from '../services/api';
import { useAuth } from './AuthContext';

/**
 * CartContext (src/context/CartContext.jsx)
 * -----------------------------------------
 * PHASE 2.1: Backend Cart Integration
 *  - Authenticated users: cart is fetched from and synchronized with MongoDB
 *    via GET /api/cart, POST /api/cart/add, PUT /api/cart/update,
 *    DELETE /api/cart/remove/:productId, and DELETE /api/cart/clear.
 *  - Guest (unauthenticated) users: preserves localStorage (`stylekart_cart`)
 *    without mixing guest and authenticated user data.
 *  - On login: fetches the user's saved MongoDB cart.
 *  - On logout: clears user-specific cart state from memory without deleting
 *    the user's saved MongoDB cart, and restores guest cart if any.
 */

const CartContext = createContext();

// LocalStorage key identifier (guest cart only)
const STORAGE_KEY = 'stylekart_cart';

// Shipping constants
export const SHIPPING_THRESHOLD = 999; // Free shipping threshold in ₹
export const SHIPPING_CHARGE = 49;     // Standard shipping charge in ₹

// Helper to safely read guest cart from localStorage
const readGuestCart = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item) =>
            item &&
            typeof item.id !== 'undefined' &&
            typeof item.price === 'number' &&
            Number.isInteger(item.quantity) &&
            item.quantity >= 1
        );
      }
    }
  } catch (err) {
    console.error('Error reading cart from localStorage:', err);
  }
  return [];
};

// Normalize backend cart items to match Cart.jsx expected shape (`id` + `productId`)
const normalizeServerItems = (items = []) =>
  items.map((item) => ({
    id: item.productId,
    productId: item.productId,
    name: item.name,
    price: item.price,
    originalPrice: item.originalPrice || item.price,
    image: item.image,
    category: item.category || '',
    quantity: item.quantity,
    selectedSize: item.selectedSize || '',
    selectedColor: item.selectedColor || '',
    subtotal: item.subtotal,
  }));

export function CartProvider({ children }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const [cart, setCart] = useState(() => readGuestCart());
  const [isCartLoading, setIsCartLoading] = useState(false);
  const [cartError, setCartError] = useState('');
  const [notification, setNotification] = useState(null);

  // Helper to show a temporary notification toast
  const showToast = useCallback((message) => {
    setNotification(message);
    setTimeout(() => {
      setNotification((current) => (current === message ? null : current));
    }, 3000);
  }, []);

  // Fetch authenticated user's cart from MongoDB
  const fetchServerCart = useCallback(async () => {
    setIsCartLoading(true);
    setCartError('');
    try {
      const response = await cartAPI.getCart();
      const items = response.data?.data?.items || [];
      setCart(normalizeServerItems(items));
    } catch (err) {
      setCartError(
        err.response?.data?.message || 'Failed to load your cart from server.'
      );
    } finally {
      setIsCartLoading(false);
    }
  }, []);

  // Sync cart when authentication state changes (login / logout / page refresh)
  useEffect(() => {
    if (authLoading) return;

    if (isAuthenticated) {
      // User logged in (or session restored): load saved MongoDB cart
      fetchServerCart();
    } else {
      // User logged out (or guest): clear user cart from memory, restore guest cart
      setCartError('');
      setCart(readGuestCart());
    }
  }, [isAuthenticated, authLoading, fetchServerCart]);

  // Persist guest cart to localStorage ONLY when unauthenticated
  useEffect(() => {
    if (authLoading || isAuthenticated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (err) {
      console.error('Error saving cart to localStorage:', err);
    }
  }, [cart, isAuthenticated, authLoading]);

  /**
   * Add a product to the cart.
   */
  const addToCart = async (product) => {
    if (!product || typeof product.id === 'undefined') {
      return;
    }

    const addQty = product.quantity && product.quantity >= 1 ? product.quantity : 1;

    if (isAuthenticated) {
      setCartError('');
      try {
        const response = await cartAPI.addItem({
          productId: product.id,
          quantity: addQty,
          selectedSize: product.selectedSize || (product.sizes && product.sizes[0]) || '',
          selectedColor: product.selectedColor || (product.colors && product.colors[0]) || '',
        });
        const items = response.data?.data?.items || [];
        setCart(normalizeServerItems(items));
        showToast(response.data?.message || `"${product.name}" was added to your cart!`);
      } catch (err) {
        const msg = err.response?.data?.message || 'Could not add item to cart.';
        setCartError(msg);
        showToast(msg);
      }
      return;
    }

    // Guest cart (localStorage)
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.id === product.id);

      if (existingIndex > -1) {
        const updatedCart = [...prevCart];
        const existingItem = updatedCart[existingIndex];

        updatedCart[existingIndex] = {
          ...existingItem,
          quantity: Math.min(50, existingItem.quantity + addQty),
          selectedSize: product.selectedSize || existingItem.selectedSize,
          selectedColor: product.selectedColor || existingItem.selectedColor,
        };

        showToast(`Updated quantity for "${product.name}" in your cart!`);
        return updatedCart;
      }

      const newItem = {
        id: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice || product.price,
        image: product.image,
        category: product.category,
        quantity: Math.min(50, addQty),
        selectedSize: product.selectedSize || (product.sizes && product.sizes[0]) || 'M',
        selectedColor: product.selectedColor || (product.colors && product.colors[0]) || 'Default',
      };

      showToast(`"${product.name}" was added to your cart!`);
      return [...prevCart, newItem];
    });
  };

  /**
   * Update quantity of an item in the cart (min 1, max 50).
   */
  const updateQuantity = async (productId, newQuantity) => {
    const validQty = Math.max(1, parseInt(newQuantity, 10) || 1);

    if (isAuthenticated) {
      setCartError('');
      try {
        const response = await cartAPI.updateItem(productId, validQty);
        const items = response.data?.data?.items || [];
        setCart(normalizeServerItems(items));
      } catch (err) {
        const msg = err.response?.data?.message || 'Could not update item quantity.';
        setCartError(msg);
        showToast(msg);
      }
      return;
    }

    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === productId ? { ...item, quantity: Math.min(50, validQty) } : item
      )
    );
  };

  /**
   * Remove an item from the cart by its product ID.
   */
  const removeFromCart = async (productId) => {
    if (isAuthenticated) {
      setCartError('');
      try {
        const response = await cartAPI.removeItem(productId);
        const items = response.data?.data?.items || [];
        setCart(normalizeServerItems(items));
        showToast(response.data?.message || 'Item removed from your cart.');
      } catch (err) {
        const msg = err.response?.data?.message || 'Could not remove item from cart.';
        setCartError(msg);
        showToast(msg);
      }
      return;
    }

    setCart((prevCart) => {
      const target = prevCart.find((item) => item.id === productId);
      if (target) {
        showToast(`"${target.name}" was removed from your cart.`);
      }
      return prevCart.filter((item) => item.id !== productId);
    });
  };

  /**
   * Clear all items from the cart.
   */
  const clearCart = async () => {
    if (isAuthenticated) {
      setCartError('');
      try {
        await cartAPI.clearCart();
        setCart([]);
        showToast('Cart cleared successfully.');
      } catch (err) {
        const msg = err.response?.data?.message || 'Could not clear cart.';
        setCartError(msg);
        showToast(msg);
      }
      return;
    }

    setCart([]);
  };

  // --- Real-time Calculations ---
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal === 0 ? 0 : subtotal >= SHIPPING_THRESHOLD ? 0 : SHIPPING_CHARGE;
  const grandTotal = subtotal + shipping;

  const value = {
    cart,
    isCartLoading,
    cartError,
    refreshCart: fetchServerCart,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalItems,
    subtotal,
    shipping,
    grandTotal,
    notification,
    setNotification,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// Custom hook for consuming the CartContext
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
