import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

/**
 * Register Page (src/pages/Register.jsx)
 * ----------------------------------------
 * Connects to: POST /api/auth/register
 * Request:     { name, email, password }
 * Response:    { success, message, data: { user, token } }
 *
 * Backend validation:
 *  - name, email, password all required
 *  - password minimum 6 characters
 *  - duplicate email → 409 Conflict
 *
 * Features:
 *  - Name, Email, Password, Confirm Password fields
 *  - Client-side + server-side validation
 *  - Loading state during API call
 *  - Duplicate email error handling
 *  - On success: auto-login (backend returns token) → redirect to "/"
 *  - Link to /login
 */
function Register() {
  const navigate    = useNavigate();
  const { register } = useAuth();

  // Form state
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  // UI state
  const [errors,    setErrors]    = useState({});
  const [apiError,  setApiError]  = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // ─── Field change ───────────────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (apiError)     setApiError('');
  };

  // ─── Client-side validation ─────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    if (!form.name.trim())             errs.name    = 'Full name is required';
    if (!form.email.trim())            errs.email   = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Enter a valid email address';
    if (!form.password)                errs.password = 'Password is required';
    else if (form.password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (!form.confirmPassword)         errs.confirmPassword = 'Please confirm your password';
    else if (form.password !== form.confirmPassword)
      errs.confirmPassword = 'Passwords do not match';
    return errs;
  };

  // ─── Submit ─────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsLoading(true);
    setApiError('');

    try {
      // Backend only needs: name, email, password (confirmPassword is frontend-only)
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate('/', { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        (err.message === 'Network Error'
          ? 'Cannot connect to server. Make sure the backend is running.'
          : 'Registration failed. Please try again.');
      setApiError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        {/* Brand */}
        <div className="auth-brand">
          <Link to="/" className="auth-logo">
            <span>🛍️</span>
            Style<span className="auth-logo-highlight">Kart</span>
          </Link>
          <h1 className="auth-title">Create Your Account</h1>
          <p className="auth-subtitle">Join StyleKart and discover fashion</p>
        </div>

        {/* API error alert */}
        {apiError && (
          <div className="auth-alert error" role="alert">
            <span>⚠️</span>
            <span>{apiError}</span>
          </div>
        )}

        {/* Register Form */}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {/* Full Name */}
          <div className="form-group">
            <label htmlFor="name" className="form-label">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              className={`form-input ${errors.name ? 'input-error' : ''}`}
              placeholder="Your full name"
              value={form.name}
              onChange={handleChange}
              disabled={isLoading}
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

          {/* Email */}
          <div className="form-group">
            <label htmlFor="email" className="form-label">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              className={`form-input ${errors.email ? 'input-error' : ''}`}
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              disabled={isLoading}
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          {/* Password */}
          <div className="form-group">
            <label htmlFor="password" className="form-label">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              className={`form-input ${errors.password ? 'input-error' : ''}`}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={handleChange}
              disabled={isLoading}
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          {/* Confirm Password */}
          <div className="form-group">
            <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              className={`form-input ${errors.confirmPassword ? 'input-error' : ''}`}
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={handleChange}
              disabled={isLoading}
            />
            {errors.confirmPassword && (
              <span className="field-error">{errors.confirmPassword}</span>
            )}
          </div>

          {/* Submit */}
          <button type="submit" className="auth-submit-btn" disabled={isLoading}>
            {isLoading ? (
              <>
                <span className="btn-spinner" />
                Creating Account…
              </>
            ) : (
              'Create Account →'
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="auth-footer">
          Already have an account?{' '}
          <Link to="/login" className="auth-link">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
