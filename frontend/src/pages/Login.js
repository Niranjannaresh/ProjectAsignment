import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Login successful!');
      navigate('/dashboard');
    } catch {
      // error handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <span style={{ fontSize: '3rem' }}>🧪</span>
          <h1>Welcome Back</h1>
          <p>Sign in to Test Case Manager</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              className="form-control"
              placeholder="admin@testcase.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="password123"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', justifyContent: 'center' }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        {/* <div style={{ textAlign: 'center', marginTop: 16, fontSize: '0.85rem', color: 'var(--gray-500)' }}>
          Don't have an account? <Link to="/register">Register</Link>
        </div> */}

        <div style={{ marginTop: 24, padding: 16, background: 'var(--gray-50)', borderRadius: 'var(--radius)', fontSize: '0.8rem' }}>
          <strong style={{ color: 'var(--gray-700)' }}>Demo Credentials:</strong>
          <div style={{ marginTop: 8, display: 'grid', gap: 4, color: 'var(--gray-600)' }}>
            <div><strong>Admin:</strong> admin@testcase.com</div>
            <div><strong>Test Lead:</strong> lead@testcase.com</div>
            <div><strong>Tester:</strong> tester@testcase.com</div>
            <div><strong>Read Only:</strong> readonly@testcase.com</div>
            <div style={{ marginTop: 4, color: 'var(--gray-500)' }}>Password: <strong>password123</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
