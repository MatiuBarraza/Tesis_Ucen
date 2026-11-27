import apiClient from './apiClient';

export async function searchFaq({ q }) {
  const { data } = await apiClient.get('/api/faq', { params: { q } });
  return data;
}
