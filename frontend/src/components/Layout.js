import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Sidebar from './Sidebar';

function Layout({ children, title }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app-layout">
      <button className="sidebar-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
        ☰
      </button>

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="main-content">
        <nav className="navbar">
          <div className="navbar-left">
            <h1>{title || 'Dashboard'}</h1>
          </div>
          <div className="navbar-right">
            <button className="btn btn-ghost btn-sm" onClick={toggleTheme}>
              {theme === 'light' ? '🌙' : '☀️'} {theme === 'light' ? 'Dark' : 'Light'}
            </button>
            <span style={{ fontSize: '0.9rem', color: 'var(--gray-500)' }}>
              {user?.name}
            </span>
            <span className={`badge badge-${user?.role === 'admin' ? 'danger' : user?.role === 'test_lead' ? 'warning' : user?.role === 'tester' ? 'info' : 'gray'}`}>
              {user?.role?.replace('_', ' ')}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={logout}>
              Logout
            </button>
          </div>
        </nav>
        {children}
      </div>
    </div>
  );
}

export default Layout;
