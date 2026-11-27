import apiClient from './apiClient';

export async function listNotifications({ limit = 25 } = {}) {
  const { data } = await apiClient.get('/api/notifications', { params: { limit } });
  return data;
}

export async function markNotificationRead(payload) {
  const { data } = await apiClient.post('/api/notifications/mark-read', payload);
  return data;
}
