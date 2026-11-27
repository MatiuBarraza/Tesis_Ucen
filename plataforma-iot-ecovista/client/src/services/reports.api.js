import apiClient from './apiClient';

export async function getReports(params) {
  const { data } = await apiClient.get('/api/reports', { params });
  return data;
}

export async function getBenchmark({ days = 30 } = {}) {
  const { data } = await apiClient.get('/api/benchmark', { params: { days } });
  return data;
}

export async function exportReportPdf({ startDate, endDate }) {
  const { data } = await apiClient.get('/api/reports/pdf', {
    params: { startDate, endDate },
    responseType: 'blob',
  });
  return data;
}
