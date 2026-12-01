import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { adminAPI } from '../../services/api';
import './Admin.css';

const EMPTY_FORM = {
  name: '',
  description: '',
  image: '',
  isActive: true,
};

/**
 * AdminCategories Page (src/pages/admin/AdminCategories.jsx)
 * ----------------------------------------------------------
 * Phase 4.4: Complete Category Management connected to:
 *  - GET    /api/admin/categories
 *  - POST   /api/admin/categories
 *  - PUT    /api/admin/categories/:id
 *  - PATCH  /api/admin/categories/:id/status
 *  - DELETE /api/admin/categories/:id (safe deactivation)
 */
function AdminCategories() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [formApiError, setFormApiError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Delete confirmation Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((curr) => (curr.text === text ? { type: '', text: '' } : curr));
    }, 3500);
  };

  const fetchCategories = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    try {
      const res = await adminAPI.getCategories();
      setCategories(res.data?.data?.categories || []);
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          (err.message === 'Network Error'
            ? 'Cannot connect to backend server.'
            : 'Failed to load categories.')
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((cat) => {
      if (q && !cat.name.toLowerCase().includes(q) && !cat.slug.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter === 'active' && !cat.isActive) return false;
      if (statusFilter === 'inactive' && cat.isActive) return false;
      return true;
    });
  }, [categories, search, statusFilter]);

  const openAddModal = () => {
    setEditingCategory(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormApiError('');
    setIsModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setForm({
      name: cat.name || '',
      description: cat.description || '',
      image: cat.image || '',
      isActive: cat.isActive !== false,
    });
    setFormErrors({});
    setFormApiError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSaving) return;
    setIsModalOpen(false);
    setEditingCategory(null);
  };

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (formErrors[name]) setFormErrors((prev) => ({ ...prev, [name]: '' }));
    if (formApiError) setFormApiError('');
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim()) {
      errs.name = 'Category name is required';
    } else if (!/[a-zA-Z0-9]/.test(form.name)) {
      errs.name = 'Category name must contain letters or numbers';
    }
    return errs;
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    const errs = validateForm();
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setIsSaving(true);
    setFormApiError('');

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      isActive: Boolean(form.isActive),
    };

    try {
      if (editingCategory) {
        await adminAPI.updateCategory(editingCategory._id, payload);
        await fetchCategories();
        showFeedback('success', `Category "${payload.name}" updated successfully.`);
      } else {
        await adminAPI.createCategory(payload);
        await fetchCategories();
        showFeedback('success', `Category "${payload.name}" created successfully.`);
      }
      setIsModalOpen(false);
      setEditingCategory(null);
    } catch (err) {
      setFormApiError(
        err.response?.data?.message || 'Failed to save category. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (cat) => {
    try {
      const nextStatus = !cat.isActive;
      await adminAPI.updateCategoryStatus(cat._id, nextStatus);
      setCategories((prev) =>
        prev.map((c) => (c._id === cat._id ? { ...c, isActive: nextStatus } : c))
      );
      showFeedback('success', `Category "${cat.name}" is now ${nextStatus ? 'active' : 'inactive'}.`);
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Could not update category status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await adminAPI.deleteCategory(deleteTarget._id);
      showFeedback('success', `Category "${deleteTarget.name}" deactivated safely.`);
      setDeleteTarget(null);
      await fetchCategories();
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Could not deactivate category.');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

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

      {/* Header & Search Toolbar */}
      <div className="admin-card" style={{ marginBottom: '1.25rem' }}>
        <div className="admin-card-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 className="admin-card-title">Categories ({categories.length})</h2>
            <span className="admin-card-subtitle">
              Manage store categories with transactional product name sync
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button type="button" className="admin-range-btn" onClick={fetchCategories}>
              ↻ Refresh
            </button>
            <button type="button" className="admin-btn-primary" onClick={openAddModal}>
              + Add Category
            </button>
          </div>
        </div>

        <div className="admin-toolbar admin-toolbar-2">
          <input
            type="text"
            className="admin-input"
            placeholder="Search categories by name or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search categories"
          />
          <select
            className="admin-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter categories by status"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Category Table / States */}
      {isLoading ? (
        <div className="admin-card">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              style={{
                height: '52px',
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
          <h2>Could Not Load Categories</h2>
          <p>{apiError}</p>
          <button type="button" className="btn btn-primary" onClick={fetchCategories}>
            Retry
          </button>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="admin-state-box">
          <span style={{ fontSize: '2.5rem' }}>🏷️</span>
          <h2>No Categories Found</h2>
          <p>Try adjusting your search or create a new category.</p>
          <button type="button" className="admin-btn-primary" onClick={openAddModal}>
            + Add Category
          </button>
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Category Name</th>
                  <th>Description</th>
                  <th>Products</th>
                  <th>Created Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((cat) => (
                  <tr key={cat._id}>
                    <td title={cat._id} style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {cat._id.slice(-6)}
                    </td>
                    <td>
                      <div className="admin-product-cell">
                        {cat.image && (
                          <img src={cat.image} alt={cat.name} className="admin-product-thumb" />
                        )}
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--dark-color)' }}>
                            {cat.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            /{cat.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ maxWidth: '240px', color: 'var(--text-muted)' }}>
                      {cat.description || '—'}
                    </td>
                    <td>
                      <strong>{cat.activeProductCount ?? 0}</strong> active
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                        {' '}
                        ({cat.totalProductCount ?? 0} total)
                      </span>
                    </td>
                    <td>
                      {cat.createdAt ? new Date(cat.createdAt).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`admin-pill ${cat.isActive ? 'delivered' : 'unpaid'}`}
                        style={{ border: 'none', cursor: 'pointer' }}
                        onClick={() => handleToggleStatus(cat)}
                        title="Click to toggle status"
                      >
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td>
                      <div className="admin-action-group">
                        <button
                          type="button"
                          className="admin-view-btn"
                          onClick={() => openEditModal(cat)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-btn-danger-sm"
                          onClick={() => setDeleteTarget(cat)}
                          disabled={!cat.isActive}
                          title={cat.isActive ? 'Deactivate category' : 'Already inactive'}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {isModalOpen && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div
            className="admin-modal-card"
            style={{ maxWidth: '500px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h3>{editingCategory ? `Edit Category: ${editingCategory.name}` : 'Add Category'}</h3>
              <button
                type="button"
                className="admin-modal-close"
                onClick={closeModal}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {formApiError && (
              <div className="admin-feedback error" role="alert">
                ⚠️ {formApiError}
              </div>
            )}

            <form onSubmit={handleSaveCategory} noValidate>
              <div className="admin-form-field">
                <label htmlFor="cat-name">Category Name *</label>
                <input
                  id="cat-name"
                  name="name"
                  type="text"
                  placeholder="e.g. Men's Wear"
                  value={form.name}
                  onChange={handleFormChange}
                  disabled={isSaving}
                  className={formErrors.name ? 'input-error' : ''}
                />
                {formErrors.name && <span className="field-error">{formErrors.name}</span>}
                {editingCategory && (
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    Renaming automatically updates all products in this category.
                  </span>
                )}
              </div>

              <div className="admin-form-field" style={{ marginTop: '0.9rem' }}>
                <label htmlFor="cat-desc">Description (Optional)</label>
                <textarea
                  id="cat-desc"
                  name="description"
                  rows="3"
                  placeholder="Short description of this category"
                  value={form.description}
                  onChange={handleFormChange}
                  disabled={isSaving}
                />
              </div>

              <div className="admin-form-field" style={{ marginTop: '0.9rem' }}>
                <label htmlFor="cat-image">Image URL (Optional)</label>
                <input
                  id="cat-image"
                  name="image"
                  type="url"
                  placeholder="https://..."
                  value={form.image}
                  onChange={handleFormChange}
                  disabled={isSaving}
                />
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginTop: '0.9rem',
                  fontSize: '0.88rem',
                  fontWeight: 600,
                }}
              >
                <input
                  type="checkbox"
                  name="isActive"
                  checked={form.isActive}
                  onChange={handleFormChange}
                  disabled={isSaving}
                />
                Active (visible in store)
              </label>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-range-btn"
                  onClick={closeModal}
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn-primary" disabled={isSaving}>
                  {isSaving
                    ? 'Saving…'
                    : editingCategory
                    ? 'Save Changes'
                    : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="admin-modal-overlay"
          onClick={() => !isDeleting && setDeleteTarget(null)}
        >
          <div
            className="admin-modal-card"
            style={{ maxWidth: '450px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h3>Deactivate Category?</h3>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => !isDeleting && setDeleteTarget(null)}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Are you sure you want to deactivate <strong>{deleteTarget.name}</strong>?
            </p>
            {(deleteTarget.totalProductCount || 0) > 0 && (
              <div className="admin-feedback error" style={{ marginBottom: '1rem' }}>
                ℹ️ <strong>{deleteTarget.totalProductCount}</strong> product(s) currently reference
                this category. Safe deactivation hides the category without orphaning or
                corrupting existing products.
              </div>
            )}
            <div className="admin-modal-footer">
              <button
                type="button"
                className="admin-range-btn"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn-danger"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? 'Deactivating…' : 'Yes, Deactivate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCategories;
