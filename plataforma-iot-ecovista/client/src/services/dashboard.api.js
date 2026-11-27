import apiClient from './apiClient';

export async function getProfessionalDashboard({ timeframe }) {
  const { data } = await apiClient.get('/api/dashboard/professional', {
    params: { timeframe },
  });
  return data;
}

export async function getSavings({ days }) {
  const { data } = await apiClient.get('/api/savings', {
    params: { days },
  });
  return data;
}
