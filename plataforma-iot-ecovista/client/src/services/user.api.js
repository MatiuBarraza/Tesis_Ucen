import apiClient from './apiClient';

export async function getProfile() {
  const { data } = await apiClient.get('/api/user/profile');
  return data;
}

export async function updateProfile(payload) {
  const { data } = await apiClient.put('/api/user/profile', payload);
  return data;
}

export async function changePassword(payload) {
  const { data } = await apiClient.put('/api/user/password', payload);
  return data;
}

export async function updateAvatar({ avatar }) {
  const { data } = await apiClient.put('/api/user/avatar', { avatar });
  return data;
}
