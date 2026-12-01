import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * AdminRoute Component (src/components/AdminRoute.jsx)
 * ----------------------------------------------------
 * Protects /admin/* routes using the existing AuthContext.
 * - Unauthenticated users → redirected to /login (preserving destination)
 * - Authenticated non-admin users → redirected to /
 * - Authenticated admin users → allowed
 */
function AdminRoute({ children }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default AdminRoute;
