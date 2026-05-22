import React, { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { projectsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useProject } from '../context/ProjectContext';
import toast from 'react-hot-toast';

function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [showMembers, setShowMembers] = useState(null);
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ name: '', description: '', version: '1.0.0', status: 'Active' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const { permissions } = useAuth();
  const { selectProject } = useProject();

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const res = await projectsAPI.list({ page, limit: 20 });
      setProjects(res.data.projects);
      setPagination(res.data.pagination);
    } catch {
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      if (editProject) {
        await projectsAPI.update(editProject.id, form);
        toast.success('Project updated');
      } else {
        await projectsAPI.create(form);
        toast.success('Project created');
      }
      setShowModal(false);
      setEditProject(null);
      setForm({ name: '', description: '', version: '1.0.0', status: 'Active' });
      fetchProjects();
    } catch {}
  };

  const handleEdit = (project) => {
    setEditProject(project);
    setForm({
      name: project.name,
      description: project.description || '',
      version: project.version,
      status: project.status,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project? All associated data will be lost.')) return;
    try {
      await projectsAPI.delete(id);
      toast.success('Project deleted');
      fetchProjects();
    } catch {}
  };

  const handleViewMembers = async (project) => {
    try {
      const res = await projectsAPI.getById(project.id);
      setMembers(res.data.members || []);
      setShowMembers(project);
    } catch {}
  };

  return (
    <Layout title="Projects">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        {permissions.canManage && (
          <button className="btn btn-primary" onClick={() => { setEditProject(null); setForm({ name: '', description: '', version: '1.0.0', status: 'Active' }); setShowModal(true); }}>
            + New Project
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-spinner"><div className="spinner" /></div>
      ) : projects.length === 0 ? (
        <div className="empty-state">
          <div>📁</div>
          <h3>No Projects Yet</h3>
          <p>Create your first project to get started.</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Version</th>
                  <th>Status</th>
                  <th>Test Cases</th>
                  <th>Suites</th>
                  <th>Members</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>
                      <strong>{project.name}</strong>
                      {project.description && <div style={{ fontSize: '0.8rem', color: 'var(--gray-500)' }}>{project.description.slice(0, 60)}...</div>}
                    </td>
                    <td><span className="badge badge-info">{project.version}</span></td>
                    <td>
                      <span className={`badge badge-${project.status === 'Active' ? 'success' : project.status === 'Inactive' ? 'warning' : 'gray'}`}>
                        {project.status}
                      </span>
                    </td>
                    <td>{project._count?.testCases || 0}</td>
                    <td>{project._count?.testSuites || 0}</td>
                    <td>{project._count?.members || 0}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-sm btn-primary" onClick={() => selectProject(project)}>Select</button>
                        <button className="btn btn-sm btn-secondary" onClick={() => handleViewMembers(project)}>👥</button>
                        {permissions.canManage && (
                          <>
                            <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(project)}>✏️</button>
                            <button className="btn btn-sm btn-danger" onClick={() => handleDelete(project.id)}>🗑️</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pagination && pagination.pages > 1 && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
              <span style={{ padding: '0 12px', fontSize: '0.85rem' }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditProject(null); }}
        title={editProject ? 'Edit Project' : 'Create Project'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditProject(null); }}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate}>{editProject ? 'Update' : 'Create'}</button>
          </>
        }
      >
        <div className="form-group">
          <label>Project Name</label>
          <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="My Project" required />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Project description..." />
        </div>
        <div className="form-group">
          <label>Version</label>
          <input className="form-control" value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} />
        </div>
        <div className="form-group">
          <label>Status</label>
          <select className="form-control" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Archived">Archived</option>
          </select>
        </div>
      </Modal>

      {/* Members Modal */}
      <Modal
        isOpen={!!showMembers}
        onClose={() => setShowMembers(null)}
        title={`Members - ${showMembers?.name || ''}`}
        footer={<button className="btn btn-secondary" onClick={() => setShowMembers(null)}>Close</button>}
      >
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>{m.user?.name}</td>
                  <td style={{ color: 'var(--gray-500)' }}>{m.user?.email}</td>
                  <td>
                    <span className={`badge badge-${m.role === 'admin' ? 'danger' : m.role === 'test_lead' ? 'warning' : m.role === 'tester' ? 'info' : 'gray'}`}>
                      {m.role?.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr><td colSpan={3} style={{ textAlign: 'center', color: 'var(--gray-500)' }}>No members</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Modal>
    </Layout>
  );
}

export default Projects;
