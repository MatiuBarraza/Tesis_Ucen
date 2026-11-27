export function formatMeterValue(value, hasSensor, unit) {
  if (!hasSensor) return 'No activo';
  if (value == null || Number.isNaN(Number(value))) return 'Sin lectura';
  return `${value} ${unit}`;
}

export function formatMeterChange(change, hasSensor, { vsLabel = 'vs ayer', showPlus = false } = {}) {
  if (!hasSensor || change == null || Number.isNaN(Number(change))) return null;
  const positive = change >= 0;
  const arrow = positive ? '↑' : '↓';
  const plus = showPlus && positive ? '+' : '';
  return {
    positive,
    text: `${arrow}${plus}${Math.abs(change)}% ${vsLabel}`,
  };
}

export function formatTableReading(value, hasSensor) {
  if (!hasSensor) return 'No activo';
  if (value == null || value === '') return '—';
  return value;
}
