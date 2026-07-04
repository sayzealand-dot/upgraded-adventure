import apiClient from './client';

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post('/auth/login', { email, password }),
  register: (data: any) =>
    apiClient.post('/auth/register', data),
  refresh: (refreshToken: string) =>
    apiClient.post('/auth/refresh', { refreshToken }),
  logout: (refreshToken?: string) =>
    apiClient.post('/auth/logout', { refreshToken }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiClient.post('/auth/change-password', { currentPassword, newPassword }),
  getProfile: () =>
    apiClient.get('/auth/profile'),
  getMe: () =>
    apiClient.get('/auth/me'),
};

export const incidentsApi = {
  getAll: (params?: any) => apiClient.get('/incidents', { params }),
  getById: (id: string) => apiClient.get(`/incidents/${id}`),
  create: (data: any) => apiClient.post('/incidents', data),
  update: (id: string, data: any) => apiClient.put(`/incidents/${id}`, data),
  delete: (id: string) => apiClient.delete(`/incidents/${id}`),
  verify: (id: string) => apiClient.post(`/incidents/${id}/verify`),
  getStats: () => apiClient.get('/incidents/stats'),
  getTimeline: (id: string) => apiClient.get(`/incidents/${id}/timeline`),
  addComment: (id: string, content: string) => apiClient.post(`/incidents/${id}/comments`, { content }),
};

export const alertsApi = {
  getAll: (params?: any) => apiClient.get('/alerts', { params }),
  getById: (id: string) => apiClient.get(`/alerts/${id}`),
  create: (data: any) => apiClient.post('/alerts', data),
  update: (id: string, data: any) => apiClient.put(`/alerts/${id}`, data),
  delete: (id: string) => apiClient.delete(`/alerts/${id}`),
  acknowledge: (id: string) => apiClient.post(`/alerts/${id}/acknowledge`),
  resolve: (id: string) => apiClient.post(`/alerts/${id}/resolve`),
};

export const reportsApi = {
  getAll: (params?: any) => apiClient.get('/reports', { params }),
  getById: (id: string) => apiClient.get(`/reports/${id}`),
  create: (data: any) => apiClient.post('/reports', data),
  update: (id: string, data: any) => apiClient.put(`/reports/${id}`, data),
  delete: (id: string) => apiClient.delete(`/reports/${id}`),
  generate: (id: string) => apiClient.post(`/reports/${id}/generate`),
};

export const dashboardApi = {
  getStats: () => apiClient.get('/dashboard/stats'),
  getWidgets: () => apiClient.get('/dashboard/widgets'),
  saveWidget: (data: any) => apiClient.post('/dashboard/widgets', data),
};

export const usersApi = {
  getAll: (params?: any) => apiClient.get('/users', { params }),
  getById: (id: string) => apiClient.get(`/users/${id}`),
  update: (id: string, data: any) => apiClient.put(`/users/${id}`, data),
  deactivate: (id: string) => apiClient.patch(`/users/${id}/deactivate`),
  activate: (id: string) => apiClient.patch(`/users/${id}/activate`),
};

export const notificationsApi = {
  getAll: (params?: any) => apiClient.get('/notifications', { params }),
  getUnreadCount: () => apiClient.get('/notifications/unread-count'),
  markAsRead: (id: string) => apiClient.put(`/notifications/${id}/read`),
  markAllAsRead: () => apiClient.put('/notifications/read-all'),
};

export const blogApi = {
  getAll: (params?: any) => apiClient.get('/blogs', { params }),
  getBySlug: (slug: string) => apiClient.get(`/blogs/${slug}`),
  create: (data: any) => apiClient.post('/blogs', data),
  update: (id: string, data: any) => apiClient.put(`/blogs/${id}`, data),
  delete: (id: string) => apiClient.delete(`/blogs/${id}`),
  publish: (id: string) => apiClient.post(`/blogs/${id}/publish`),
  unpublish: (id: string) => apiClient.post(`/blogs/${id}/unpublish`),
};

export const analyticsApi = {
  getOverview: () => apiClient.get('/analytics/overview'),
  getTimeline: () => apiClient.get('/analytics/timeline'),
  getRegions: () => apiClient.get('/analytics/regions'),
  getSources: () => apiClient.get('/analytics/sources'),
  getTags: () => apiClient.get('/analytics/tags'),
  getHeatmap: () => apiClient.get('/analytics/heatmap'),
};

export const searchApi = {
  search: (params: any) => apiClient.get('/search', { params }),
};

export const aiApi = {
  analyzeIncident: (incidentId: string) => apiClient.post(`/ai/analyze/${incidentId}`),
  getAnalysis: (incidentId: string) => apiClient.get(`/ai/analysis/${incidentId}`),
  getRecommendations: (incidentId: string) => apiClient.get(`/ai/recommendations/${incidentId}`),
};

export const filesApi = {
  upload: (formData: FormData) => apiClient.post('/files/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getByIncident: (incidentId: string) => apiClient.get(`/files/incident/${incidentId}`),
  delete: (id: string) => apiClient.delete(`/files/${id}`),
};

export const settingsApi = {
  getAll: (category?: string) => apiClient.get(category ? `/settings/category/${category}` : '/settings'),
  get: (key: string) => apiClient.get(`/settings/${key}`),
  update: (key: string, data: any) => apiClient.put(`/settings/${key}`, data),
};

export const sourcesApi = {
  getAll: (params?: any) => apiClient.get('/sources', { params }),
  getById: (id: string) => apiClient.get(`/sources/${id}`),
  create: (data: any) => apiClient.post('/sources', data),
  update: (id: string, data: any) => apiClient.put(`/sources/${id}`, data),
  delete: (id: string) => apiClient.delete(`/sources/${id}`),
  test: (id: string) => apiClient.post(`/sources/${id}/test`),
  collect: (id: string) => apiClient.post(`/sources/${id}/collect`),
};
