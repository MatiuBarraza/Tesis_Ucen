import apiClient from './apiClient';

export async function getDefaultLayout() {
  const { data } = await apiClient.get('/api/personalization/layout/default');
  return data;
}

export async function saveDefaultLayout(payload) {
  const { data } = await apiClient.put('/api/personalization/layout/default', payload);
  return data;
}
