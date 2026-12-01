import React, { useState } from 'react';
import { NavLink, Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../pages/admin/Admin.css';

const PAGE_TITLES = {
  '/admin': 'Dashboard Overview',
  '/admin/products': 'Product Management',
  '/admin/categories': 'Category Management',
  '/admin/orders': 'Order Management',
  '/admin/customers': 'Customers',
};

/**
 * AdminLayout Component (src/components/AdminLayout.jsx)
 * ------------------------------------------------------
 * Responsive admin shell with dark sidebar, topbar, admin profile,
 * active route highlighting, and logout.
 */
function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentTitle = PAGE_TITLES[location.pathname] || 'Admin Panel';
  const initials = (user?.name || 'A')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="admin-shell">
      {/* Mobile Backdrop */}
      <div
        className={`admin-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />

      {/* Sidebar */}
      <aside className={`admin-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-header">
          <Link to="/admin" className="admin-brand" onClick={closeSidebar}>
            <span>🛍️</span>
            <span>
              Style<span className="admin-brand-accent">Kart</span>
            </span>
            <span className="admin-badge">Admin</span>
          </Link>
          <button
            type="button"
            className="admin-sidebar-close"
            onClick={closeSidebar}
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin Navigation">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <span>📊</span>
            <span>Dashboard</span>
          </NavLink>
          <NavLink
            to="/admin/products"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <span>👕</span>
            <span>Products</span>
          </NavLink>
          <NavLink
            to="/admin/categories"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <span>🏷️</span>
            <span>Categories</span>
          </NavLink>
          <NavLink
            to="/admin/orders"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <span>📦</span>
            <span>Orders</span>
          </NavLink>
          <NavLink
            to="/admin/customers"
            className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            onClick={closeSidebar}
          >
            <span>👥</span>
            <span>Customers</span>
          </NavLink>

          <div className="admin-nav-divider" />

          <Link to="/" className="admin-nav-link" onClick={closeSidebar}>
            <span>←</span>
            <span>Back to Store</span>
          </Link>
        </nav>

        <div className="admin-sidebar-footer">
          StyleKart Admin Console
        </div>
      </aside>

      {/* Main Content */}
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              ☰
            </button>
            <h1 className="admin-topbar-title">{currentTitle}</h1>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-profile">
              <div className="admin-avatar">{initials}</div>
              <div className="admin-profile-info">
                <span className="admin-profile-name">{user?.name || 'Admin'}</span>
                <span className="admin-profile-email">{user?.email || ''}</span>
              </div>
            </div>
            <button type="button" className="admin-logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
