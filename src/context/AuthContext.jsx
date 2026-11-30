/**
 * src/context/AuthContext.jsx
 * ---------------------------
 * Centralized authentication state for StyleKart.
 *
 * Provides:
 *  - user       : current authenticated user object (or null)
 *  - token      : current JWT string (or null)
 *  - isLoading  : true while restoring session on first mount
 *  - login()    : call backend /auth/login, store token + user
 *  - register() : call backend /auth/register, store token + user
 *  - logout()   : clear token + user, call backend /auth/logout
 *
 * On first mount, if a token exists in localStorage, it is validated
 * against GET /api/auth/me to restore the session. If the token is
 * expired or invalid the stored data is cleared silently.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

const TOKEN_KEY = 'stylekart_token';
const USER_KEY  = 'stylekart_user';

export function AuthProvider({ children }) {
  const [user,      setUser]      = useState(null);
  const [token,     setToken]     = useState(null);
  const [isLoading, setIsLoading] = useState(true); // true until session is restored

  // ─── Persist helpers ──────────────────────────────────────────────────────
  const persistAuth = (userData, jwtToken) => {
    localStorage.setItem(TOKEN_KEY, jwtToken);
    localStorage.setItem(USER_KEY,  JSON.stringify(userData));
    setToken(jwtToken);
    setUser(userData);
  };

  const clearAuth = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  // ─── Restore session on mount ─────────────────────────────────────────────
  useEffect(() => {
    const restoreSession = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      try {
        // Validate the stored token with the backend
        const response = await authAPI.getMe();
        const userData = response.data?.data?.user;
        if (userData) {
          setToken(storedToken);
          setUser(userData);
          // Keep localStorage in sync with fresh user data
          localStorage.setItem(USER_KEY, JSON.stringify(userData));
        } else {
          clearAuth();
        }
      } catch {
        // Token is expired or invalid — clear silently
        clearAuth();
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  // ─── login ────────────────────────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    const response = await authAPI.login({ email, password });
    const { user: userData, token: jwtToken } = response.data.data;
    persistAuth(userData, jwtToken);
    return userData;
  }, []);

  // ─── register ────────────────────────────────────────────────────────────
  const register = useCallback(async (name, email, password) => {
    const response = await authAPI.register({ name, email, password });
    const { user: userData, token: jwtToken } = response.data.data;
    persistAuth(userData, jwtToken);
    return userData;
  }, []);

  // ─── logout ───────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore backend errors on logout — always clear local state
    } finally {
      clearAuth();
    }
  }, []);

  const value = {
    user,
    token,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
