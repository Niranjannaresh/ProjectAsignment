import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import VirtualTable from '../components/VirtualTable';
import { testCasesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useProject } from '../context/ProjectContext';
import toast from 'react-hot-toast';

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const TYPES = ['Functional', 'Integration', 'Regression', 'Smoke', 'UI', 'API'];

function TestCases() {
  const [testCases, setTestCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTC, setEditTC] = useState(null);
  const [viewTC, setViewTC] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState({ priority: '', type: '', search: '' });
  const [form, setForm] = useState({
    title: '', description: '', priority: 'Medium', type: 'Functional',
    preConditions: '', postConditions: '', tags: '', projectId: '',
    steps: [{ stepNumber: 1, action: '', expectedResult: '' }],
  });

  const { permissions } = useAuth();
  const { currentProject } = useProject();
  const canManage = permissions.canManage;

  const fetchTestCases = useCallback(async () => {
    if (!currentProject?.id) return;
    setLoading(true);
    try {
      const params = { page, limit: 20, projectId: currentProject.id };
      if (filters.priority) params.priority = filters.priority;
      if (filters.type) params.type = filters.type;
      if (filters.search) params.search = filters.search;
      const res = await testCasesAPI.list(params);
      setTestCases(res.data.testCases);
      setPagination(res.data.pagination);
    } catch {
      setTestCases([]);
    } finally {
      setLoading(false);
    }
  }, [page, filters, currentProject?.id]);

  useEffect(() => { fetchTestCases(); }, [fetchTestCases]);
  useEffect(() => { setPage(1); }, [filters]);

  // Reset form when modal opens
  const openCreate = () => {
    setEditTC(null);
    setForm({
      title: '', description: '', priority: 'Medium', type: 'Functional',
      preConditions: '', postConditions: '', tags: '', projectId: currentProject?.id || '',
      steps: [{ stepNumber: 1, action: '', expectedResult: '' }],
    });
    setShowModal(true);
  };

  const openEdit = (tc) => {
    setEditTC(tc);
    setForm({
      title: tc.title,
      description: tc.description || '',
      priority: tc.priority,
      type: tc.type,
      preConditions: tc.preConditions || '',
      postConditions: tc.postConditions || '',
      tags: tc.tags || '',
      projectId: tc.projectId,
      steps: tc.steps?.length ? tc.steps : [{ stepNumber: 1, action: '', expectedResult: '' }],
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editTC) {
        await testCasesAPI.update(editTC.id, form);
        toast.success('Test case updated');
      } else {
        await testCasesAPI.create(form);
        toast.success('Test case created');
      }
      setShowModal(false);
      fetchTestCases();
    } catch {}
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this test case?')) return;
    try {
      await testCasesAPI.delete(id);
      toast.success('Test case deleted');
      fetchTestCases();
    } catch {}
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return toast.error('No test cases selected');
    if (!window.confirm(`Delete ${selectedIds.size} test cases?`)) return;
    try {
      await testCasesAPI.bulkDelete({ ids: [...selectedIds] });
      toast.success(`${selectedIds.size} test cases deleted`);
      setSelectedIds(new Set());
      fetchTestCases();
    } catch {}
  };

  const handleBulkPriority = async (priority) => {
    if (selectedIds.size === 0) return toast.error('No test cases selected');
    try {
      await testCasesAPI.bulkUpdatePriority({ ids: [...selectedIds], priority });
      toast.success(`Priority updated to ${priority}`);
      setSelectedIds(new Set());
      fetchTestCases();
    } catch {}
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === testCases.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(testCases.map((tc) => tc.id)));
    }
  };

  const addStep = () => {
    setForm((prev) => ({
      ...prev,
      steps: [...prev.steps, { stepNumber: prev.steps.length + 1, action: '', expectedResult: '' }],
    }));
  };

  const removeStep = (idx) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== idx).map((s, i) => ({ ...s, stepNumber: i + 1 })),
    }));
  };

  const updateStep = (idx, field, value) => {
    setForm((prev) => {
      const steps = [...prev.steps];
      steps[idx] = { ...steps[idx], [field]: value };
      return { ...prev, steps };
    });
  };

  // Memoized priority counts
  const priorityStats = useMemo(() => {
    const stats = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    testCases.forEach((tc) => { stats[tc.priority]++; });
    return stats;
  }, [testCases]);

  // Virtual scroll state
  const [useVirtualScroll, setUseVirtualScroll] = useState(false);

  // Memoized virtual table columns (defined after all function declarations to avoid hoisting issues)
  const virtualColumns = useMemo(() => {
    const cols = [
      { key: 'title', label: 'Title', style: { flex: 2, minWidth: 200 }, render: (row) => (
        <div>
          <strong>{row.title}</strong>
          {row.tags && <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>{row.tags}</div>}
        </div>
      ) },
      { key: 'priority', label: 'Priority', style: { width: 100 }, render: (row) => (
        <span className={`badge badge-${row.priority === 'Critical' ? 'critical' : row.priority === 'High' ? 'danger' : row.priority === 'Medium' ? 'warning' : 'info'}`}>
          {row.priority}
        </span>
      ) },
      { key: 'type', label: 'Type', style: { width: 100 }, render: (row) => <span className="badge badge-gray">{row.type}</span> },
      { key: 'steps', label: 'Steps', style: { width: 70 }, render: (row) => row._count?.steps || row.steps?.length || 0 },
      { key: 'executions', label: 'Execs', style: { width: 70 }, render: (row) => row._count?.executions || 0 },
      { key: 'creator', label: 'Created By', style: { width: 120 }, render: (row) => <span style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>{row.creator?.name}</span> },
      { key: 'actions', label: '', style: { width: 100 }, render: (row) => (
        <div style={{ display: 'flex', gap: 4 }}>
          <button className="btn btn-sm btn-ghost" onClick={(e) => { e.stopPropagation(); setViewTC(row); }}>👁️</button>
          {canManage && (
            <>
              <button className="btn btn-sm btn-ghost" onClick={(e) => { e.stopPropagation(); openEdit(row); }}>✏️</button>
              <button className="btn btn-sm btn-ghost" onClick={(e) => { e.stopPropagation(); handleDelete(row.id); }}>🗑️</button>
            </>
          )}
        </div>
      ) },
    ];
    if (canManage) {
      cols.unshift({
        key: 'select', label: '', style: { width: 50 },
        render: (row) => <input type="checkbox" checked={selectedIds.has(row.id)} onChange={() => toggleSelect(row.id)} />
      });
    }
    return cols;
  }, [canManage, selectedIds, openEdit, handleDelete, setViewTC]);

  if (!currentProject) {
    return (
      <Layout title="Test Cases">
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <span style={{ fontSize: '3rem' }}>🧪</span>
          <h3 style={{ margin: '16px 0 8px' }}>No Project Selected</h3>
          <p style={{ color: 'var(--gray-500)' }}>Select a project first to view test cases.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`Test Cases - ${currentProject.name}`}>
      {/* Stats bar */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        {PRIORITIES.map((p) => (
          <div key={p} className={`badge badge-${p === 'Critical' ? 'critical' : p === 'High' ? 'danger' : p === 'Medium' ? 'warning' : 'info'}`}
               style={{ padding: '4px 12px', fontSize: '0.8rem' }}>
            {p}: {priorityStats[p] || 0}
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <input
          className="form-control"
          placeholder="Search test cases..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          style={{ minWidth: 250 }}
        />
        <select className="form-control" value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
          <option value="">All Priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select className="form-control" value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })}>
          <option value="">All Types</option>
          {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <div style={{ flex: 1 }} />
        {canManage && <button className="btn btn-primary" onClick={openCreate}>+ New Test Case</button>}
      </div>

      {/* Bulk Actions */}
      {selectedIds.size > 0 && (
        <div style={{ padding: '8px 12px', background: 'var(--primary-light)', borderRadius: 'var(--radius)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem' }}>
          <span>{selectedIds.size} selected</span>
          <button className="btn btn-sm btn-danger" onClick={handleBulkDelete}>Delete</button>
          <select className="form-control" style={{ width: 'auto', padding: '4px 8px', fontSize: '0.8rem' }}
            onChange={(e) => { if (e.target.value) handleBulkPriority(e.target.value); e.target.value = ''; }}>
            <option value="">Set Priority...</option>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <button className="btn btn-sm btn-secondary" onClick={() => setSelectedIds(new Set())}>Clear</button>
        </div>
      )}

      {loading ? (
        <div className="loading-spinner"><div className="spinner" /></div>
      ) : testCases.length === 0 ? (
        <div className="empty-state">
          <div>🧪</div>
          <h3>No Test Cases</h3>
          <p>Create your first test case for this project.</p>
        </div>
      ) : (
        <div className="card">
          {testCases.length > 50 && (
            <div style={{ padding: '8px 0', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-sm btn-secondary" onClick={() => setUseVirtualScroll(!useVirtualScroll)}>
                {useVirtualScroll ? '📄 Standard View' : '⚡ Virtual Scroll'} ({testCases.length} items)
              </button>
            </div>
          )}

          {useVirtualScroll && testCases.length > 50 ? (
            <VirtualTable
              rows={testCases}
              columns={virtualColumns}
              maxHeight={500}
              rowHeight={52}
            />
          ) : (
            <>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      {canManage && (
                        <th style={{ width: 40 }}>
                          <input type="checkbox" checked={selectedIds.size === testCases.length && testCases.length > 0} onChange={toggleSelectAll} />
                        </th>
                      )}
                      <th>Title</th>
                      <th>Priority</th>
                      <th>Type</th>
                      <th>Steps</th>
                      <th>Executions</th>
                      <th>Created By</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {testCases.map((tc) => (
                      <tr key={tc.id}>
                        {canManage && (
                          <td><input type="checkbox" checked={selectedIds.has(tc.id)} onChange={() => toggleSelect(tc.id)} /></td>
                        )}
                        <td>
                          <strong>{tc.title}</strong>
                          {tc.tags && <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginTop: 2 }}>{tc.tags}</div>}
                        </td>
                        <td>
                          <span className={'badge badge-' + (tc.priority === 'Critical' ? 'critical' : tc.priority === 'High' ? 'danger' : tc.priority === 'Medium' ? 'warning' : 'info')}>
                            {tc.priority}
                          </span>
                        </td>
                        <td><span className="badge badge-gray">{tc.type}</span></td>
                        <td>{tc._count?.steps || tc.steps?.length || 0}</td>
                        <td>{tc._count?.executions || 0}</td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>{tc.creator?.name}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 4 }}>
                            <button className="btn btn-sm btn-ghost" onClick={() => setViewTC(tc)}>👁️</button>
                            {canManage && (
                              <>
                                <button className="btn btn-sm btn-ghost" onClick={() => openEdit(tc)}>✏️</button>
                                <button className="btn btn-sm btn-ghost" onClick={() => handleDelete(tc.id)}>🗑️</button>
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
                  <span style={{ padding: '0 12px', fontSize: '0.85rem' }}>Page {pagination.page} of {pagination.pages}</span>
                  <button disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)}>Next</button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* View Details Modal */}
      <Modal isOpen={!!viewTC} onClose={() => setViewTC(null)} title={viewTC?.title || 'Test Case Details'}
        footer={<button className="btn btn-secondary" onClick={() => setViewTC(null)}>Close</button>}>
        {viewTC && (
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <span className={`badge badge-${viewTC.priority === 'Critical' ? 'critical' : viewTC.priority === 'High' ? 'danger' : viewTC.priority === 'Medium' ? 'warning' : 'info'}`}>{viewTC.priority}</span>
              <span className="badge badge-gray">{viewTC.type}</span>
              {viewTC.tags?.split(',').map((tag, i) => (
                <span key={i} className="badge badge-primary" style={{ fontSize: '0.7rem' }}>{tag.trim()}</span>
              ))}
            </div>
            {viewTC.description && <p style={{ color: 'var(--gray-600)', marginBottom: 16 }}>{viewTC.description}</p>}
            {viewTC.preConditions && (
              <div style={{ marginBottom: 12 }}>
                <strong style={{ fontSize: '0.85rem' }}>Pre-conditions:</strong>
                <p style={{ color: 'var(--gray-600)', fontSize: '0.9rem' }}>{viewTC.preConditions}</p>
              </div>
            )}
            {viewTC.postConditions && (
              <div style={{ marginBottom: 12 }}>
                <strong style={{ fontSize: '0.85rem' }}>Post-conditions:</strong>
                <p style={{ color: 'var(--gray-600)', fontSize: '0.9rem' }}>{viewTC.postConditions}</p>
              </div>
            )}
            {viewTC.steps?.length > 0 && (
              <div>
                <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: 8 }}>Test Steps:</strong>
                <ol className="steps-list">
                  {viewTC.steps.map((step) => (
                    <li key={step.id || step.stepNumber} className="step-item">
                      <div className="step-number">{step.stepNumber}</div>
                      <div className="step-content">
                        <div className="step-action">{step.action}</div>
                        {step.expectedResult && <div className="step-expected">Expected: {step.expectedResult}</div>}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {viewTC.executions?.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: 8 }}>Recent Executions:</strong>
                {viewTC.executions.slice(0, 5).map((ex) => (
                  <div key={ex.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: '0.85rem', borderBottom: '1px solid var(--gray-100)' }}>
                    <span className={`badge badge-${ex.status === 'Pass' ? 'success' : ex.status === 'Fail' ? 'danger' : ex.status === 'Blocked' ? 'warning' : 'info'}`}>{ex.status}</span>
                    <span style={{ color: 'var(--gray-500)' }}>{ex.executedByUser?.name} - {new Date(ex.executedAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditTC(null); }}
        title={editTC ? 'Edit Test Case' : 'Create Test Case'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditTC(null); }}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave}>{editTC ? 'Update' : 'Create'}</button>
          </>
        }
      >
        <div className="form-group">
          <label>Title *</label>
          <input className="form-control" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group">
            <label>Priority</label>
            <select className="form-control" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Type</label>
            <select className="form-control" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div className="form-group">
            <label>Pre-conditions</label>
            <textarea className="form-control" value={form.preConditions} onChange={(e) => setForm({ ...form, preConditions: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Post-conditions</label>
            <textarea className="form-control" value={form.postConditions} onChange={(e) => setForm({ ...form, postConditions: e.target.value })} />
          </div>
        </div>
        <div className="form-group">
          <label>Tags (comma separated)</label>
          <input className="form-control" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="smoke, auth, critical" />
        </div>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong style={{ fontSize: '0.85rem' }}>Test Steps</strong>
            <button type="button" className="btn btn-sm btn-secondary" onClick={addStep}>+ Add Step</button>
          </div>
          {form.steps.map((step, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'flex-start' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', flexShrink: 0, marginTop: 4 }}>
                {idx + 1}
              </div>
              <div style={{ flex: 1 }}>
                <input className="form-control" placeholder="Action" value={step.action} onChange={(e) => updateStep(idx, 'action', e.target.value)} style={{ marginBottom: 4 }} />
                <input className="form-control" placeholder="Expected Result" value={step.expectedResult} onChange={(e) => updateStep(idx, 'expectedResult', e.target.value)} />
              </div>
              {form.steps.length > 1 && (
                <button type="button" className="btn btn-sm btn-ghost" onClick={() => removeStep(idx)} style={{ color: 'var(--danger)', marginTop: 4 }}>✕</button>
              )}
            </div>
          ))}
        </div>
      </Modal>
    </Layout>
  );
}

export default TestCases;
