import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { orderAPI } from '../services/api';
import './Orders.css';

// Matches backend CANCELLABLE_STATUSES in backend/utils/constants.js
const CANCELLABLE_STATUSES = ['pending', 'confirmed'];

/**
 * OrderDetails Page (src/pages/OrderDetails.jsx)
 * ----------------------------------------------
 * PHASE 2.4: Connected to GET /api/orders/:id and PUT /api/orders/cancel/:id
 *
 * - Fetches single order from backend
 * - Handles 400 (invalid ID), 403 (cross-user forbidden), 404 (not found), network errors
 * - Displays orderNumber, date, status, paymentMethod, paymentStatus, items, pricing, shippingAddress
 * - Allows cancelling eligible orders ('pending' or 'confirmed') with confirmation dialog
 */
function OrderDetails() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchOrder = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    try {
      const response = await orderAPI.getOrderById(id);
      const data = response.data?.data;
      if (!data) {
        setApiError('Order details could not be loaded.');
      } else {
        setOrder(data);
      }
    } catch (err) {
      const status = err.response?.status;
      if (status === 403) {
        setApiError('Access denied. This order does not belong to your account.');
      } else if (status === 404) {
        setApiError('Order not found.');
      } else if (status === 400) {
        setApiError(err.response?.data?.message || 'Invalid order ID format.');
      } else if (err.message === 'Network Error') {
        setApiError('Cannot reach the server. Please check your connection.');
      } else {
        setApiError(err.response?.data?.message || 'Failed to load order details.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleConfirmCancel = async () => {
    if (isCancelling || !order) return;
    setIsCancelling(true);
    setActionError('');
    setActionMessage('');

    try {
      const response = await orderAPI.cancelOrder(order.orderId);
      const updatedOrder = response.data?.data;
      if (updatedOrder) {
        setOrder(updatedOrder);
      } else {
        await fetchOrder();
      }
      setActionMessage(
        response.data?.message || `Order #${order.orderNumber} has been cancelled.`
      );
      setShowCancelModal(false);
    } catch (err) {
      setActionError(
        err.response?.data?.message || 'Could not cancel this order. Please try again.'
      );
      setShowCancelModal(false);
    } finally {
      setIsCancelling(false);
    }
  };

  if (isLoading) {
    return (
      <div className="orders-page">
        <div className="container">
          <div
            style={{
              background: '#f3f4f6',
              borderRadius: 'var(--radius)',
              height: '420px',
              animation: 'pulse 1.5s ease-in-out infinite',
            }}
          />
        </div>
      </div>
    );
  }

  if (apiError || !order) {
    return (
      <div className="orders-page orders-empty-page">
        <div className="container">
          <div className="orders-empty-card">
            <span className="orders-empty-icon">⚠️</span>
            <h1>Unable to View Order</h1>
            <p>{apiError || 'Order not found.'}</p>
            <Link to="/orders" className="btn btn-primary">
              ← Back to My Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const canCancel = CANCELLABLE_STATUSES.includes(order.status);
  const formattedDate = order.createdAt
    ? new Date(order.createdAt).toLocaleString()
    : '';
  const addr = order.shippingAddress || {};

  return (
    <div className="orders-page">
      <div className="container">
        <nav className="orders-breadcrumb" aria-label="Breadcrumb">
          <Link to="/" className="breadcrumb-link">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link to="/orders" className="breadcrumb-link">My Orders</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">#{order.orderNumber}</span>
        </nav>

        {actionMessage && (
          <div className="order-alert success" role="status">
            ✅ {actionMessage}
          </div>
        )}

        {actionError && (
          <div className="order-alert error" role="alert">
            ⚠️ {actionError}
          </div>
        )}

        <div className="order-details-card">
          <div className="order-details-header">
            <div>
              <span className="section-tag">Order Details</span>
              <h1 className="orders-page-title">Order #{order.orderNumber}</h1>
              <p className="order-date">Placed on {formattedDate}</p>
            </div>

            <div className="order-badges" style={{ alignItems: 'center' }}>
              <span className={`status-pill status-${order.status}`}>
                {order.status}
              </span>
              <span className={`status-pill status-${order.paymentStatus}`}>
                Payment: {order.paymentStatus}
              </span>
              {canCancel && (
                <button
                  type="button"
                  className="cancel-order-btn"
                  disabled={isCancelling}
                  onClick={() => setShowCancelModal(true)}
                >
                  Cancel Order
                </button>
              )}
            </div>
          </div>

          <div className="order-details-grid">
            {/* Left: Items */}
            <div className="order-section-box">
              <h2 className="order-section-heading">
                Items ({(order.items || []).length})
              </h2>
              <div className="order-card-items" style={{ padding: 0 }}>
                {(order.items || []).map((item, idx) => (
                  <div key={item._id || item.productId || idx} className="order-item-row">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="order-item-thumb"
                    />
                    <div className="order-item-info">
                      <Link
                        to={`/products/${item.productId}`}
                        className="order-item-title"
                      >
                        {item.name}
                      </Link>
                      <span className="order-item-qty">
                        Qty: {item.quantity} × ₹{Number(item.price).toFixed(2)}
                        {item.selectedSize ? ` • Size: ${item.selectedSize}` : ''}
                        {item.selectedColor ? ` • Color: ${item.selectedColor}` : ''}
                      </span>
                    </div>
                    <span className="order-item-price">
                      ₹{Number(item.subtotal).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Payment, Totals & Delivery Address */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="order-section-box">
                <h2 className="order-section-heading">Payment & Price Summary</h2>
                <div className="summary-row">
                  <span className="summary-label">Payment Method</span>
                  <span className="summary-value" style={{ textTransform: 'uppercase' }}>
                    {order.paymentMethod}
                  </span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Payment Status</span>
                  <span className="summary-value" style={{ textTransform: 'capitalize' }}>
                    {order.paymentStatus}
                  </span>
                </div>
                <div className="summary-divider" />
                <div className="summary-row">
                  <span className="summary-label">Subtotal</span>
                  <span className="summary-value">₹{Number(order.subtotal).toFixed(2)}</span>
                </div>
                <div className="summary-row">
                  <span className="summary-label">Shipping Charges</span>
                  <span className="summary-value">
                    {Number(order.shippingCharge) === 0
                      ? 'FREE'
                      : `₹${Number(order.shippingCharge).toFixed(2)}`}
                  </span>
                </div>
                <div className="summary-divider" />
                <div className="summary-row total-row">
                  <span className="total-label">Final Total</span>
                  <span className="total-value">₹{Number(order.total).toFixed(2)}</span>
                </div>
              </div>

              <div className="order-section-box">
                <h2 className="order-section-heading">Delivery Address</h2>
                <p style={{ fontSize: '0.92rem', color: 'var(--text-main)', lineHeight: 1.65 }}>
                  <strong>{addr.fullName}</strong> • {addr.phone}
                  <br />
                  {addr.addressLine1}
                  {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                  <br />
                  {addr.city}, {addr.state} – {addr.pincode}
                  {addr.country ? `, ${addr.country}` : ''}
                </p>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '1.75rem' }}>
            <Link to="/orders" className="continue-shopping-link">
              ← Back to My Orders
            </Link>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showCancelModal && (
        <div className="cancel-modal-overlay" onClick={() => !isCancelling && setShowCancelModal(false)}>
          <div className="cancel-modal-card" onClick={(e) => e.stopPropagation()}>
            <h3>Cancel Order #{order.orderNumber}?</h3>
            <p>
              Are you sure you want to cancel this order? Product stock will be restored automatically and this action cannot be undone.
            </p>
            <div className="cancel-modal-actions">
              <button
                type="button"
                className="cancel-keep-btn"
                disabled={isCancelling}
                onClick={() => setShowCancelModal(false)}
              >
                Keep Order
              </button>
              <button
                type="button"
                className="cancel-confirm-btn"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
              >
                {isCancelling ? 'Cancelling…' : 'Yes, Cancel Order'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OrderDetails;
