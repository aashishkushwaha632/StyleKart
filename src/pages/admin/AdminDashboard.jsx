import React, { useState, useEffect, useCallback } from 'react';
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
 * AdminDashboard Page (src/pages/admin/AdminDashboard.jsx)
 * --------------------------------------------------------
 * Phase 4.2: Complete Admin Dashboard connected to Phase 3 APIs:
 *  - GET /api/admin/dashboard/stats
 *  - GET /api/admin/dashboard/recent-orders?limit=5
 *  - GET /api/admin/dashboard/sales?days=7|30
 *  - GET /api/admin/orders/:id (View Details modal)
 */
function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [salesData, setSalesData] = useState([]);
  const [salesDays, setSalesDays] = useState(7);

  const [isLoading, setIsLoading] = useState(true);
  const [isSalesLoading, setIsSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState('');
  const [apiError, setApiError] = useState('');

  // Order details modal state
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isOrderLoading, setIsOrderLoading] = useState(false);
  const [orderModalError, setOrderModalError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    setSalesError('');
    try {
      const [statsRes, ordersRes, salesRes] = await Promise.all([
        adminAPI.getDashboardStats(),
        adminAPI.getRecentOrders(5),
        adminAPI.getSalesTrend(salesDays),
      ]);

      setStats(statsRes.data?.data || null);
      setRecentOrders(ordersRes.data?.data?.orders || []);
      setSalesData(salesRes.data?.data?.sales || []);
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          (err.message === 'Network Error'
            ? 'Cannot connect to backend server.'
            : 'Failed to load dashboard analytics.')
      );
    } finally {
      setIsLoading(false);
    }
  }, [salesDays]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleRangeChange = async (days) => {
    if (days === salesDays) return;
    setSalesDays(days);
    setIsSalesLoading(true);
    setSalesError('');
    try {
      const res = await adminAPI.getSalesTrend(days);
      setSalesData(res.data?.data?.sales || []);
    } catch (err) {
      setSalesError(err.response?.data?.message || 'Failed to load sales trend.');
    } finally {
      setIsSalesLoading(false);
    }
  };

  const handleViewOrder = async (orderId) => {
    setSelectedOrder(null);
    setOrderModalError('');
    setIsOrderLoading(true);
    try {
      const res = await adminAPI.getOrderById(orderId);
      setSelectedOrder(res.data?.data || null);
    } catch (err) {
      setOrderModalError(err.response?.data?.message || 'Failed to load order details.');
    } finally {
      setIsOrderLoading(false);
    }
  };

  const closeOrderModal = () => {
    setSelectedOrder(null);
    setOrderModalError('');
  };

  if (isLoading) {
    return (
      <div>
        <div className="admin-kpi-grid">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="admin-kpi-card"
              style={{ height: '124px', background: '#f3f4f6', animation: 'pulse 1.5s infinite' }}
            />
          ))}
        </div>
        <div
          className="admin-card"
          style={{ height: '280px', background: '#f3f4f6', animation: 'pulse 1.5s infinite' }}
        />
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="admin-state-box">
        <span style={{ fontSize: '2.5rem' }}>⚠️</span>
        <h2>Could Not Load Dashboard</h2>
        <p>{apiError}</p>
        <button type="button" className="btn btn-primary" onClick={fetchDashboard}>
          Retry
        </button>
      </div>
    );
  }

  const totalProducts = (stats?.activeProducts || 0) + (stats?.inactiveProducts || 0);
  const maxRevenue = Math.max(1, ...salesData.map((d) => d.revenue || 0));
  const periodRevenue = salesData.reduce((sum, d) => sum + (d.revenue || 0), 0);
  const periodOrders = salesData.reduce((sum, d) => sum + (d.orderCount || 0), 0);

  return (
    <div>
      {/* KPI Summary Cards */}
      <section className="admin-kpi-grid" aria-label="Key Metrics">
        <div className="admin-kpi-card">
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Total Revenue</span>
            <span className="admin-kpi-icon">💰</span>
          </div>
          <div className="admin-kpi-value">{formatINR(stats?.totalRevenue || 0)}</div>
          <span className="admin-kpi-sub">Paid, non-cancelled orders</span>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Total Orders</span>
            <span className="admin-kpi-icon">📦</span>
          </div>
          <div className="admin-kpi-value">{stats?.totalOrders || 0}</div>
          <span className="admin-kpi-sub">
            {stats?.ordersByStatus?.pending || 0} pending · {stats?.ordersByStatus?.delivered || 0} delivered
          </span>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Total Products</span>
            <span className="admin-kpi-icon">👕</span>
          </div>
          <div className="admin-kpi-value">{totalProducts}</div>
          <span className="admin-kpi-sub">
            {stats?.activeProducts || 0} active · {stats?.inactiveProducts || 0} inactive
          </span>
        </div>

        <div className="admin-kpi-card">
          <div className="admin-kpi-top">
            <span className="admin-kpi-label">Total Customers</span>
            <span className="admin-kpi-icon">👥</span>
          </div>
          <div className="admin-kpi-value">{stats?.totalCustomers || 0}</div>
          <span className="admin-kpi-sub">{stats?.totalCategories || 0} categories</span>
        </div>
      </section>

      {/* Sales Trend + Low Stock */}
      <section className="admin-panels-grid">
        {/* Sales Trend Chart */}
        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h2 className="admin-card-title">Sales Trend</h2>
              <span className="admin-card-subtitle">
                {formatINR(periodRevenue)} across {periodOrders} paid order{periodOrders !== 1 ? 's' : ''} (last {salesDays} days)
              </span>
            </div>
            <div className="admin-range-tabs">
              <button
                type="button"
                className={`admin-range-btn ${salesDays === 7 ? 'active' : ''}`}
                onClick={() => handleRangeChange(7)}
              >
                7 Days
              </button>
              <button
                type="button"
                className={`admin-range-btn ${salesDays === 30 ? 'active' : ''}`}
                onClick={() => handleRangeChange(30)}
              >
                30 Days
              </button>
            </div>
          </div>

          {isSalesLoading ? (
            <div style={{ height: '210px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              Loading chart...
            </div>
          ) : salesError ? (
            <div style={{ height: '210px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b91c1c' }}>
              ⚠️ {salesError}
            </div>
          ) : salesData.length === 0 ? (
            <div style={{ height: '210px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No sales data available for this period.
            </div>
          ) : (
            <div className="sales-chart-container">
              <div className="sales-y-axis">
                <span>{formatINR(maxRevenue)}</span>
                <span>{formatINR(maxRevenue / 2)}</span>
                <span>₹0</span>
              </div>
              <div className="sales-chart-wrapper" role="img" aria-label="Sales trend chart">
                {salesData.map((point, idx) => {
                  const heightPct =
                    point.revenue > 0
                      ? Math.max(8, Math.round((point.revenue / maxRevenue) * 100))
                      : 3;
                  const showLabel =
                    salesDays === 7 || idx % 5 === 0 || idx === salesData.length - 1;
                  return (
                    <div
                      key={point.date}
                      className="sales-bar-col"
                      title={`${point.date}: ${formatINR(point.revenue)} (${point.orderCount} orders)`}
                    >
                      <div className="sales-bar-track">
                        <div
                          className="sales-bar-fill"
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <span className="sales-bar-label">
                        {showLabel ? point.date.slice(5) : ''}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h2 className="admin-card-title">Low Stock Alerts</h2>
              <span className="admin-card-subtitle">Products with 10 or fewer units</span>
            </div>
          </div>

          {(stats?.lowStockProducts || []).length === 0 ? (
            <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
              ✅ All products are well stocked.
            </div>
          ) : (
            <div className="low-stock-list">
              {stats.lowStockProducts.map((item) => (
                <div key={item.productId} className="low-stock-item">
                  <div>
                    <div className="low-stock-name">{item.name}</div>
                    <div className="low-stock-cat">
                      #{item.productId} · {item.category || 'Uncategorized'}
                    </div>
                  </div>
                  <span className="low-stock-count">{item.stock} left</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Orders Table */}
      <section className="admin-card">
        <div className="admin-card-header">
          <div>
            <h2 className="admin-card-title">Recent Orders</h2>
            <span className="admin-card-subtitle">Latest 5 customer orders</span>
          </div>
          <button
            type="button"
            className="admin-range-btn"
            onClick={fetchDashboard}
            title="Refresh dashboard"
          >
            ↻ Refresh
          </button>
        </div>

        {recentOrders.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No orders have been placed yet.
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer Name</th>
                  <th>Order Date</th>
                  <th>Total Amount</th>
                  <th>Payment Status</th>
                  <th>Order Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <strong>#{order.orderNumber}</strong>
                    </td>
                    <td>
                      <div>{order.user?.name || order.shippingAddress?.fullName || 'Customer'}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {order.user?.email || ''}
                      </div>
                    </td>
                    <td>{order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : '—'}</td>
                    <td>
                      <strong>{formatINR(order.total || 0)}</strong>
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
                        onClick={() => handleViewOrder(order._id)}
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Order Details Quick-View Modal */}
      {(isOrderLoading || selectedOrder || orderModalError) && (
        <div className="admin-modal-overlay" onClick={closeOrderModal}>
          <div className="admin-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>
                {selectedOrder
                  ? `Order #${selectedOrder.orderNumber}`
                  : isOrderLoading
                  ? 'Loading Order…'
                  : 'Order Details'}
              </h3>
              <button
                type="button"
                className="admin-modal-close"
                onClick={closeOrderModal}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {isOrderLoading ? (
              <p style={{ color: 'var(--text-muted)', padding: '1.5rem 0' }}>
                Fetching order details from server…
              </p>
            ) : orderModalError ? (
              <p style={{ color: '#b91c1c', padding: '1rem 0' }}>⚠️ {orderModalError}</p>
            ) : (
              selectedOrder && (
                <div className="admin-modal-body">
                  <div className="admin-modal-meta">
                    <div>
                      <span>Customer</span>
                      <strong>
                        {selectedOrder.user?.name || selectedOrder.shippingAddress?.fullName}
                      </strong>
                    </div>
                    <div>
                      <span>Status</span>
                      <strong>{selectedOrder.status}</strong>
                    </div>
                    <div>
                      <span>Payment</span>
                      <strong>
                        {selectedOrder.paymentMethod?.toUpperCase()} ({selectedOrder.paymentStatus})
                      </strong>
                    </div>
                    <div>
                      <span>Total</span>
                      <strong>{formatINR(selectedOrder.total)}</strong>
                    </div>
                  </div>

                  <h4 className="admin-modal-section">Items ({selectedOrder.items?.length || 0})</h4>
                  <div className="admin-modal-items">
                    {(selectedOrder.items || []).map((item, idx) => (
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

                  {selectedOrder.shippingAddress && (
                    <>
                      <h4 className="admin-modal-section">Delivery Address</h4>
                      <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', lineHeight: 1.5 }}>
                        {selectedOrder.shippingAddress.fullName} · {selectedOrder.shippingAddress.phone}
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

export default AdminDashboard;
