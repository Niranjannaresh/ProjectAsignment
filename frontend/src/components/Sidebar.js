import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const links = [
    { to: '/dashboard', label: 'Dashboard', icon: '📊' },
    { to: '/projects', label: 'Projects', icon: '📁' },
    { to: '/testcases', label: 'Test Cases', icon: '🧪' },
    { to: '/testsuites', label: 'Test Suites', icon: '📋' },
    { to: '/executions', label: 'Executions', icon: '▶️' },
    ...(isAdmin ? [{ to: '/users', label: 'Users', icon: '👥' }] : []),
  ];

  return (
    <>
      {isOpen && <div className="modal-overlay" style={{ zIndex: 99 }} onClick={onClose} />}
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h2>🧪 TCM</h2>
          <small style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem' }}>
            Test Case Manager
          </small>
        </div>
        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={onClose}
              className={({ isActive }) => isActive ? 'active' : ''}
            >
              <span className="nav-icon">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, opacity: 0.7 }}>
            <span>🔵</span>
            <span>{user?.name || 'User'}</span>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
