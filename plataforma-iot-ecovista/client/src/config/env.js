/**
 * Vite environment helpers (replaces CRA process.env.REACT_APP_*)
 */
export function getEnv(key, fallback = '') {
  const viteKey = key.startsWith('VITE_') ? key : `VITE_${key.replace(/^REACT_APP_/, '')}`;
  const value = import.meta.env[viteKey];
  return value !== undefined && value !== '' ? value : fallback;
}

export function getEnvNumber(key, fallback) {
  const raw = getEnv(key, String(fallback));
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}
