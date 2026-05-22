import React, { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { testSuitesAPI, testCasesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useProject } from '../context/ProjectContext';
import toast from 'react-hot-toast';

function TestSuites() {
  const [suites, setSuites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editSuite, setEditSuite] = useState(null);
  const [viewSuite, setViewSuite] = useState(null);
  const [showAddCases, setShowAddCases] = useState(null);
  const [availableCases, setAvailableCases] = useState([]);
  const [selectedCaseIds, setSelectedCaseIds] = useState(new Set());
  const [form, setForm] = useState({ name: '', description: '' });
  const { permissions } = useAuth();
  const { currentProject } = useProject();
  const canManage = permissions.canManage;

  const fetchSuites = useCallback(async () => {
    if (!currentProject?.id) return;
    setLoading(true);
    try {
      const res = await testSuitesAPI.list({ projectId: currentProject.id });
      setSuites(res.data.suites);
    } catch {
      setSuites([]);
    } finally {
      setLoading(false);
    }
  }, [currentProject?.id]);

  useEffect(() => { fetchSuites(); }, [fetchSuites]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editSuite) {
        await testSuitesAPI.update(editSuite.id, form);
        toast.success('Suite updated');
      } else {
        await testSuitesAPI.create({ ...form, projectId: currentProject.id });
        toast.success('Suite created');
      }
      setShowModal(false);
      setEditSuite(null);
      setForm({ name: '', description: '' });
      fetchSuites();
    } catch {}
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this test suite?')) return;
    try {
      await testSuitesAPI.delete(id);
      toast.success('Suite deleted');
      fetchSuites();
    } catch {}
  };

  const handleViewSuite = async (suite) => {
    try {
      const res = await testSuitesAPI.getById(suite.id);
      setViewSuite(res.data);
    } catch {}
  };

  const handleExecuteSuite = async (suiteId) => {
    if (!window.confirm('Execute entire test suite?')) return;
    try {
      await testSuitesAPI.executeSuite(suiteId);
      toast.success('Suite execution started');
    } catch {}
  };

  const handleAddCases = async (suite) => {
    setShowAddCases(suite);
    try {
      const res = await testCasesAPI.list({ projectId: currentProject.id, limit: 1000 });
      setAvailableCases(res.data.testCases);
      setSelectedCaseIds(new Set());
    } catch {}
  };

  const submitAddCases = async () => {
    if (selectedCaseIds.size === 0) return toast.error('No test cases selected');
    try {
      await testSuitesAPI.addCases(showAddCases.id, { caseIds: [...selectedCaseIds] });
      toast.success(`${selectedCaseIds.size} cases added`);
      setShowAddCases(null);
      fetchSuites();
    } catch {}
  };

  const handleRemoveCase = async (suiteId, caseId) => {
    try {
      await testSuitesAPI.removeCase(suiteId, caseId);
      toast.success('Case removed from suite');
      if (viewSuite?.id === suiteId) {
        handleViewSuite(viewSuite);
      }
    } catch {}
  };

  if (!currentProject) {
    return (
      <Layout title="Test Suites">
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <span style={{ fontSize: '3rem' }}>📋</span>
          <h3 style={{ margin: '16px 0 8px' }}>No Project Selected</h3>
          <p style={{ color: 'var(--gray-500)' }}>Select a project first to view test suites.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`Test Suites - ${currentProject.name}`}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        {canManage && (
          <button className="btn btn-primary" onClick={() => { setEditSuite(null); setForm({ name: '', description: '' }); setShowModal(true); }}>
            + New Suite
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-spinner"><div className="spinner" /></div>
      ) : suites.length === 0 ? (
        <div className="empty-state">
          <div>📋</div>
          <h3>No Test Suites</h3>
          <p>Organize test cases into suites.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' }}>
          {suites.map((suite) => (
            <div key={suite.id} className="card">
              <div className="card-header">
                <div className="card-title">{suite.name}</div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {permissions.canExecute && (
                    <button className="btn btn-sm btn-success" onClick={() => handleExecuteSuite(suite.id)}>▶️ Run</button>
                  )}
                  {canManage && (
                    <>
                      <button className="btn btn-sm btn-ghost" onClick={() => { setEditSuite(suite); setForm({ name: suite.name, description: suite.description || '' }); setShowModal(true); }}>✏️</button>
                      <button className="btn btn-sm btn-ghost" onClick={() => handleDelete(suite.id)}>🗑️</button>
                    </>
                  )}
                </div>
              </div>
              {suite.description && <p style={{ fontSize: '0.85rem', color: 'var(--gray-500)', marginBottom: 12 }}>{suite.description}</p>}
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: '0.85rem', color: 'var(--gray-500)' }}>
                <span>{suite._count?.suiteCases || 0} test cases</span>
                <span>•</span>
                <span>by {suite.creator?.name}</span>
              </div>
              <div style={{ marginTop: 12, display: 'flex', gap: 6 }}>
                <button className="btn btn-sm btn-secondary" onClick={() => handleViewSuite(suite)}>View Details</button>
                {canManage && <button className="btn btn-sm btn-secondary" onClick={() => handleAddCases(suite)}>+ Add Cases</button>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setEditSuite(null); }}
        title={editSuite ? 'Edit Suite' : 'Create Suite'}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setShowModal(false); setEditSuite(null); }}>Cancel</button>
            <button className="btn btn-primary" onClick={handleSave}>{editSuite ? 'Update' : 'Create'}</button>
          </>
        }
      >
        <div className="form-group">
          <label>Name *</label>
          <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </div>
      </Modal>

      {/* View Suite Modal */}
      <Modal
        isOpen={!!viewSuite}
        onClose={() => setViewSuite(null)}
        title={viewSuite?.name || 'Suite Details'}
        footer={<button className="btn btn-secondary" onClick={() => setViewSuite(null)}>Close</button>}
      >
        {viewSuite && (
          <div>
            {viewSuite.description && <p style={{ color: 'var(--gray-500)', marginBottom: 16 }}>{viewSuite.description}</p>}
            <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: 8 }}>Test Cases ({viewSuite.suiteCases?.length || 0})</strong>
            {viewSuite.suiteCases?.length === 0 ? (
              <p style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>No test cases in this suite.</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Priority</th>
                      <th>Type</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewSuite.suiteCases?.map((sc) => (
                      <tr key={sc.id}>
                        <td>{sc.testCase?.title}</td>
                        <td>
                          <span className={`badge badge-${sc.testCase?.priority === 'Critical' ? 'critical' : sc.testCase?.priority === 'High' ? 'danger' : sc.testCase?.priority === 'Medium' ? 'warning' : 'info'}`}>
                            {sc.testCase?.priority}
                          </span>
                        </td>
                        <td><span className="badge badge-gray">{sc.testCase?.type}</span></td>
                        <td>
                          {canManage && (
                            <button className="btn btn-sm btn-ghost" onClick={() => handleRemoveCase(viewSuite.id, sc.caseId)}>✕</button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add Cases Modal */}
      <Modal
        isOpen={!!showAddCases}
        onClose={() => setShowAddCases(null)}
        title={`Add Cases to ${showAddCases?.name || ''}`}
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAddCases(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={submitAddCases}>Add Selected ({selectedCaseIds.size})</button>
          </>
        }
      >
        {availableCases.length === 0 ? (
          <p style={{ color: 'var(--gray-500)' }}>No test cases available.</p>
        ) : (
          <div style={{ maxHeight: 400, overflowY: 'auto' }}>
            {availableCases.map((tc) => (
              <label key={tc.id} className="checkbox-wrapper" style={{ padding: '6px 0', borderBottom: '1px solid var(--gray-100)' }}>
                <input
                  type="checkbox"
                  checked={selectedCaseIds.has(tc.id)}
                  onChange={() => {
                    setSelectedCaseIds((prev) => {
                      const next = new Set(prev);
                      next.has(tc.id) ? next.delete(tc.id) : next.add(tc.id);
                      return next;
                    });
                  }}
                />
                <div>
                  <div style={{ fontSize: '0.9rem' }}>{tc.title}</div>
                  <div style={{ display: 'flex', gap: 4, marginTop: 2 }}>
                    <span className={`badge badge-${tc.priority === 'Critical' ? 'critical' : tc.priority === 'High' ? 'danger' : tc.priority === 'Medium' ? 'warning' : 'info'}`} style={{ fontSize: '0.65rem' }}>{tc.priority}</span>
                    <span className="badge badge-gray" style={{ fontSize: '0.65rem' }}>{tc.type}</span>
                  </div>
                </div>
              </label>
            ))}
          </div>
        )}
      </Modal>
    </Layout>
  );
}

export default TestSuites;
