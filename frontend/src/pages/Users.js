import React, { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { usersAPI } from '../services/api';
import toast from 'react-hot-toast';

const ROLES = ['admin', 'test_lead', 'tester', 'read_only'];

function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [createForm, setCreateForm] = useState({ email: '', password: '', name: '', role: 'tester' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await usersAPI.list({ page, limit: 50 });
      setUsers(res.data.users);
      setPagination(res.data.pagination);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await usersAPI.create(createForm);
      toast.success('User created');
      setShowModal(false);
      setCreateForm({ email: '', password: '', name: '', role: 'tester' });
      fetchUsers();
    } catch {}
  };

  const handleUpdateRole = async (userId, role) => {
    try {
      await usersAPI.updateRole(userId, { role });
      toast.success('Role updated');
      fetchUsers();
    } catch {}
  };

  const handleToggleActive = async (userId) => {
    try {
      await usersAPI.toggleActive(userId);
      toast.success('User status toggled');
      fetchUsers();
    } catch {}
  };

  return (
    <Layout title="User Management">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Create User</button>
      </div>

      {loading ? (
        <div className="loading-spinner"><div className="spinner" /></div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Executions</th>
                  <th>Projects</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} style={{ opacity: u.isActive ? 1 : 0.5 }}>
                    <td><strong>{u.name}</strong></td>
                    <td style={{ color: 'var(--gray-500)' }}>{u.email}</td>
                    <td>
                      <select
                        className="form-control"
                        style={{ width: 'auto', padding: '2px 6px', fontSize: '0.8rem' }}
                        value={u.role}
                        onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                      >
                        {ROLES.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
                      </select>
                    </td>
                    <td>
                      <span className={`badge badge-${u.isActive ? 'success' : 'gray'}`}>
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>{u._count?.testExecutions || 0}</td>
                    <td>{u._count?.projectMembers || 0}</td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${u.isActive ? 'btn-warning' : 'btn-success'}`}
                        onClick={() => handleToggleActive(u.id)}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pagination && pagination.pages > 1 && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span style={{ padding: '0 12px', fontSize: '0.85rem' }}>Page {pagination.page} of {pagination.pages}</span>
              <button disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Create User"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>Create</button>
          </>
        }
      >
        <div className="form-group">
          <label>Name *</label>
          <input className="form-control" value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Email *</label>
          <input type="email" className="form-control" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Password *</label>
          <input type="password" className="form-control" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Role</label>
          <select className="form-control" value={createForm.role} onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}>
            {ROLES.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
          </select>
        </div>
      </Modal>
    </Layout>
  );
}

export default Users;
