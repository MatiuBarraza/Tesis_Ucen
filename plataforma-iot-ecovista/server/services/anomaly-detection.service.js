/**
 * Anomaly detection via z-score and IQR
 */
function zScoreAnomalies(values, threshold = 2.5) {
  if (!values.length) return [];
  const nums = values.map(Number).filter((n) => Number.isFinite(n));
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length;
  const std = Math.sqrt(variance) || 1;
  return nums
    .map((v, i) => ({ index: i, value: v, zScore: (v - mean) / std }))
    .filter((x) => Math.abs(x.zScore) >= threshold);
}

function iqrAnomalies(values, multiplier = 1.5) {
  if (!values.length) return [];
  const sorted = [...values].map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lower = q1 - multiplier * iqr;
  const upper = q3 + multiplier * iqr;
  return sorted
    .map((v, i) => ({ index: i, value: v }))
    .filter((x) => x.value < lower || x.value > upper);
}

async function detectConsumptionAnomalies(readings) {
  const values = readings.map((r) => r.value);
  const zAnomalies = zScoreAnomalies(values);
  const iqr = iqrAnomalies(values);
  return {
    zScore: zAnomalies,
    iqr,
    isAnomalous: zAnomalies.length > 0 || iqr.length > 0,
    latest: readings[readings.length - 1] || null,
  };
}

module.exports = { zScoreAnomalies, iqrAnomalies, detectConsumptionAnomalies };
