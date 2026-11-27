/**
 * Calcula nivel relativo de consumo (0–100) y estado para widgets didácticos.
 */
export function avgFromReadings(readings, field) {
  if (!readings?.length) return null;
  const nums = readings
    .map((r) => {
      const v = r[field];
      if (v == null || v === '') return NaN;
      return parseFloat(v);
    })
    .filter((n) => Number.isFinite(n));
  if (!nums.length) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

/** Promedio de consumo diario (suma por fecha / n.º de días). */
export function avgDailyFromReadings(readings, field) {
  if (!readings?.length) return null;
  const byDay = new Map();
  for (const r of readings) {
    const v = r[field] == null || r[field] === '' ? NaN : parseFloat(r[field]);
    if (!Number.isFinite(v)) continue;
    const day = r.date || (r.timestamp ? String(r.timestamp).slice(0, 10) : null);
    if (!day) continue;
    byDay.set(day, (byDay.get(day) || 0) + v);
  }
  if (byDay.size === 0) return null;
  let sum = 0;
  byDay.forEach((total) => {
    sum += total;
  });
  return sum / byDay.size;
}

export function resolveMeterReference({ thresholdLimit, readingsAvg, baselineProrated }) {
  if (thresholdLimit != null && thresholdLimit > 0) return thresholdLimit;
  if (readingsAvg != null && readingsAvg > 0) return readingsAvg;
  if (baselineProrated != null && baselineProrated > 0) return baselineProrated;
  return null;
}

export function computeMeterLevel(current, reference) {
  if (current == null || !Number.isFinite(current)) {
    return { level: 0, status: 'inactive', percentOfLimit: null };
  }
  if (!reference || reference <= 0) {
    return { level: 50, status: 'normal', percentOfLimit: null };
  }
  const percentOfLimit = (current / reference) * 100;
  const level = Math.min(100, Math.max(0, percentOfLimit));
  let status = 'normal';
  if (level > 80) status = 'high';
  else if (level < 40) status = 'low';
  return {
    level,
    status,
    percentOfLimit: Math.round(percentOfLimit * 10) / 10,
  };
}

export function thresholdForSensor(thresholds, sensorType) {
  if (!thresholds?.length) return null;
  const match = thresholds.find(
    (t) =>
      t.is_active !== false &&
      (t.sensor_type === sensorType ||
        (sensorType === 'electricity' && t.sensor_type === 'electricity') ||
        (sensorType === 'water_gray' && (t.sensor_type === 'water_gray' || t.sensor_type === 'water')))
  );
  if (!match?.value_limit) return null;
  const limit = parseFloat(match.value_limit);
  if (!Number.isFinite(limit) || limit <= 0) return null;
  // Umbrales de agua suelen estar en L; la tarjeta muestra m³
  if (sensorType === 'water_gray' || sensorType === 'water') {
    const unit = String(match.unit || '').toLowerCase();
    if (unit === 'l' || unit === 'litros' || unit === 'lt' || unit === '') {
      return limit / 1000;
    }
  }
  return limit;
}
