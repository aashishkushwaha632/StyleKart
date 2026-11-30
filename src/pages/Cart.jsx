import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart, SHIPPING_THRESHOLD } from '../context/CartContext';
import './Cart.css';

/**
 * Cart Page (src/pages/Cart.jsx)
 * ------------------------------
 * Stage 4: Shopping Cart Implementation
 * Features:
 *  - Responsive item list displaying image, title, price, size, color.
 *  - Quantity controls (+ and -) with minimum limit of 1.
 *  - Individual item subtotals.
 *  - Remove product button per item.
 *  - Order summary card with Subtotal, Shipping (Free >= ₹999 or ₹49), and Grand Total.
 *  - Free shipping progress/status indicator.
 *  - Professional empty-cart screen with "Continue Shopping" button.
 *  - "Proceed to Checkout" button with clear modal notification.
 */
function Cart() {
  const {
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalItems,
    subtotal,
    shipping,
    grandTotal
  } = useCart();

  // State for checkout confirmation modal
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  // Remaining amount to unlock free delivery
  const amountForFreeShipping = Math.max(0, SHIPPING_THRESHOLD - subtotal);

  // If cart has no items, render empty-state UI
  if (cart.length === 0) {
    return (
      <div className="cart-page empty-cart-page">
        <div className="container">
          <div className="empty-cart-card">
            <span className="empty-cart-icon">🛒</span>
            <h1 className="empty-cart-title">Your Shopping Cart is Empty</h1>
            <p className="empty-cart-desc">
              Looks like you haven't added any fashion items to your cart yet.
              Explore our latest catalog to find the latest trends in men's and women's fashion.
            </p>
            <Link to="/products" className="btn btn-primary">
              Continue Shopping →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container">
        {/* Breadcrumb Navigation */}
        <nav className="cart-breadcrumb" aria-label="Breadcrumb">
          <Link to="/" className="breadcrumb-link">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link to="/products" className="breadcrumb-link">Products</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Shopping Cart ({totalItems})</span>
        </nav>

        {/* Page Title */}
        <div className="cart-header">
          <h1 className="cart-page-title">Shopping Cart</h1>
          <button
            type="button"
            className="clear-cart-link"
            onClick={clearCart}
            title="Empty entire cart"
          >
            Clear Entire Cart
          </button>
        </div>

        {/* Main Cart Layout: 2 Columns */}
        <div className="cart-layout">
          {/* Left Column: Cart Items List */}
          <div className="cart-items-column">
            {/* Free Shipping Progress Notification Banner */}
            <div className="shipping-progress-banner">
              {subtotal >= SHIPPING_THRESHOLD ? (
                <div className="shipping-banner-unlocked">
                  <span>🎉</span>
                  <strong>Congratulations! You have unlocked FREE Shipping on this order.</strong>
                </div>
              ) : (
                <div className="shipping-banner-locked">
                  <span>🚚</span>
                  <span>
                    Add <strong>₹{amountForFreeShipping.toFixed(2)}</strong> more to your cart to qualify for <strong>FREE Shipping</strong>!
                  </span>
                </div>
              )}
            </div>

            {/* List of Cart Items */}
            <div className="cart-items-list">
              {cart.map((item) => {
                const itemSubtotal = item.price * item.quantity;

                return (
                  <div key={item.id} className="cart-item-card">
                    {/* Item Image */}
                    <Link
                      to={`/products/${item.id}`}
                      className="cart-item-img-link"
                      title={item.name}
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="cart-item-img"
                      />
                    </Link>

                    {/* Item Info */}
                    <div className="cart-item-details">
                      <span className="cart-item-category">{item.category}</span>
                      <h3 className="cart-item-name">
                        <Link to={`/products/${item.id}`}>{item.name}</Link>
                      </h3>

                      {/* Selected Attributes (Size & Color) */}
                      <div className="cart-item-variants">
                        {item.selectedSize && (
                          <span className="variant-tag">Size: <strong>{item.selectedSize}</strong></span>
                        )}
                        {item.selectedColor && (
                          <span className="variant-tag">Color: <strong>{item.selectedColor}</strong></span>
                        )}
                      </div>

                      {/* Unit Price */}
                      <div className="cart-item-unit-price">
                        Unit Price: <strong>₹{item.price.toFixed(2)}</strong>
                      </div>
                    </div>

                    {/* Quantity Controls */}
                    <div className="cart-item-quantity-wrapper">
                      <span className="control-label">Qty</span>
                      <div className="quantity-controls">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label="Decrease quantity"
                          title={item.quantity <= 1 ? "Minimum quantity is 1" : "Decrease quantity"}
                        >
                          –
                        </button>
                        <span className="qty-value">{item.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                          title="Increase quantity"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Item Subtotal & Remove Button */}
                    <div className="cart-item-subtotal-column">
                      <span className="control-label">Subtotal</span>
                      <span className="cart-item-subtotal-price">
                        ₹{itemSubtotal.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        className="cart-remove-btn"
                        onClick={() => removeFromCart(item.id)}
                        title="Remove product from cart"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Actions */}
            <div className="cart-bottom-actions">
              <Link to="/products" className="continue-shopping-link">
                ← Continue Shopping
              </Link>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <aside className="cart-summary-column" aria-label="Order summary">
            <div className="summary-card">
              <h2 className="summary-title">Order Summary</h2>

              <div className="summary-row">
                <span className="summary-label">Total Items</span>
                <span className="summary-value">{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
              </div>

              <div className="summary-row">
                <span className="summary-label">Subtotal</span>
                <span className="summary-value">₹{subtotal.toFixed(2)}</span>
              </div>

              <div className="summary-row">
                <span className="summary-label">Estimated Shipping</span>
                <span className="summary-value">
                  {shipping === 0 ? (
                    <span className="free-shipping-tag">FREE</span>
                  ) : (
                    `₹${shipping.toFixed(2)}`
                  )}
                </span>
              </div>

              {shipping > 0 && (
                <div className="shipping-hint-text">
                  Orders over ₹{SHIPPING_THRESHOLD} qualify for free delivery.
                </div>
              )}

              <div className="summary-divider"></div>

              <div className="summary-row total-row">
                <span className="total-label">Grand Total</span>
                <span className="total-value">₹{grandTotal.toFixed(2)}</span>
              </div>

              {/* Proceed to Checkout CTA */}
              <button
                type="button"
                className="checkout-btn"
                onClick={() => setShowCheckoutModal(true)}
              >
                Proceed to Checkout →
              </button>

              {/* Trust Badges */}
              <div className="summary-trust-badges">
                <div className="trust-item">
                  <span>🔒</span>
                  <span>Safe and Secure SSL Checkout</span>
                </div>
                <div className="trust-item">
                  <span>⚡</span>
                  <span>Fast Delivery Across India</span>
                </div>
                <div className="trust-item">
                  <span>🔄</span>
                  <span>Easy 30-Day Return Guarantee</span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Modal: Checkout Placeholder Dialog */}
        {showCheckoutModal && (
          <div className="checkout-modal-overlay" onClick={() => setShowCheckoutModal(false)}>
            <div className="checkout-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <span className="modal-icon">🛍️</span>
                <h3 className="modal-title">Ready for Checkout!</h3>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setShowCheckoutModal(false)}
                >
                  ✕
                </button>
              </div>

              <div className="modal-body">
                <p>
                  Thank you for shopping with <strong>StyleKart</strong>!
                </p>
                <div className="modal-order-details">
                  <div className="detail-item">
                    <span>Total Products:</span>
                    <strong>{totalItems} items</strong>
                  </div>
                  <div className="detail-item">
                    <span>Order Subtotal:</span>
                    <strong>₹{subtotal.toFixed(2)}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Shipping:</span>
                    <strong>{shipping === 0 ? 'FREE' : `₹${shipping.toFixed(2)}`}</strong>
                  </div>
                  <div className="detail-item total">
                    <span>Grand Total:</span>
                    <strong>₹{grandTotal.toFixed(2)}</strong>
                  </div>
                </div>
                <p className="modal-note">
                  ℹ️ Payment gateway and order placement will be integrated in a future stage. Your cart is securely saved in your browser.
                </p>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowCheckoutModal(false)}
                >
                  Got It
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Cart;
