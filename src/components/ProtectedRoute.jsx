import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute Component (src/components/ProtectedRoute.jsx)
 * --------------------------------------------------------------
 * Prevents unauthenticated users from accessing protected routes.
 * Redirects to /login while preserving the intended destination
 * in `location.state.from` so Login can redirect back after success.
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default ProtectedRoute;
