import apiClient from './apiClient';

export async function getForecast({ type, days, horizon }) {
  const { data } = await apiClient.get('/api/analytics/forecast', {
    params: { type, days, horizon },
  });
  return data;
}

export async function getAnomalies({ type, days }) {
  const { data } = await apiClient.get('/api/analytics/anomalies', {
    params: { type, days },
  });
  return data;
}

export async function getInsights() {
  const { data } = await apiClient.get('/api/analytics/insights');
  return data;
}
