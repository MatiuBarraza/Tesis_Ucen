/**
 * Resuelve la URL del API en tiempo de ejecución.
 * Evita el bloqueo por Private Network Access cuando el frontend se accede por IP
 * (ej: 201.214.23.112:3000) y se intentaba llamar a localhost:5000.
 */
import { getEnv } from './env';

function getApiUrl() {
  const envUrl = getEnv('API_URL', 'http://localhost:5000');
  if (typeof window === 'undefined') return envUrl;
  const host = window.location.hostname;
  if (host !== 'localhost' && host !== '127.0.0.1') {
    return `${window.location.protocol}//${host}:5000`;
  }
  return envUrl;
}

export const API_URL = getApiUrl();
