import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { adminAPI } from '../../services/api';
import './Admin.css';

const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

// Matches backend ALLOWED_TRANSITIONS in backend/controllers/adminOrderController.js
const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
  confirmed: ['processing', 'shipped', 'delivered', 'cancelled'],
  processing: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

/**
 * AdminOrders Page (src/pages/admin/AdminOrders.jsx)
 * --------------------------------------------------
 * Phase 4.5: Complete Order Management connected to:
 *  - GET   /api/admin/orders
 *  - GET   /api/admin/orders/:id
 *  - PATCH /api/admin/orders/:id/status
 */
function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Order Details + Status Update Modal
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [confirmingStatus, setConfirmingStatus] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [modalFeedback, setModalFeedback] = useState({ type: '', text: '' });

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((curr) => (curr.text === text ? { type: '', text: '' } : curr));
    }, 3500);
  };

  const fetchOrders = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    try {
      const params = { page, limit: 10 };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();

      const res = await adminAPI.getOrders(params);
      const data = res.data?.data;
      setOrders(Array.isArray(data?.orders) ? data.orders : []);
      if (data?.pagination) setPagination(data.pagination);
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          (err.message === 'Network Error'
            ? 'Cannot connect to backend server.'
            : 'Failed to load orders.')
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(fetchOrders, search ? 350 : 0);
    return () => clearTimeout(timer);
  }, [fetchOrders, search]);

  const displayedOrders = useMemo(() => {
    let list = [...orders];

    if (paymentFilter !== 'all') {
      list = list.filter((o) => o.paymentStatus === paymentFilter);
    }

    if (sortOrder === 'oldest') {
      list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return list;
  }, [orders, paymentFilter, sortOrder]);

  const openOrderDetails = async (orderId) => {
    setSelectedOrder(null);
    setDetailError('');
    setModalFeedback({ type: '', text: '' });
    setConfirmingStatus(false);
    setIsDetailLoading(true);

    try {
      const res = await adminAPI.getOrderById(orderId);
      const orderData = res.data?.data;
      setSelectedOrder(orderData || null);
      const allowed = ALLOWED_TRANSITIONS[orderData?.status] || [];
      setNextStatus(allowed[0] || '');
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to load order details.');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const closeModal = () => {
    if (isUpdatingStatus) return;
    setSelectedOrder(null);
    setDetailError('');
    setConfirmingStatus(false);
    setModalFeedback({ type: '', text: '' });
  };

  const handleConfirmStatusUpdate = async () => {
    if (!selectedOrder || !nextStatus || isUpdatingStatus) return;
    setIsUpdatingStatus(true);
    setModalFeedback({ type: '', text: '' });

    try {
      const res = await adminAPI.updateOrderStatus(selectedOrder._id, nextStatus);
      const updated = res.data?.data;
      if (updated) {
        setSelectedOrder(updated);
        const allowed = ALLOWED_TRANSITIONS[updated.status] || [];
        setNextStatus(allowed[0] || '');
        setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
      } else {
        await fetchOrders();
      }
      setConfirmingStatus(false);
      setModalFeedback({
        type: 'success',
        text: res.data?.message || `Order status updated to "${nextStatus}".`,
      });
      showFeedback('success', `Order #${selectedOrder.orderNumber} updated to "${nextStatus}".`);
    } catch (err) {
      setConfirmingStatus(false);
      setModalFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not update order status.',
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const allowedTransitions = selectedOrder
    ? ALLOWED_TRANSITIONS[selectedOrder.status] || []
    : [];

  return (
    <div>
      {feedback.text && (
        <div
          className={`admin-feedback ${feedback.type}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          {feedback.type === 'success' ? '✅' : '⚠️'} {feedback.text}
        </div>
      )}

      {/* Header & Filter Toolbar */}
      <div className="admin-card" style={{ marginBottom: '1.25rem' }}>
        <div className="admin-card-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 className="admin-card-title">Customer Orders ({pagination.total})</h2>
            <span className="admin-card-subtitle">
              Track orders, inspect items, and manage fulfillment transitions
            </span>
          </div>
          <button type="button" className="admin-range-btn" onClick={fetchOrders}>
            ↻ Refresh
          </button>
        </div>

        <div className="admin-toolbar admin-toolbar-4">
          <input
            type="text"
            className="admin-input"
            placeholder="Search by Order ID (e.g. SK-...)..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search by Order ID"
          />

          <select
            className="admin-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by order status"
          >
            <option value="all">All Order Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            className="admin-select"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            aria-label="Filter by payment status"
          >
            <option value="all">All Payment Statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
            <option value="failed">Failed</option>
          </select>

          <select
            className="admin-select"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            aria-label="Sort orders"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>
      </div>

      {/* Orders Table / States */}
      {isLoading ? (
        <div className="admin-card">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                height: '54px',
                background: '#f3f4f6',
                borderRadius: '8px',
                marginBottom: '0.75rem',
                animation: 'pulse 1.5s infinite',
              }}
            />
          ))}
        </div>
      ) : apiError ? (
        <div className="admin-state-box">
          <span style={{ fontSize: '2.5rem' }}>⚠️</span>
          <h2>Could Not Load Orders</h2>
          <p>{apiError}</p>
          <button type="button" className="btn btn-primary" onClick={fetchOrders}>
            Retry
          </button>
        </div>
      ) : displayedOrders.length === 0 ? (
        <div className="admin-state-box">
          <span style={{ fontSize: '2.5rem' }}>📦</span>
          <h2>No Orders Found</h2>
          <p>No orders match your current search or filter criteria.</p>
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Order Date</th>
                  <th>Items</th>
                  <th>Total Amount</th>
                  <th>Payment</th>
                  <th>Order Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {displayedOrders.map((order) => {
                  const itemCount = (order.items || []).reduce(
                    (sum, item) => sum + (item.quantity || 1),
                    0
                  );
                  return (
                    <tr key={order._id}>
                      <td>
                        <strong>#{order.orderNumber}</strong>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--dark-color)' }}>
                          {order.user?.name || order.shippingAddress?.fullName || 'Customer'}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {order.user?.email || ''}
                        </div>
                      </td>
                      <td>
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleDateString('en-IN')
                          : '—'}
                      </td>
                      <td>
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </td>
                      <td>
                        <strong>{formatINR(order.total)}</strong>
                      </td>
                      <td>
                        <span className={`admin-pill ${order.paymentStatus}`}>
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <span className={`admin-pill ${order.status}`}>{order.status}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="admin-view-btn"
                          onClick={() => openOrderDetails(order._id)}
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="orders-pagination" style={{ marginTop: '1.25rem' }}>
              <button
                type="button"
                className="page-btn"
                disabled={page <= 1}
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
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Order Details & Status Update Modal */}
      {(isDetailLoading || selectedOrder || detailError) && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div
            className="admin-modal-card"
            style={{ maxWidth: '680px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h3>
                {selectedOrder
                  ? `Order #${selectedOrder.orderNumber}`
                  : isDetailLoading
                  ? 'Loading Order…'
                  : 'Order Details'}
              </h3>
              <button
                type="button"
                className="admin-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {isDetailLoading ? (
              <p style={{ color: 'var(--text-muted)', padding: '1.5rem 0' }}>
                Fetching order details from MongoDB…
              </p>
            ) : detailError ? (
              <p style={{ color: '#b91c1c', padding: '1rem 0' }}>⚠️ {detailError}</p>
            ) : (
              selectedOrder && (
                <div className="admin-modal-body">
                  {modalFeedback.text && (
                    <div className={`admin-feedback ${modalFeedback.type}`}>
                      {modalFeedback.type === 'success' ? '✅' : '⚠️'} {modalFeedback.text}
                    </div>
                  )}

                  <div className="admin-modal-meta">
                    <div>
                      <span>Customer</span>
                      <strong>
                        {selectedOrder.user?.name || selectedOrder.shippingAddress?.fullName}
                      </strong>
                      <span style={{ textTransform: 'none', fontWeight: 400 }}>
                        {selectedOrder.user?.email || ''}
                      </span>
                    </div>
                    <div>
                      <span>Order Date</span>
                      <strong>
                        {selectedOrder.createdAt
                          ? new Date(selectedOrder.createdAt).toLocaleString('en-IN')
                          : '—'}
                      </strong>
                    </div>
                    <div>
                      <span>Order Status</span>
                      <strong>
                        <span className={`admin-pill ${selectedOrder.status}`}>
                          {selectedOrder.status}
                        </span>
                      </strong>
                    </div>
                    <div>
                      <span>Payment</span>
                      <strong>
                        {selectedOrder.paymentMethod?.toUpperCase()} ({selectedOrder.paymentStatus})
                      </strong>
                    </div>
                  </div>

                  {/* Update Order Status */}
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      padding: '1rem',
                      marginBottom: '1.1rem',
                    }}
                  >
                    <h4 className="admin-modal-section" style={{ marginTop: 0 }}>
                      Update Order Status
                    </h4>

                    {allowedTransitions.length === 0 ? (
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                        Orders in <strong>{selectedOrder.status}</strong> status cannot transition
                        further.
                      </p>
                    ) : confirmingStatus ? (
                      <div>
                        <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', marginBottom: '0.75rem' }}>
                          Confirm updating order <strong>#{selectedOrder.orderNumber}</strong> from{' '}
                          <strong>{selectedOrder.status}</strong> to <strong>{nextStatus}</strong>?
                          {nextStatus === 'cancelled' &&
                            ' Product stock will be restored automatically.'}
                        </p>
                        <div style={{ display: 'flex', gap: '0.6rem' }}>
                          <button
                            type="button"
                            className="admin-range-btn"
                            onClick={() => setConfirmingStatus(false)}
                            disabled={isUpdatingStatus}
                          >
                            Back
                          </button>
                          <button
                            type="button"
                            className={
                              nextStatus === 'cancelled' ? 'admin-btn-danger' : 'admin-btn-primary'
                            }
                            onClick={handleConfirmStatusUpdate}
                            disabled={isUpdatingStatus}
                          >
                            {isUpdatingStatus ? 'Updating…' : `Confirm (${nextStatus})`}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <select
                          className="admin-select"
                          style={{ flex: 1, minWidth: '180px' }}
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value)}
                          aria-label="Next order status"
                        >
                          {allowedTransitions.map((st) => (
                            <option key={st} value={st}>
                              {st.charAt(0).toUpperCase() + st.slice(1)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="admin-btn-primary"
                          onClick={() => setConfirmingStatus(true)}
                        >
                          Update Status
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Items */}
                  <h4 className="admin-modal-section">
                    Ordered Products ({selectedOrder.items?.length || 0})
                  </h4>
                  <div className="admin-modal-items">
                    {(selectedOrder.items || []).map((item, idx) => (
                      <div key={item._id || item.productId || idx} className="admin-modal-item">
                        <img src={item.image} alt={item.name} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600 }}>{item.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            Qty: {item.quantity} × {formatINR(item.price)}
                            {item.selectedSize ? ` · Size: ${item.selectedSize}` : ''}
                            {item.selectedColor ? ` · Color: ${item.selectedColor}` : ''}
                          </div>
                        </div>
                        <strong>{formatINR(item.subtotal)}</strong>
                      </div>
                    ))}
                  </div>

                  {/* Totals */}
                  <div
                    style={{
                      borderTop: '1px solid var(--border-color)',
                      marginTop: '1rem',
                      paddingTop: '0.85rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.35rem',
                      fontSize: '0.88rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Subtotal</span>
                      <span>{formatINR(selectedOrder.subtotal)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Shipping Charges</span>
                      <span>
                        {Number(selectedOrder.shippingCharge) === 0
                          ? 'FREE'
                          : formatINR(selectedOrder.shippingCharge)}
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontWeight: 700,
                        fontSize: '1rem',
                        color: 'var(--dark-color)',
                        marginTop: '0.25rem',
                      }}
                    >
                      <span>Final Total</span>
                      <span>{formatINR(selectedOrder.total)}</span>
                    </div>
                  </div>

                  {/* Shipping Address */}
                  {selectedOrder.shippingAddress && (
                    <>
                      <h4 className="admin-modal-section">Shipping Address</h4>
                      <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.55 }}>
                        <strong>{selectedOrder.shippingAddress.fullName}</strong> ·{' '}
                        {selectedOrder.shippingAddress.phone}
                        <br />
                        {selectedOrder.shippingAddress.addressLine1}
                        {selectedOrder.shippingAddress.addressLine2
                          ? `, ${selectedOrder.shippingAddress.addressLine2}`
                          : ''}
                        <br />
                        {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} –{' '}
                        {selectedOrder.shippingAddress.pincode}
                      </p>
                    </>
                  )}
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminOrders;
