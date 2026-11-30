import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { orderAPI } from '../services/api';
import './Orders.css';

/**
 * MyOrders Page (src/pages/MyOrders.jsx)
 * --------------------------------------
 * PHASE 2.4: Connected to GET /api/orders/my-orders
 *
 * - Displays authenticated user's order history (sorted newest first by backend)
 * - Shows orderNumber, date, product images/names/quantities, total, paymentMethod, paymentStatus, status
 * - Supports backend pagination
 * - Handles loading, empty, and error-with-retry states
 */
function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    try {
      const response = await orderAPI.getMyOrders({ page, limit: 10 });
      const data = response.data?.data;
      setOrders(Array.isArray(data?.orders) ? data.orders : []);
      if (data?.pagination) {
        setPagination(data.pagination);
      }
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          (err.message === 'Network Error'
            ? 'Cannot reach the server. Please check your connection.'
            : 'Failed to load your order history.')
      );
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  if (isLoading) {
    return (
      <div className="orders-page">
        <div className="container">
          <div className="orders-header">
            <div>
              <span className="section-tag">Account Orders</span>
              <h1 className="orders-page-title">My Orders</h1>
            </div>
          </div>
          <div className="orders-list">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  background: '#f3f4f6',
                  borderRadius: 'var(--radius)',
                  height: '180px',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="orders-page orders-empty-page">
        <div className="container">
          <div className="orders-empty-card">
            <span className="orders-empty-icon">⚠️</span>
            <h1>Could Not Load Orders</h1>
            <p>{apiError}</p>
            <button type="button" className="btn btn-primary" onClick={fetchOrders}>
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="orders-page orders-empty-page">
        <div className="container">
          <div className="orders-empty-card">
            <span className="orders-empty-icon">📦</span>
            <h1>No Orders Yet</h1>
            <p>You haven't placed any orders yet. Explore our latest collection to get started.</p>
            <Link to="/products" className="btn btn-primary">
              Start Shopping →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <div className="container">
        <nav className="orders-breadcrumb" aria-label="Breadcrumb">
          <Link to="/" className="breadcrumb-link">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">My Orders ({pagination.total})</span>
        </nav>

        <div className="orders-header">
          <div>
            <span className="section-tag">Account Orders</span>
            <h1 className="orders-page-title">My Orders ({pagination.total})</h1>
          </div>
          <Link to="/products" className="continue-shopping-link">
            ← Continue Shopping
          </Link>
        </div>

        <div className="orders-list">
          {orders.map((order) => {
            const formattedDate = order.createdAt
              ? new Date(order.createdAt).toLocaleString()
              : '';

            return (
              <div key={order.orderId} className="order-card">
                <div className="order-card-top">
                  <div className="order-id-block">
                    <span className="order-number">Order #{order.orderNumber}</span>
                    <span className="order-date">Placed on {formattedDate}</span>
                  </div>
                  <div className="order-badges">
                    <span className={`status-pill status-${order.status}`}>
                      {order.status}
                    </span>
                    <span className={`status-pill status-${order.paymentStatus}`}>
                      {order.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="order-card-items">
                  {(order.items || []).map((item, idx) => (
                    <div key={item._id || item.productId || idx} className="order-item-row">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="order-item-thumb"
                        loading="lazy"
                      />
                      <div className="order-item-info">
                        <span className="order-item-title">{item.name}</span>
                        <span className="order-item-qty">Qty: {item.quantity}</span>
                      </div>
                      <span className="order-item-price">
                        ₹{Number(item.subtotal).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="order-card-bottom">
                  <div className="order-payment-meta">
                    <span>
                      Payment: <strong style={{ textTransform: 'uppercase' }}>{order.paymentMethod}</strong>
                    </span>
                    <span>
                      Status: <strong style={{ textTransform: 'capitalize' }}>{order.paymentStatus}</strong>
                    </span>
                  </div>

                  <div className="order-total-actions">
                    <span className="order-total-amount">
                      Total: ₹{Number(order.total).toFixed(2)}
                    </span>
                    <Link
                      to={`/orders/${order.orderId}`}
                      className="order-details-btn"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="orders-pagination">
            <button
              type="button"
              className="page-btn"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← Previous
            </button>
            <span className="page-info">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              type="button"
              className="page-btn"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default MyOrders;
