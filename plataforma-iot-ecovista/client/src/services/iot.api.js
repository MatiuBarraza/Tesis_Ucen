import apiClient from './apiClient';

export async function getLoraHealth() {
  const { data } = await apiClient.get('/api/lora/health');
  return data;
}

export async function getLoraInventory() {
  const { data } = await apiClient.get('/api/lora/inventory');
  return data;
}
