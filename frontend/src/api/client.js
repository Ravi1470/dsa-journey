import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('dsa_journey_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
      localStorage.removeItem('dsa_journey_token');
      localStorage.removeItem('dsa_journey_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (data) => api.put('/auth/profile', data).then((r) => r.data),
  updatePassword: (data) => api.put('/auth/password', data).then((r) => r.data)
};

export const topicsApi = {
  list: () => api.get('/topics').then((r) => r.data),
  detail: (id) => api.get(`/topics/${id}`).then((r) => r.data),
  questions: (id) => api.get(`/topics/${id}/questions`).then((r) => r.data),
  completeAll: (id) => api.post(`/topics/${id}/complete-all`).then((r) => r.data),
  reset: (id) => api.post(`/topics/${id}/reset`).then((r) => r.data)
};

export const questionsApi = {
  list: (params) => api.get('/questions', { params }).then((r) => r.data),
  get: (id) => api.get(`/questions/${id}`).then((r) => r.data),
  search: (q) => api.get('/questions/search', { params: { q } }).then((r) => r.data)
};

export const progressApi = {
  list: () => api.get('/progress').then((r) => r.data),
  update: (questionId, data) => api.put(`/progress/${questionId}`, data).then((r) => r.data),
  summary: () => api.get('/progress/summary').then((r) => r.data),
  exportCsv: () => api.get('/progress/export/csv', { responseType: 'blob' }).then((r) => r.data),
  exportJson: () => api.get('/progress/export/json').then((r) => r.data),
  importJson: (file) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/progress/import/json', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then((r) => r.data);
  }
};

export const revisionApi = {
  list: () => api.get('/revision').then((r) => r.data),
  mark: (questionId, data = {}) => api.post(`/revision/${questionId}`, data).then((r) => r.data),
  update: (questionId, data = {}) => api.put(`/revision/${questionId}`, data).then((r) => r.data),
  remove: (questionId) => api.delete(`/revision/${questionId}`).then((r) => r.data)
};

export const plannerApi = {
  get: () => api.get('/planner').then((r) => r.data),
  saveGoals: (data) => api.put('/planner/goals', data).then((r) => r.data)
};

export const analyticsApi = {
  dashboard: () => api.get('/analytics/dashboard').then((r) => r.data),
  topics: () => api.get('/analytics/topics').then((r) => r.data),
  activity: () => api.get('/analytics/activity').then((r) => r.data)
};

export const datasetApi = {
  report: () => api.get('/dataset/report').then((r) => r.data),
  importDataset: (file) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/dataset/import', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then((r) => r.data);
  }
};
