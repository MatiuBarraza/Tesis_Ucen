/**
 * EcoVista · Formatters
 * Sistema: .interface-design/system.md v2.0
 *
 * Reglas:
 * - Todo número ≥ 1000 lleva separador (es-CL)
 * - Unidad pegada con thin space (\u2009) y un punto más chica
 * - Edad relativa de uplinks ("hace 47 s", "hace 2 h 14 m")
 */

const numberFormatters = {
  default: new Intl.NumberFormat('es-CL'),
  compact: new Intl.NumberFormat('es-CL', { notation: 'compact', maximumFractionDigits: 1 }),
};

/**
 * Formatea un número con separador es-CL.
 * @param {number|null|undefined} value
 * @param {object} [opts]
 * @param {number} [opts.decimals]
 * @param {boolean} [opts.compact] — usa notación compacta (1.2k, 3.4M)
 * @param {string} [opts.fallback='—']
 * @returns {string}
 */
export function formatNumber(value, { decimals, compact = false, fallback = '—' } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return fallback;
  if (compact) return numberFormatters.compact.format(value);
  if (typeof decimals === 'number') {
    return new Intl.NumberFormat('es-CL', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  }
  return numberFormatters.default.format(value);
}

/**
 * Formatea valor + unidad con thin space pegado.
 * @param {number|null|undefined} value
 * @param {string} unit
 * @param {object} [opts] - mismas opciones que formatNumber
 * @returns {string}  Ej: "1.234,5 kWh" (es-CL) o "—" si null
 */
export function formatValueUnit(value, unit, opts = {}) {
  const str = formatNumber(value, opts);
  if (str === (opts.fallback ?? '—')) return str;
  return `${str}\u2009${unit}`;
}

/**
 * Formatea porcentaje. Acepta 0–1 (fraction) o 0–100 (ya escalado) según opt.
 * @param {number|null|undefined} value
 * @param {object} [opts]
 * @param {boolean} [opts.isFraction=false]
 * @param {number} [opts.decimals=1]
 * @param {boolean} [opts.withSign=false] — prepende +/-
 */
export function formatPercent(value, { isFraction = false, decimals = 1, withSign = false } = {}) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const pct = isFraction ? value * 100 : value;
  const sign = withSign && pct > 0 ? '+' : '';
  return `${sign}${formatNumber(pct, { decimals })} %`;
}

/**
 * Formatea edad relativa breve.
 * @param {Date|string|number|null} date
 * @returns {string}  "ahora", "hace 47 s", "hace 12 m", "hace 3 h 24 m", "hace 2 d"
 */
export function formatAge(date) {
  if (!date) return '—';
  const ts = date instanceof Date ? date.getTime() : new Date(date).getTime();
  if (!Number.isFinite(ts)) return '—';
  const diffMs = Date.now() - ts;
  if (diffMs < 0) return 'futuro';
  const sec = Math.floor(diffMs / 1000);
  if (sec < 5) return 'ahora';
  if (sec < 60) return `hace ${sec} s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `hace ${min} m`;
  const hr = Math.floor(min / 60);
  const remMin = min % 60;
  if (hr < 24) return remMin > 0 ? `hace ${hr} h ${remMin} m` : `hace ${hr} h`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `hace ${day} d`;
  return new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: 'short' }).format(new Date(ts));
}

/**
 * Formatea fecha corta.
 */
export function formatDate(date, opts = {}) {
  if (!date) return '—';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...opts,
  }).format(d);
}

/**
 * Formatea fecha + hora.
 */
export function formatDateTime(date) {
  if (!date) return '—';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/**
 * Trunca un string con ellipsis si supera el largo.
 */
export function truncate(str, max = 32) {
  if (!str || str.length <= max) return str || '';
  return str.slice(0, max - 1) + '…';
}

/**
 * Hash corto de un DevEUI o ID (primeros 4 + últimos 4).
 */
export function shortId(id) {
  if (!id) return '—';
  const s = String(id);
  if (s.length <= 10) return s;
  return `${s.slice(0, 4)}…${s.slice(-4)}`;
}
