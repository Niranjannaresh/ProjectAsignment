import React, { useState, useEffect, useCallback } from 'react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { testExecutionsAPI, testCasesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useProject } from '../context/ProjectContext';
import toast from 'react-hot-toast';

const STATUSES = ['Pass', 'Fail', 'Blocked', 'Skipped'];

function Executions() {
  const [executions, setExecutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [viewExec, setViewExec] = useState(null);
  const [showAssign, setShowAssign] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [form, setForm] = useState({ testCaseId: '', status: 'Pass', comment: '', defectId: '' });
  const [assignForm, setAssignForm] = useState({ testCaseId: '', userId: '', projectId: '' });
  const [testCases, setTestCases] = useState([]);
  const { permissions, user } = useAuth();
  const { currentProject } = useProject();
  const canExecute = permissions.canExecute;

  const fetchExecutions = useCallback(async () => {
    if (!currentProject?.id) return;
    setLoading(true);
    try {
      const res = await testExecutionsAPI.list({ page, limit: 20, projectId: currentProject.id });
      setExecutions(res.data.executions);
      setPagination(res.data.pagination);
    } catch {
      setExecutions([]);
    } finally {
      setLoading(false);
    }
  }, [page, currentProject?.id]);

  useEffect(() => { fetchExecutions(); }, [fetchExecutions]);

  const [loadingTestCases, setLoadingTestCases] = useState(false);

  const openExecute = async () => {
    setShowModal(true);
    setLoadingTestCases(true);
    try {
      const res = await testCasesAPI.list({ projectId: currentProject.id, limit: 1000 });
      setTestCases(res.data.testCases);
    } catch {
      setTestCases([]);
    } finally {
      setLoadingTestCases(false);
    }
    setForm({ testCaseId: '', status: 'Pass', comment: '', defectId: '' });
  };

  const handleExecute = async (e) => {
    e.preventDefault();
    if (!form.testCaseId) return toast.error('Please select a test case');
    try {
      await testExecutionsAPI.execute(form);
      toast.success('Execution recorded');
      setShowModal(false);
      fetchExecutions();
    } catch {}
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    try {
      await testExecutionsAPI.assignTester({ ...assignForm, projectId: currentProject.id });
      toast.success('Tester assigned');
      setShowAssign(false);
    } catch {}
  };

  const getStatusBadge = (status) => {
    const map = { Pass: 'success', Fail: 'danger', Blocked: 'warning', Skipped: 'gray', Pending: 'info' };
    return `badge-${map[status] || 'gray'}`;
  };

  if (!currentProject) {
    return (
      <Layout title="Executions">
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <span style={{ fontSize: '3rem' }}>▶️</span>
          <h3 style={{ margin: '16px 0 8px' }}>No Project Selected</h3>
          <p style={{ color: 'var(--gray-500)' }}>Select a project to view executions.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title={`Executions - ${currentProject.name}`}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, justifyContent: 'flex-end' }}>
        {canExecute && <button className="btn btn-primary" onClick={openExecute}>+ New Execution</button>}
        {permissions.canManage && <button className="btn btn-secondary" onClick={() => { setAssignForm({ testCaseId: '', userId: '', projectId: currentProject.id }); setShowAssign(true); }}>Assign Tester</button>}
      </div>

      {loading ? (
        <div className="loading-spinner"><div className="spinner" /></div>
      ) : executions.length === 0 ? (
        <div className="empty-state">
          <div>▶️</div>
          <h3>No Executions Yet</h3>
          <p>Execute a test case to record results.</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Test Case</th>
                  <th>Status</th>
                  <th>Executed By</th>
                  <th>Comment</th>
                  <th>Defect</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {executions.map((exec) => (
                  <tr key={exec.id}>
                    <td><strong>{exec.testCase?.title}</strong></td>
                    <td>
                      <span className={`badge ${getStatusBadge(exec.status)}`}>{exec.status}</span>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>{exec.executedByUser?.name}</td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--gray-500)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {exec.comment || '-'}
                    </td>
                    <td>
                      {exec.defectId ? <span className="badge badge-danger">{exec.defectId}</span> : '-'}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>
                      {new Date(exec.executedAt).toLocaleDateString()}
                    </td>
                    <td>
                      <button className="btn btn-sm btn-ghost" onClick={() => setViewExec(exec)}>👁️</button>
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

      {/* Execute Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Execute Test Case"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleExecute}>Record</button>
          </>
        }
      >
        <div className="form-group">
          <label>Test Case *</label>
          <select className="form-control" value={form.testCaseId} onChange={(e) => setForm({ ...form, testCaseId: e.target.value })} disabled={loadingTestCases}>
            <option value="">{loadingTestCases ? 'Loading test cases...' : 'Select test case...'}</option>
            {testCases.map((tc) => (
              <option key={tc.id} value={tc.id}>{tc.title}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Status *</label>
          <select className="form-control" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Comment</label>
          <textarea className="form-control" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} placeholder="Execution notes..." />
        </div>
        <div className="form-group">
          <label>Defect ID (if failed)</label>
          <input className="form-control" value={form.defectId} onChange={(e) => setForm({ ...form, defectId: e.target.value })} placeholder="BUG-101" />
        </div>
      </Modal>

      {/* View Execution Modal */}
      <Modal
        isOpen={!!viewExec}
        onClose={() => setViewExec(null)}
        title="Execution Details"
        footer={<button className="btn btn-secondary" onClick={() => setViewExec(null)}>Close</button>}
      >
        {viewExec && (
          <div>
            <div style={{ display: 'grid', gap: 12 }}>
              <div><strong>Test Case:</strong> {viewExec.testCase?.title}</div>
              <div>
                <strong>Status:</strong>{' '}
                <span className={`badge ${getStatusBadge(viewExec.status)}`}>{viewExec.status}</span>
              </div>
              <div><strong>Executed By:</strong> {viewExec.executedByUser?.name}</div>
              <div><strong>Date:</strong> {new Date(viewExec.executedAt).toLocaleString()}</div>
              {viewExec.comment && <div><strong>Comment:</strong> {viewExec.comment}</div>}
              {viewExec.defectId && <div><strong>Defect:</strong> <span className="badge badge-danger">{viewExec.defectId}</span></div>}
              {viewExec.attachment && <div><strong>Attachment:</strong> {viewExec.attachment}</div>}
            </div>
          </div>
        )}
      </Modal>

      {/* Assign Tester Modal */}
      <Modal
        isOpen={showAssign}
        onClose={() => setShowAssign(false)}
        title="Assign Tester"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => setShowAssign(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleAssign}>Assign</button>
          </>
        }
      >
        <p style={{ color: 'var(--gray-500)', marginBottom: 16, fontSize: '0.9rem' }}>
          Assign a tester to a test case (requires users API integration).
        </p>
        <div className="form-group">
          <label>Test Case ID</label>
          <input type="number" className="form-control" value={assignForm.testCaseId} onChange={(e) => setAssignForm({ ...assignForm, testCaseId: e.target.value })} />
        </div>
        <div className="form-group">
          <label>User ID</label>
          <input type="number" className="form-control" value={assignForm.userId} onChange={(e) => setAssignForm({ ...assignForm, userId: e.target.value })} />
        </div>
      </Modal>
    </Layout>
  );
}

export default Executions;
