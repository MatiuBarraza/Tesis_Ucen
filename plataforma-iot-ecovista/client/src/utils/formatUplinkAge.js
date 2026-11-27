/**
 * Formato de edad de uplink para UplinkAgeChip (system.md).
 * Reemplaza badges tricolor por freshness legible.
 */

function parseUplinkDate(lastUplinkAt) {
  if (lastUplinkAt == null) return null;
  const d = lastUplinkAt instanceof Date ? lastUplinkAt : new Date(lastUplinkAt);
  const ms = d.getTime();
  return Number.isNaN(ms) ? null : ms;
}

/**
 * @returns {{ label: string, tone: 'fresh'|'warn'|'stale'|'none', ageSeconds: number|null }}
 */
export function getUplinkAgeState(lastUplinkAt, options = {}) {
  const {
    freshSeconds = 60,
    warnSeconds = 300,
  } = options;

  const ms = parseUplinkDate(lastUplinkAt);
  if (ms == null) {
    return { label: 'sin uplink', tone: 'none', ageSeconds: null };
  }

  const ageSeconds = Math.max(0, Math.floor((Date.now() - ms) / 1000));

  let label;
  if (ageSeconds <= warnSeconds) {
    if (ageSeconds < 60) {
      label = `uplink ${ageSeconds} s`;
    } else {
      label = `uplink ${Math.floor(ageSeconds / 60)} min`;
    }
  } else {
    const h = Math.floor(ageSeconds / 3600);
    const m = Math.floor((ageSeconds % 3600) / 60);
    label = m > 0 ? `sin uplink ${h} h ${m} m` : `sin uplink ${h} h`;
  }

  let tone = 'stale';
  if (ageSeconds <= freshSeconds) tone = 'fresh';
  else if (ageSeconds <= warnSeconds) tone = 'warn';

  return { label, tone, ageSeconds };
}

/** Etiqueta corta para chips compactos. */
export function formatUplinkAge(lastUplinkAt, options) {
  return getUplinkAgeState(lastUplinkAt, options).label;
}
