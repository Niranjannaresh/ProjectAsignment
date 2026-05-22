import axios from 'axios';
import toast from 'react-hot-toast';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || 'Something went wrong';

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }

    if (error.response?.status !== 401) {
      toast.error(message);
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// Projects API
export const projectsAPI = {
  list: (params) => api.get('/projects', { params }),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
  addMember: (id, data) => api.post(`/projects/${id}/members`, data),
  removeMember: (id, userId) => api.delete(`/projects/${id}/members/${userId}`),
  updateMemberRole: (id, userId, data) => api.put(`/projects/${id}/members/${userId}`, data),
};

// Test Cases API
export const testCasesAPI = {
  list: (params) => api.get('/testcases', { params }),
  getById: (id) => api.get(`/testcases/${id}`),
  create: (data) => api.post('/testcases', data),
  update: (id, data) => api.put(`/testcases/${id}`, data),
  delete: (id) => api.delete(`/testcases/${id}`),
  bulkDelete: (data) => api.post('/testcases/bulk/delete', data),
  bulkUpdatePriority: (data) => api.post('/testcases/bulk/priority', data),
  bulkAssignSuite: (data) => api.post('/testcases/bulk/suite', data),
};

// Test Suites API
export const testSuitesAPI = {
  list: (params) => api.get('/testsuites', { params }),
  getById: (id) => api.get(`/testsuites/${id}`),
  create: (data) => api.post('/testsuites', data),
  update: (id, data) => api.put(`/testsuites/${id}`, data),
  delete: (id) => api.delete(`/testsuites/${id}`),
  addCases: (id, data) => api.post(`/testsuites/${id}/cases`, data),
  removeCase: (id, caseId) => api.delete(`/testsuites/${id}/cases/${caseId}`),
  executeSuite: (id) => api.post(`/testsuites/${id}/execute`),
};

// Test Executions API
export const testExecutionsAPI = {
  list: (params) => api.get('/testexecutions', { params }),
  getById: (id) => api.get(`/testexecutions/${id}`),
  execute: (data) => api.post('/testexecutions', data),
  assignTester: (data) => api.post('/testexecutions/assign', data),
  getAssignments: (params) => api.get('/testexecutions/assignments/list', { params }),
  uploadAttachment: (id, formData) => api.post(`/testexecutions/${id}/attachment`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
};

// Users API
export const usersAPI = {
  list: (params) => api.get('/users', { params }),
  create: (data) => api.post('/users', data),
  updateRole: (id, data) => api.put(`/users/${id}/role`, data),
  toggleActive: (id) => api.put(`/users/${id}/toggle-active`),
};

// Analytics API
export const analyticsAPI = {
  getDashboard: (params) => api.get('/analytics/dashboard', { params }),
};

export default api;
