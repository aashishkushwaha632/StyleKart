import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart, SHIPPING_THRESHOLD } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { orderAPI } from '../services/api';
import './Checkout.css';

/**
 * Checkout Page (src/pages/Checkout.jsx)
 * --------------------------------------
 * PHASE 2.3: Connected to POST /api/orders/checkout
 *
 * - Collects shippingAddress (fullName, phone, addressLine1, addressLine2, city, state, pincode)
 * - Supports Cash on Delivery (paymentMethod: 'cod')
 * - Sends idempotencyKey to prevent duplicate orders on retries/double-clicks
 * - Backend validates stock, computes prices/shipping/total, creates order, and clears cart
 * - Refreshes CartContext from server after success and navigates to /order-success
 */
function Checkout() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    cart,
    isCartLoading,
    totalItems,
    subtotal,
    shipping,
    grandTotal,
    refreshCart,
  } = useCart();

  // Stable idempotency key for this checkout session
  const idempotencyKeyRef = useRef(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `sk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    notes: '',
  });

  const [paymentMethod] = useState('cod');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (apiError) setApiError('');
  };

  const validate = () => {
    const errs = {};
    if (!form.fullName.trim()) errs.fullName = 'Full name is required';
    if (!/^\d{10}$/.test(form.phone.trim())) {
      errs.phone = 'Enter a valid 10-digit mobile number';
    }
    if (!form.addressLine1.trim()) errs.addressLine1 = 'Delivery address is required';
    if (!form.city.trim()) errs.city = 'City is required';
    if (!form.state.trim()) errs.state = 'State is required';
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      errs.pincode = 'Enter a valid 6-digit pincode';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setApiError('');

    try {
      const payload = {
        shippingAddress: {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          addressLine1: form.addressLine1.trim(),
          addressLine2: form.addressLine2.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
          country: 'India',
        },
        paymentMethod,
        notes: form.notes.trim(),
        idempotencyKey: idempotencyKeyRef.current,
      };

      const response = await orderAPI.checkout(payload);
      const orderData = response.data?.data;

      if (!orderData || !orderData.orderNumber) {
        throw new Error('Unexpected checkout response from server.');
      }

      // Sync CartContext with backend (cart was cleared inside backend transaction)
      await refreshCart();

      navigate('/order-success', {
        replace: true,
        state: { order: orderData },
      });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.message === 'Network Error'
          ? 'Cannot connect to server. Please check your connection and try again.'
          : 'Failed to place order. Please review your details and try again.');
      setApiError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCartLoading) {
    return (
      <div className="checkout-page checkout-empty-page">
        <div className="container">
          <div className="checkout-empty-card">
            <span className="checkout-empty-icon">⏳</span>
            <h1>Loading Checkout...</h1>
            <p>Fetching your cart items from the server.</p>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="checkout-page checkout-empty-page">
        <div className="container">
          <div className="checkout-empty-card">
            <span className="checkout-empty-icon">🛒</span>
            <h1>Your Cart is Empty</h1>
            <p>Please add products to your cart before proceeding to checkout.</p>
            <Link to="/products" className="btn btn-primary">
              Browse Products →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <div className="container">
        {/* Breadcrumb */}
        <nav className="checkout-breadcrumb" aria-label="Breadcrumb">
          <Link to="/" className="breadcrumb-link">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link to="/cart" className="breadcrumb-link">Cart</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Checkout</span>
        </nav>

        <h1 className="checkout-page-title">Checkout</h1>

        {apiError && (
          <div className="checkout-error-banner" role="alert">
            <span>⚠️</span>
            <span>{apiError}</span>
          </div>
        )}

        <form className="checkout-layout" onSubmit={handleSubmit} noValidate>
          {/* Left Column: Delivery Info & Payment Method */}
          <div className="checkout-form-column">
            <div className="checkout-section-card">
              <h2 className="checkout-section-title">Delivery Information</h2>

              <div className="checkout-grid-2">
                <div className="checkout-field">
                  <label htmlFor="fullName">Full Name *</label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Customer full name"
                    value={form.fullName}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={errors.fullName ? 'input-error' : ''}
                  />
                  {errors.fullName && <span className="field-error">{errors.fullName}</span>}
                </div>

                <div className="checkout-field">
                  <label htmlFor="phone">Mobile Number *</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    maxLength="10"
                    placeholder="10-digit mobile number"
                    value={form.phone}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={errors.phone ? 'input-error' : ''}
                  />
                  {errors.phone && <span className="field-error">{errors.phone}</span>}
                </div>
              </div>

              {user?.email && (
                <div className="checkout-field">
                  <label htmlFor="email">Account Email</label>
                  <input
                    id="email"
                    type="email"
                    value={user.email}
                    disabled
                    readOnly
                  />
                </div>
              )}

              <div className="checkout-field">
                <label htmlFor="addressLine1">Delivery Address *</label>
                <input
                  id="addressLine1"
                  name="addressLine1"
                  type="text"
                  placeholder="House/Flat No., Building, Street"
                  value={form.addressLine1}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  className={errors.addressLine1 ? 'input-error' : ''}
                />
                {errors.addressLine1 && <span className="field-error">{errors.addressLine1}</span>}
              </div>

              <div className="checkout-field">
                <label htmlFor="addressLine2">Landmark / Area (Optional)</label>
                <input
                  id="addressLine2"
                  name="addressLine2"
                  type="text"
                  placeholder="Apartment, suite, landmark"
                  value={form.addressLine2}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
              </div>

              <div className="checkout-grid-3">
                <div className="checkout-field">
                  <label htmlFor="city">City *</label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    placeholder="City"
                    value={form.city}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={errors.city ? 'input-error' : ''}
                  />
                  {errors.city && <span className="field-error">{errors.city}</span>}
                </div>

                <div className="checkout-field">
                  <label htmlFor="state">State *</label>
                  <input
                    id="state"
                    name="state"
                    type="text"
                    placeholder="State"
                    value={form.state}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={errors.state ? 'input-error' : ''}
                  />
                  {errors.state && <span className="field-error">{errors.state}</span>}
                </div>

                <div className="checkout-field">
                  <label htmlFor="pincode">Pincode *</label>
                  <input
                    id="pincode"
                    name="pincode"
                    type="text"
                    maxLength="6"
                    placeholder="6-digit pincode"
                    value={form.pincode}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={errors.pincode ? 'input-error' : ''}
                  />
                  {errors.pincode && <span className="field-error">{errors.pincode}</span>}
                </div>
              </div>

              <div className="checkout-field">
                <label htmlFor="notes">Order Notes (Optional)</label>
                <input
                  id="notes"
                  name="notes"
                  type="text"
                  placeholder="Any delivery instructions"
                  value={form.notes}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="checkout-section-card">
              <h2 className="checkout-section-title">Payment Method</h2>
              <label className="payment-option-card selected">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  readOnly
                />
                <div className="payment-option-info">
                  <strong>Cash on Delivery (COD)</strong>
                  <span>Pay with cash when your order is delivered.</span>
                </div>
              </label>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <aside className="checkout-summary-column">
            <div className="checkout-summary-card">
              <h2 className="checkout-section-title">Order Summary ({totalItems})</h2>

              <div className="checkout-items-list">
                {cart.map((item) => (
                  <div key={item.id} className="checkout-summary-item">
                    <img src={item.image} alt={item.name} className="checkout-item-img" />
                    <div className="checkout-item-info">
                      <span className="checkout-item-name">{item.name}</span>
                      <span className="checkout-item-meta">
                        Qty: {item.quantity} × ₹{item.price.toFixed(2)}
                      </span>
                    </div>
                    <span className="checkout-item-subtotal">
                      ₹{(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="summary-divider" />

              <div className="summary-row">
                <span className="summary-label">Subtotal</span>
                <span className="summary-value">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="summary-row">
                <span className="summary-label">Delivery Charges</span>
                <span className="summary-value">
                  {shipping === 0 ? (
                    <span className="free-shipping-tag">FREE</span>
                  ) : (
                    `₹${shipping.toFixed(2)}`
                  )}
                </span>
              </div>
              {subtotal < SHIPPING_THRESHOLD && (
                <p className="checkout-shipping-note">
                  Free delivery on orders of ₹{SHIPPING_THRESHOLD} or more.
                </p>
              )}

              <div className="summary-divider" />

              <div className="summary-row total-row">
                <span className="total-label">Estimated Total</span>
                <span className="total-value">₹{grandTotal.toFixed(2)}</span>
              </div>

              <button
                type="submit"
                className="place-order-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Placing Order…' : 'Place Order (COD) →'}
              </button>

              <Link to="/cart" className="back-to-cart-link">
                ← Back to Cart
              </Link>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}

export default Checkout;
