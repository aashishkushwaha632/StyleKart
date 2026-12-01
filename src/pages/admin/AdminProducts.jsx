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

const EMPTY_FORM = {
  name: '',
  category: '',
  price: '',
  originalPrice: '',
  stock: '50',
  image: '',
  tag: '',
  description: '',
  sizes: '',
  colors: '',
  isActive: true,
};

/**
 * AdminProducts Page (src/pages/admin/AdminProducts.jsx)
 * ------------------------------------------------------
 * Phase 4.3: Complete Product Management connected to:
 *  - GET    /api/admin/products
 *  - POST   /api/admin/products
 *  - PUT    /api/admin/products/:id
 *  - DELETE /api/admin/products/:id (safe soft delete)
 *  - PATCH  /api/admin/products/:id/status
 *  - GET    /api/admin/categories
 */
function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [sortBy, setSortBy] = useState('id-asc');
  const [page, setPage] = useState(1);

  // Loading / feedback states
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [formApiError, setFormApiError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((curr) => (curr.text === text ? { type: '', text: '' } : curr));
    }, 3500);
  };

  const fetchCategories = useCallback(async () => {
    try {
      const res = await adminAPI.getCategories();
      setCategories(res.data?.data?.categories || []);
    } catch {
      // Non-blocking; category dropdown falls back to existing product categories
    }
  }, []);

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setApiError('');
    try {
      const params = { page, limit: 20 };
      if (search.trim()) params.search = search.trim();
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await adminAPI.getProducts(params);
      const data = res.data?.data;
      setProducts(Array.isArray(data?.products) ? data.products : []);
      if (data?.pagination) setPagination(data.pagination);
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          (err.message === 'Network Error'
            ? 'Cannot connect to backend server.'
            : 'Failed to load products.')
      );
    } finally {
      setIsLoading(false);
    }
  }, [page, search, categoryFilter, statusFilter]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    const timer = setTimeout(fetchProducts, search ? 350 : 0);
    return () => clearTimeout(timer);
  }, [fetchProducts, search]);

  // Client-side stock availability filter + sorting
  const displayedProducts = useMemo(() => {
    let list = [...products];

    if (stockFilter === 'in-stock') {
      list = list.filter((p) => (p.stock ?? 0) > 10);
    } else if (stockFilter === 'low-stock') {
      list = list.filter((p) => (p.stock ?? 0) > 0 && (p.stock ?? 0) <= 10);
    } else if (stockFilter === 'out-of-stock') {
      list = list.filter((p) => (p.stock ?? 0) === 0);
    }

    if (sortBy === 'name-asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else {
      list.sort((a, b) => a.id - b.id);
    }

    return list;
  }, [products, stockFilter, sortBy]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories]
  );

  // ── Modal Open / Close ──────────────────────────────────────────────────
  const openAddModal = () => {
    setEditingProduct(null);
    setForm({
      ...EMPTY_FORM,
      category: activeCategories[0]?.name || '',
    });
    setFormErrors({});
    setFormApiError('');
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      name: product.name || '',
      category: product.category || '',
      price: String(product.price ?? ''),
      originalPrice: String(product.originalPrice ?? ''),
      stock: String(product.stock ?? 50),
      image: product.image || '',
      tag: product.tag || '',
      description: product.description || '',
      sizes: Array.isArray(product.sizes) ? product.sizes.join(', ') : '',
      colors: Array.isArray(product.colors) ? product.colors.join(', ') : '',
      isActive: product.isActive !== false,
    });
    setFormErrors({});
    setFormApiError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSaving) return;
    setIsModalOpen(false);
    setEditingProduct(null);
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
    if (!form.name.trim()) errs.name = 'Product name is required';
    if (!form.category.trim()) errs.category = 'Category is required';
    if (!form.image.trim()) errs.image = 'Product image URL is required';

    const priceNum = Number(form.price);
    if (form.price === '' || isNaN(priceNum) || priceNum < 0) {
      errs.price = 'Price must be a valid non-negative number';
    }

    if (form.originalPrice !== '') {
      const origNum = Number(form.originalPrice);
      if (isNaN(origNum) || origNum < 0) {
        errs.originalPrice = 'Original price must be a non-negative number';
      }
    }

    const stockNum = parseInt(form.stock, 10);
    if (
      form.stock === '' ||
      isNaN(stockNum) ||
      stockNum < 0 ||
      String(stockNum) !== String(form.stock).trim()
    ) {
      errs.stock = 'Stock must be a non-negative whole number';
    }

    return errs;
  };

  const handleSaveProduct = async (e) => {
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
      category: form.category.trim(),
      price: Number(form.price),
      originalPrice: form.originalPrice !== '' ? Number(form.originalPrice) : Number(form.price),
      stock: parseInt(form.stock, 10),
      image: form.image.trim(),
      tag: form.tag.trim(),
      description: form.description.trim(),
      sizes: form.sizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      colors: form.colors
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      isActive: Boolean(form.isActive),
    };

    try {
      if (editingProduct) {
        const res = await adminAPI.updateProduct(editingProduct.id, payload);
        const updated = res.data?.data;
        if (updated) {
          setProducts((prev) =>
            prev.map((p) => (p.id === editingProduct.id ? updated : p))
          );
        } else {
          await fetchProducts();
        }
        showFeedback('success', `Product #${editingProduct.id} updated successfully.`);
      } else {
        await adminAPI.createProduct(payload);
        await fetchProducts();
        showFeedback('success', `Product "${payload.name}" created successfully.`);
      }
      setIsModalOpen(false);
      setEditingProduct(null);
    } catch (err) {
      setFormApiError(
        err.response?.data?.message || 'Failed to save product. Please check your inputs.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  // ── Status Toggle & Soft Delete ─────────────────────────────────────────
  const handleToggleStatus = async (product) => {
    try {
      const nextStatus = !product.isActive;
      const res = await adminAPI.updateProductStatus(product.id, nextStatus);
      const updated = res.data?.data;
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, isActive: updated?.isActive ?? nextStatus } : p
        )
      );
      showFeedback(
        'success',
        `"${product.name}" is now ${nextStatus ? 'active' : 'inactive'}.`
      );
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Could not update product status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await adminAPI.deleteProduct(deleteTarget.id);
      showFeedback('success', `"${deleteTarget.name}" deactivated (soft deleted).`);
      setDeleteTarget(null);
      await fetchProducts();
    } catch (err) {
      showFeedback('error', err.response?.data?.message || 'Failed to delete product.');
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      {/* Feedback Banner */}
      {feedback.text && (
        <div
          className={`admin-feedback ${feedback.type}`}
          role={feedback.type === 'error' ? 'alert' : 'status'}
        >
          {feedback.type === 'success' ? '✅' : '⚠️'} {feedback.text}
        </div>
      )}

      {/* Header & Toolbar */}
      <div className="admin-card" style={{ marginBottom: '1.25rem' }}>
        <div className="admin-card-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 className="admin-card-title">Catalog Products ({pagination.total})</h2>
            <span className="admin-card-subtitle">
              Manage inventory, pricing, and visibility with preserved numeric IDs
            </span>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button type="button" className="admin-range-btn" onClick={fetchProducts}>
              ↻ Refresh
            </button>
            <button type="button" className="admin-btn-primary" onClick={openAddModal}>
              + Add Product
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="admin-toolbar">
          <input
            type="text"
            className="admin-input"
            placeholder="Search by product name..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            aria-label="Search products"
          />

          <select
            className="admin-select"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id || cat.slug} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            className="admin-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="all">All Status</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>

          <select
            className="admin-select"
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            aria-label="Filter by stock"
          >
            <option value="all">All Stock</option>
            <option value="in-stock">In Stock (&gt;10)</option>
            <option value="low-stock">Low Stock (1–10)</option>
            <option value="out-of-stock">Out of Stock (0)</option>
          </select>

          <select
            className="admin-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
          >
            <option value="id-asc">Sort: ID (Default)</option>
            <option value="name-asc">Sort: Name (A–Z)</option>
            <option value="price-asc">Sort: Price (Low → High)</option>
            <option value="price-desc">Sort: Price (High → Low)</option>
          </select>
        </div>
      </div>

      {/* Product Table / States */}
      {isLoading ? (
        <div className="admin-card">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              style={{
                height: '56px',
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
          <h2>Could Not Load Products</h2>
          <p>{apiError}</p>
          <button type="button" className="btn btn-primary" onClick={fetchProducts}>
            Retry
          </button>
        </div>
      ) : displayedProducts.length === 0 ? (
        <div className="admin-state-box">
          <span style={{ fontSize: '2.5rem' }}>👕</span>
          <h2>No Products Found</h2>
          <p>Try adjusting your search/filters or add a new product to the catalog.</p>
          <button type="button" className="admin-btn-primary" onClick={openAddModal}>
            + Add Product
          </button>
        </div>
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Original Price</th>
                  <th>Rating</th>
                  <th>Stock</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayedProducts.map((p) => {
                  const stockQty = p.stock ?? 0;
                  const stockClass =
                    stockQty === 0 ? 'cancelled' : stockQty <= 10 ? 'pending' : 'delivered';
                  const stockLabel =
                    stockQty === 0
                      ? 'Out of Stock'
                      : stockQty <= 10
                      ? `Low (${stockQty})`
                      : `In Stock (${stockQty})`;

                  return (
                    <tr key={p.id}>
                      <td>
                        <strong>#{p.id}</strong>
                      </td>
                      <td>
                        <div className="admin-product-cell">
                          <img src={p.image} alt={p.name} className="admin-product-thumb" />
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--dark-color)' }}>
                              {p.name}
                            </div>
                            {p.tag && (
                              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                {p.tag}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td>
                        <strong>{formatINR(p.price)}</strong>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>
                        {p.originalPrice ? formatINR(p.originalPrice) : '—'}
                      </td>
                      <td>★ {Number(p.rating || 0).toFixed(1)}</td>
                      <td>
                        <span className={`admin-pill ${stockClass}`}>{stockLabel}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`admin-pill ${p.isActive ? 'delivered' : 'unpaid'}`}
                          style={{ border: 'none', cursor: 'pointer' }}
                          onClick={() => handleToggleStatus(p)}
                          title="Click to toggle active/inactive"
                        >
                          {p.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td>
                        <div className="admin-action-group">
                          <button
                            type="button"
                            className="admin-view-btn"
                            onClick={() => openEditModal(p)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="admin-btn-danger-sm"
                            onClick={() => setDeleteTarget(p)}
                            disabled={!p.isActive}
                            title={p.isActive ? 'Deactivate product' : 'Already inactive'}
                          >
                            Delete
                          </button>
                        </div>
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

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="admin-modal-overlay" onClick={closeModal}>
          <div
            className="admin-modal-card"
            style={{ maxWidth: '680px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h3>{editingProduct ? `Edit Product #${editingProduct.id}` : 'Add New Product'}</h3>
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

            <form onSubmit={handleSaveProduct} noValidate>
              <div className="admin-form-grid">
                <div className="admin-form-field">
                  <label htmlFor="prod-name">Product Name *</label>
                  <input
                    id="prod-name"
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={handleFormChange}
                    disabled={isSaving}
                    className={formErrors.name ? 'input-error' : ''}
                  />
                  {formErrors.name && <span className="field-error">{formErrors.name}</span>}
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-category">Category *</label>
                  <select
                    id="prod-category"
                    name="category"
                    value={form.category}
                    onChange={handleFormChange}
                    disabled={isSaving}
                    className={formErrors.category ? 'input-error' : ''}
                  >
                    <option value="">Select category</option>
                    {activeCategories.map((cat) => (
                      <option key={cat._id || cat.slug} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {formErrors.category && (
                    <span className="field-error">{formErrors.category}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-price">Price (₹) *</label>
                  <input
                    id="prod-price"
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={handleFormChange}
                    disabled={isSaving}
                    className={formErrors.price ? 'input-error' : ''}
                  />
                  {formErrors.price && <span className="field-error">{formErrors.price}</span>}
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-orig-price">Original Price (₹)</label>
                  <input
                    id="prod-orig-price"
                    name="originalPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.originalPrice}
                    onChange={handleFormChange}
                    disabled={isSaving}
                    className={formErrors.originalPrice ? 'input-error' : ''}
                  />
                  {formErrors.originalPrice && (
                    <span className="field-error">{formErrors.originalPrice}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-stock">Stock Quantity *</label>
                  <input
                    id="prod-stock"
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={handleFormChange}
                    disabled={isSaving}
                    className={formErrors.stock ? 'input-error' : ''}
                  />
                  {formErrors.stock && <span className="field-error">{formErrors.stock}</span>}
                </div>

                <div className="admin-form-field">
                  <label htmlFor="prod-tag">Tag (Optional)</label>
                  <input
                    id="prod-tag"
                    name="tag"
                    type="text"
                    placeholder="e.g. Best Seller, New Arrival"
                    value={form.tag}
                    onChange={handleFormChange}
                    disabled={isSaving}
                  />
                </div>
              </div>

              <div className="admin-form-field" style={{ marginTop: '0.85rem' }}>
                <label htmlFor="prod-image">Product Image URL *</label>
                <input
                  id="prod-image"
                  name="image"
                  type="url"
                  placeholder="https://..."
                  value={form.image}
                  onChange={handleFormChange}
                  disabled={isSaving}
                  className={formErrors.image ? 'input-error' : ''}
                />
                {formErrors.image && <span className="field-error">{formErrors.image}</span>}
              </div>

              <div className="admin-form-grid" style={{ marginTop: '0.85rem' }}>
                <div className="admin-form-field">
                  <label htmlFor="prod-sizes">Sizes (comma-separated)</label>
                  <input
                    id="prod-sizes"
                    name="sizes"
                    type="text"
                    placeholder="S, M, L, XL"
                    value={form.sizes}
                    onChange={handleFormChange}
                    disabled={isSaving}
                  />
                </div>
                <div className="admin-form-field">
                  <label htmlFor="prod-colors">Colors (comma-separated)</label>
                  <input
                    id="prod-colors"
                    name="colors"
                    type="text"
                    placeholder="Black, Navy, White"
                    value={form.colors}
                    onChange={handleFormChange}
                    disabled={isSaving}
                  />
                </div>
              </div>

              <div className="admin-form-field" style={{ marginTop: '0.85rem' }}>
                <label htmlFor="prod-desc">Description</label>
                <textarea
                  id="prod-desc"
                  name="description"
                  rows="3"
                  value={form.description}
                  onChange={handleFormChange}
                  disabled={isSaving}
                />
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  marginTop: '0.85rem',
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
                    : editingProduct
                    ? 'Save Changes'
                    : 'Create Product'}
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
            style={{ maxWidth: '440px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-modal-header">
              <h3>Deactivate Product #{deleteTarget.id}?</h3>
              <button
                type="button"
                className="admin-modal-close"
                onClick={() => !isDeleting && setDeleteTarget(null)}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              Are you sure you want to deactivate <strong>{deleteTarget.name}</strong>? It will be
              hidden from the storefront while preserving historical order records.
            </p>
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

export default AdminProducts;
