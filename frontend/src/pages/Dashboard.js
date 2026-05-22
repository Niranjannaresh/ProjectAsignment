import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  BarChart, Bar,
} from 'recharts';
import Layout from '../components/Layout';
import { analyticsAPI } from '../services/api';
import { useProject } from '../context/ProjectContext';

const COLORS = {
  Pass: '#22c55e',
  Fail: '#ef4444',
  Blocked: '#f59e0b',
  Skipped: '#6b7280',
  Pending: '#3b82f6',
};

const PRIORITY_COLORS = {
  Low: '#6b7280',
  Medium: '#3b82f6',
  High: '#f59e0b',
  Critical: '#ef4444',
};

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { currentProject } = useProject();

  const fetchData = useCallback(async () => {
    if (!currentProject?.id) return;
    setLoading(true);
    try {
      const res = await analyticsAPI.getDashboard({ projectId: currentProject.id });
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [currentProject?.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const statusData = useMemo(() => {
    if (!data?.statusDistribution) return [];
    return Object.entries(data.statusDistribution).map(([name, value]) => ({ name, value }));
  }, [data]);

  const priorityData = useMemo(() => {
    if (!data?.priorityDistribution) return [];
    return Object.entries(data.priorityDistribution).map(([name, value]) => ({ name, value }));
  }, [data]);

  const barData = useMemo(() => {
    if (!data?.priorityDistribution) return [];
    const priorities = ['Low', 'Medium', 'High', 'Critical'];
    return priorities.map((p) => ({
      name: p,
      count: data.priorityDistribution[p] || 0,
      fill: PRIORITY_COLORS[p],
    }));
  }, [data]);

  if (!currentProject) {
    return (
      <Layout title="Dashboard">
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <span style={{ fontSize: '3rem' }}>📊</span>
          <h3 style={{ margin: '16px 0 8px' }}>No Project Selected</h3>
          <p style={{ color: 'var(--gray-500)' }}>Please go to Projects and select a project to view analytics.</p>
        </div>
      </Layout>
    );
  }

  if (loading) {
    return (
      <Layout title="Dashboard">
        <div className="loading-spinner"><div className="spinner" /></div>
      </Layout>
    );
  }

  const summary = data?.summary || {};

  return (
    <Layout title={`Dashboard - ${currentProject.name}`}>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Test Cases</div>
          <div className="stat-value purple">{summary.totalTestCases || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Executions</div>
          <div className="stat-value blue">{summary.totalExecutions || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Passed</div>
          <div className="stat-value green">{summary.Pass || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Failed</div>
          <div className="stat-value red">{summary.Fail || 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pass Rate</div>
          <div className="stat-value green">{summary.passRate || 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Coverage</div>
          <div className="stat-value blue">{summary.coverage || 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Defect Density</div>
          <div className="stat-value red">{summary.defectDensity || 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Blocked</div>
          <div className="stat-value yellow">{summary.Blocked || 0}</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="chart-container">
          <div className="chart-title">Test Status Distribution</div>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={3}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={COLORS[entry.name] || '#6b7280'} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container">
          <div className="chart-title">Priority Distribution</div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={priorityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-200)" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" name="Test Cases" radius={[4, 4, 0, 0]}>
                {priorityData.map((entry) => (
                  <Cell key={entry.name} fill={PRIORITY_COLORS[entry.name] || '#6b7280'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Line Chart - Execution Trends Over Time */}
      {data?.executionTrend && data.executionTrend.length > 0 && (
        <div className="chart-container">
          <div className="chart-title">Test Execution Trends Over Time</div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.executionTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-200)" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="total" stroke="#6366f1" name="Total Executions" strokeWidth={2} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="passed" stroke="#22c55e" name="Passed" strokeWidth={2} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="failed" stroke="#ef4444" name="Failed" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="chart-container">
        <div className="chart-title">Test Cases by Priority</div>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={barData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-200)" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="count" name="Test Cases" radius={[4, 4, 0, 0]}>
              {barData.map((entry, idx) => (
                <Cell key={idx} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {data?.testerProgress && data.testerProgress.length > 0 && (
        <div className="chart-container">
          <div className="chart-title">Test Execution Progress by Tester</div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.testerProgress} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="var(--gray-200)" />
              <XAxis type="number" />
              <YAxis type="category" dataKey="name" width={150} />
              <Tooltip />
              <Bar dataKey="executions" fill="#6366f1" name="Executions" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {data?.recentExecutions && data.recentExecutions.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">Recent Executions</div>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Test Case</th>
                  <th>Status</th>
                  <th>Executed By</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recentExecutions.slice(0, 10).map((exec) => (
                  <tr key={exec.id}>
                    <td>{exec.testCase?.title}</td>
                    <td>
                      <span className={`badge badge-${exec.status === 'Pass' ? 'success' : exec.status === 'Fail' ? 'danger' : exec.status === 'Blocked' ? 'warning' : 'info'}`}>
                        {exec.status}
                      </span>
                    </td>
                    <td>{exec.executedByUser?.name}</td>
                    <td style={{ color: 'var(--gray-500)', fontSize: '0.85rem' }}>
                      {new Date(exec.executedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Layout>
  );
}

export default Dashboard;
