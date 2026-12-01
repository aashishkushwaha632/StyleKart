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

/**
 * AdminCustomers Page (src/pages/admin/AdminCustomers.jsx)
 * --------------------------------------------------------
 * Phase 4.6: Complete Customer Management connected to:
 *  - GET /api/admin/customers
 *  - GET /api/admin/customers/:id
 *  - GET /api/admin/orders/:id (inspect individual customer order items)
 */
function AdminCustomers() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  // Customer profile modal state
  const [detailData, setDetailData] = useState(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  // Nested order inspection inside customer profile
  const [inspectedOrder, setInspectedOrder] = useState(null);
  const [isOrderLoading, setIsOrderLoading] = useState(false);

  const fetchCustomers = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    try {
      const params = { page, limit: 10 };
      if (search.trim()) params.search = search.trim();

      const res = await adminAPI.getCustomers(params);
      const data = res.data?.data;
      setCustomers(Array.isArray(data?.customers) ? data.customers : []);
      if (data?.pagination) setPagination(data.pagination);
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          (err.message === 'Network Error'
            ? 'Cannot connect to backend server.'
            : 'Failed to load customers.')
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(fetchCustomers, search ? 350 : 0);
    return () => clearTimeout(timer);
  }, [fetchCustomers, search]);

  const displayedCustomers = useMemo(() => {
    const list = [...customers];
    if (sortBy === 'oldest') {
      list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'orders-desc') {
      list.sort((a, b) => (b.orderCount || 0) - (a.orderCount || 0));
    } else if (sortBy === 'spending-desc') {
      list.sort((a, b) => (b.totalSpending || 0) - (a.totalSpending || 0));
    } else {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return list;
  }, [customers, sortBy]);

  const openCustomerDetails = async (customerId) => {
    setDetailData(null);
    setDetailError('');
    setInspectedOrder(null);
    setIsDetailLoading(true);

    try {
      const res = await adminAPI.getCustomerById(customerId);
      setDetailData(res.data?.data || null);
    } catch (err) {
      setDetailError(err.response?.data?.message || 'Failed to load customer details.');
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleInspectOrder = async (orderId) => {
    setIsOrderLoading(true);
    try {
      const res = await adminAPI.getOrderById(orderId);
      setInspectedOrder(res.data?.data || null);
    } catch {
      setInspectedOrder(null);
    } finally {
      setIsOrderLoading(false);
    }
  };

  const closeModal = () => {
    setDetailData(null);
    setDetailError('');
    setInspectedOrder(null);
  };

  return (
    <div>
      {/* Header & Search Toolbar */}
      <div className="admin-card" style={{ marginBottom: '1.25rem' }}>
        <div className="admin-card-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 className="admin-card-title">Registered Customers ({pagination.total})</h2>
            <span className="admin-card-subtitle">
              View customer accounts, order counts, and purchase history
            </span>
          </div>
          <button type="button" className="admin-range-btn" onClick={fetchCustomers}>
            ↻ Refresh
          </button>
        </div>

        <div className="admin-toolbar admin-toolbar-2">
          <input
            type="text"
            className="admin-input"
            placeholder="Search by customer name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search customers"
          />

          <select
            className="admin-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort customers"
          >
            <option value="newest">Registered: Newest First</option>
            <option value="oldest">Registered: Oldest First</option>
            <option value="orders-desc">Total Orders: High → Low</option>
            <option value="spending-desc">Total Spending: High → Low</option>
          </select>
        </div>
      </div>

      {/* Customers Table / States */}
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
          <h2>Could Not Load Customers</h2>
          <p>{apiError}</p>
          <button type="button" className="btn btn-primary" onClick={fetchCustomers}>
            Retry
          </button>
        </div>
      ) : displayedCustomers.length === 0 ? (
        <div className="admin-state-box">
          <span style={{ fontSize: '2.5rem' }}>👥</span>
          <h2>No Customers Found</h2>
          <p>No registered customers match your current search.</p>
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Email</th>
                  <th>Registered</th>
                  <th>Total Orders</th>
                  <th>Total Spending</th>
                  <th>Latest Order</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {displayedCustomers.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <strong style={{ color: 'var(--dark-color)' }}>{c.name}</strong>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>{c.email}</td>
                    <td>
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td>
                      <strong>{c.orderCount ?? 0}</strong>
                    </td>
                    <td>
                      <strong>{formatINR(c.totalSpending || 0)}</strong>
                    </td>
                    <td>
                      {c.latestOrder ? (
                        <span style={{ fontSize: '0.82rem' }}>
                          #{c.latestOrder.orderNumber}{' '}
                          <span className={`admin-pill ${c.latestOrder.status}`}>
                            {c.latestOrder.status}
                          </span>
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-view-btn"
                        onClick={() => openCustomerDetails(c._id)}
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                ))}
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

      {/* Customer Profile & Order History Modal */}
      {(isDetailLoading || detailData || detailError) && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div
            className="admin-modal-card"
            style={{ maxWidth: '700px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h3>
                {detailData?.customer
                  ? `Customer: ${detailData.customer.name}`
                  : isDetailLoading
                  ? 'Loading Customer Profile…'
                  : 'Customer Profile'}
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
                Fetching customer profile from MongoDB…
              </p>
            ) : detailError ? (
              <p style={{ color: '#b91c1c', padding: '1rem 0' }}>⚠️ {detailError}</p>
            ) : (
              detailData?.customer && (
                <div className="admin-modal-body">
                  <div className="admin-modal-meta">
                    <div>
                      <span>Name</span>
                      <strong>{detailData.customer.name}</strong>
                    </div>
                    <div>
                      <span>Email</span>
                      <strong style={{ textTransform: 'none' }}>
                        {detailData.customer.email}
                      </strong>
                    </div>
                    <div>
                      <span>Registered On</span>
                      <strong>
                        {detailData.customer.createdAt
                          ? new Date(detailData.customer.createdAt).toLocaleDateString('en-IN')
                          : '—'}
                      </strong>
                    </div>
                    <div>
                      <span>Lifetime Stats</span>
                      <strong>
                        {detailData.totalOrders || 0} orders ·{' '}
                        {formatINR(detailData.totalSpending || 0)}
                      </strong>
                    </div>
                  </div>

                  {/* Customer Order History */}
                  <h4 className="admin-modal-section">
                    Recent Orders ({detailData.recentOrders?.length || 0})
                  </h4>

                  {(detailData.recentOrders || []).length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                      This customer has not placed any orders yet.
                    </p>
                  ) : (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Order ID</th>
                            <th>Date</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Status</th>
                            <th>Items</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detailData.recentOrders.map((ord) => (
                            <tr key={ord._id}>
                              <td>
                                <strong>#{ord.orderNumber}</strong>
                              </td>
                              <td>
                                {ord.createdAt
                                  ? new Date(ord.createdAt).toLocaleDateString('en-IN')
                                  : '—'}
                              </td>
                              <td>
                                <strong>{formatINR(ord.total)}</strong>
                              </td>
                              <td>
                                <span className={`admin-pill ${ord.paymentStatus}`}>
                                  {ord.paymentStatus}
                                </span>
                              </td>
                              <td>
                                <span className={`admin-pill ${ord.status}`}>{ord.status}</span>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="admin-view-btn"
                                  onClick={() => handleInspectOrder(ord._id)}
                                >
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Selected Order Products Preview */}
                  {isOrderLoading && (
                    <p style={{ color: 'var(--text-muted)', marginTop: '1rem', fontSize: '0.86rem' }}>
                      Loading ordered products…
                    </p>
                  )}

                  {inspectedOrder && !isOrderLoading && (
                    <div
                      style={{
                        marginTop: '1.15rem',
                        padding: '1rem',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        background: 'var(--light-bg)',
                      }}
                    >
                      <h4 className="admin-modal-section" style={{ marginTop: 0 }}>
                        Products in Order #{inspectedOrder.orderNumber}
                      </h4>
                      <div className="admin-modal-items">
                        {(inspectedOrder.items || []).map((item, idx) => (
                          <div key={item._id || item.productId || idx} className="admin-modal-item">
                            <img src={item.image} alt={item.name} />
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 600 }}>{item.name}</div>
                              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                Qty: {item.quantity} × {formatINR(item.price)}
                              </div>
                            </div>
                            <strong>{formatINR(item.subtotal)}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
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

export default AdminCustomers;
