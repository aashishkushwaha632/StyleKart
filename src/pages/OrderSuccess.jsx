import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import './Checkout.css';

/**
 * OrderSuccess Page (src/pages/OrderSuccess.jsx)
 * ----------------------------------------------
 * PHASE 2.3: Displays actual order confirmation returned by POST /api/orders/checkout.
 * Never displays fake order numbers or success state without a real backend order.
 */
function OrderSuccess() {
  const location = useLocation();
  const order = location.state?.order;

  // Guard: do not show order success if no real backend order was passed
  if (!order || !order.orderNumber) {
    return <Navigate to="/products" replace />;
  }

  const formattedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString()
    : 'Just now';

  const addr = order.shippingAddress || {};

  return (
    <div className="checkout-page">
      <div className="container">
        <div className="order-success-card">
          <div className="order-success-header">
            <span className="order-success-icon">🎉</span>
            <h1 className="order-success-title">Order Placed Successfully!</h1>
            <p style={{ color: 'var(--text-muted)' }}>
              Thank you for shopping with <strong>StyleKart</strong>.
            </p>
            <div className="order-number-badge">
              Order #{order.orderNumber}
            </div>
          </div>

          {/* Order Metadata */}
          <div className="order-meta-grid">
            <div className="order-meta-item">
              <span>Order Date</span>
              <strong>{formattedDate}</strong>
            </div>
            <div className="order-meta-item">
              <span>Order Status</span>
              <strong style={{ textTransform: 'capitalize' }}>{order.status}</strong>
            </div>
            <div className="order-meta-item">
              <span>Payment Method</span>
              <strong style={{ textTransform: 'uppercase' }}>{order.paymentMethod}</strong>
            </div>
            <div className="order-meta-item">
              <span>Payment Status</span>
              <strong style={{ textTransform: 'capitalize' }}>{order.paymentStatus}</strong>
            </div>
          </div>

          {/* Delivery Address */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h2 className="checkout-section-title" style={{ marginBottom: '0.6rem' }}>
              Delivery Address
            </h2>
            <p style={{ color: 'var(--text-main)', fontSize: '0.94rem', lineHeight: 1.6 }}>
              <strong>{addr.fullName}</strong> • {addr.phone}
              <br />
              {addr.addressLine1}
              {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
              <br />
              {addr.city}, {addr.state} – {addr.pincode}
              {addr.country ? `, ${addr.country}` : ''}
            </p>
          </div>

          {/* Order Items */}
          <div>
            <h2 className="checkout-section-title" style={{ marginBottom: '0.8rem' }}>
              Order Summary
            </h2>
            <div className="checkout-items-list" style={{ maxHeight: 'none' }}>
              {(order.items || []).map((item, idx) => (
                <div key={item._id || item.productId || idx} className="checkout-summary-item">
                  <img src={item.image} alt={item.name} className="checkout-item-img" />
                  <div className="checkout-item-info">
                    <span className="checkout-item-name">{item.name}</span>
                    <span className="checkout-item-meta">
                      Qty: {item.quantity} × ₹{Number(item.price).toFixed(2)}
                    </span>
                  </div>
                  <span className="checkout-item-subtotal">
                    ₹{Number(item.subtotal).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="summary-divider" />

            <div className="summary-row">
              <span className="summary-label">Subtotal</span>
              <span className="summary-value">₹{Number(order.subtotal).toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Delivery Charges</span>
              <span className="summary-value">
                {Number(order.shippingCharge) === 0
                  ? 'FREE'
                  : `₹${Number(order.shippingCharge).toFixed(2)}`}
              </span>
            </div>
            <div className="summary-row total-row" style={{ marginTop: '0.5rem' }}>
              <span className="total-label">Total Amount</span>
              <span className="total-value">₹{Number(order.total).toFixed(2)}</span>
            </div>
          </div>

          {/* Actions */}
          <div className="order-success-actions">
            <Link to="/products" className="btn btn-primary">
              Continue Shopping →
            </Link>
            <Link
              to="/orders"
              className="view-details-btn"
              style={{ padding: '0.85rem 1.25rem', borderRadius: '8px' }}
            >
              View My Orders
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderSuccess;
