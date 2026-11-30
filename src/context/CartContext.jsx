import React, { createContext, useContext, useState, useEffect } from 'react';

/**
 * CartContext (src/context/CartContext.jsx)
 * -----------------------------------------
 * Purpose: Centralized state management for StyleKart Shopping Cart.
 * Features:
 *  - Persistent storage in localStorage (`stylekart_cart`).
 *  - Safe parsing with corrupt data recovery.
 *  - Duplicate prevention: increment quantity when adding the same product.
 *  - Quantity control with strict minimum limit of 1.
 *  - Real-time calculations: Total Items, Subtotal, Shipping (Free >= ₹999, else ₹49), Grand Total.
 *  - Integrated toast notifications for add/remove events.
 */

const CartContext = createContext();

// LocalStorage key identifier
const STORAGE_KEY = 'stylekart_cart';

// Shipping constants
export const SHIPPING_THRESHOLD = 999; // Free shipping threshold in ₹
export const SHIPPING_CHARGE = 49;     // Standard shipping charge in ₹

export function CartProvider({ children }) {
  // Load initial cart data safely from localStorage
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Validate structure: must have valid id, price number, and quantity >= 1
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
  });

  // Notification toast state
  const [notification, setNotification] = useState(null);

  // Synchronize cart state to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (err) {
      console.error('Error saving cart to localStorage:', err);
    }
  }, [cart]);

  // Helper to show a temporary notification toast
  const showToast = (message) => {
    setNotification(message);
    setTimeout(() => {
      setNotification((current) => (current === message ? null : current));
    }, 3000);
  };

  /**
   * Add a product to the cart.
   * If the product already exists in the cart, increments its quantity.
   */
  const addToCart = (product) => {
    if (!product || typeof product.id === 'undefined') {
      return;
    }

    setCart((prevCart) => {
      // Check if product already exists (by product ID)
      const existingIndex = prevCart.findIndex((item) => item.id === product.id);

      if (existingIndex > -1) {
        // Product exists: Increment quantity
        const updatedCart = [...prevCart];
        const existingItem = updatedCart[existingIndex];
        const addQty = product.quantity && product.quantity >= 1 ? product.quantity : 1;

        updatedCart[existingIndex] = {
          ...existingItem,
          quantity: existingItem.quantity + addQty,
          // Update selected size/color if newly chosen on details page
          selectedSize: product.selectedSize || existingItem.selectedSize,
          selectedColor: product.selectedColor || existingItem.selectedColor
        };

        showToast(`Updated quantity for "${product.name}" in your cart!`);
        return updatedCart;
      }

      // New product: Add with initial quantity
      const newItem = {
        id: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice || product.price,
        image: product.image,
        category: product.category,
        quantity: product.quantity && product.quantity >= 1 ? product.quantity : 1,
        selectedSize: product.selectedSize || (product.sizes && product.sizes[0]) || 'M',
        selectedColor: product.selectedColor || (product.colors && product.colors[0]) || 'Default'
      };

      showToast(`"${product.name}" was added to your cart!`);
      return [...prevCart, newItem];
    });
  };

  /**
   * Update quantity of an item in the cart.
   * Enforces minimum quantity of 1 (will not decrease below 1).
   */
  const updateQuantity = (productId, newQuantity) => {
    // Enforce minimum quantity of 1
    const validQty = Math.max(1, parseInt(newQuantity, 10) || 1);

    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === productId ? { ...item, quantity: validQty } : item
      )
    );
  };

  /**
   * Remove an item from the cart by its product ID.
   */
  const removeFromCart = (productId) => {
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
  const clearCart = () => {
    setCart([]);
  };

  // --- Real-time Calculations ---
  // Total number of items (sum of all quantities)
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Subtotal (sum of price * quantity for each item)
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Shipping rule: Free for orders of ₹999 or more, ₹49 if below ₹999 (0 if cart is empty)
  const shipping = subtotal === 0 ? 0 : subtotal >= SHIPPING_THRESHOLD ? 0 : SHIPPING_CHARGE;

  // Grand total
  const grandTotal = subtotal + shipping;

  const value = {
    cart,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalItems,
    subtotal,
    shipping,
    grandTotal,
    notification,
    setNotification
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
