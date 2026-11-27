import apiClient from './apiClient';

export async function login({ username, password }) {
  const { data } = await apiClient.post('/api/auth/login', { username, password });
  return data;
}

export async function forgotPassword({ email }) {
  const { data } = await apiClient.post('/api/auth/forgot-password', { email });
  return data;
}

export async function resetPassword({ token, newPassword }) {
  const { data } = await apiClient.post('/api/auth/reset-password', { token, newPassword });
  return data;
}
