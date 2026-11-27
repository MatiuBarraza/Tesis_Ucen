import apiClient from './apiClient';

export async function getCarbonFootprint({ days }) {
  const { data } = await apiClient.get('/api/carbon-footprint', { params: { days } });
  return data;
}

export async function getSustainabilitySummary({ from, to }) {
  const { data } = await apiClient.get('/api/sustainability/summary', {
    params: { from, to },
  });
  return data;
}

export async function listWaterAlerts(params = {}) {
  const { data } = await apiClient.get('/api/water-alerts', { params });
  return data;
}

export async function acknowledgeWaterAlert(id) {
  const { data } = await apiClient.patch(`/api/water-alerts/${id}/acknowledge`);
  return data;
}

export async function evaluateWaterAlerts() {
  const { data } = await apiClient.post('/api/water-alerts/evaluate');
  return data;
}

export async function listRecommendations() {
  const { data } = await apiClient.get('/api/recommendations');
  return data;
}
