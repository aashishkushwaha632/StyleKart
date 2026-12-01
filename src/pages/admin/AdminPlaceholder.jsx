import React from 'react';
import './Admin.css';

/**
 * AdminPlaceholder (src/pages/admin/AdminPlaceholder.jsx)
 * -------------------------------------------------------
 * Placeholder for Phase 4.2+ admin management modules.
 */
function AdminPlaceholder({ title, description }) {
  return (
    <div className="admin-state-box">
      <span style={{ fontSize: '2.5rem' }}>🛠️</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

export default AdminPlaceholder;
