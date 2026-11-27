/**
 * Holt-Winters style seasonal forecasting (pure Node, no Python)
 */
function holtWintersForecast(series, { alpha = 0.3, beta = 0.1, gamma = 0.2, seasonLength = 7, horizon = 7 } = {}) {
  if (!series || series.length < seasonLength * 2) {
    return { forecast: [], confidence: 'low', method: 'holt-winters-lite' };
  }

  const values = series.map((s) => Number(s.value) || 0);
  let level = values[0];
  let trend = values[1] - values[0];
  const seasons = new Array(seasonLength).fill(1);
  for (let i = 0; i < seasonLength; i++) {
    seasons[i] = values[i] / (level || 1);
  }

  for (let i = 1; i < values.length; i++) {
    const seasonIdx = i % seasonLength;
    const prevLevel = level;
    level = alpha * (values[i] / (seasons[seasonIdx] || 1)) + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
    seasons[seasonIdx] = gamma * (values[i] / (level || 1)) + (1 - gamma) * seasons[seasonIdx];
  }

  const forecast = [];
  for (let h = 1; h <= horizon; h++) {
    const seasonIdx = (values.length + h - 1) % seasonLength;
    const predicted = (level + h * trend) * (seasons[seasonIdx] || 1);
    forecast.push({ step: h, value: Math.max(0, Math.round(predicted * 100) / 100) });
  }

  return { forecast, confidence: values.length >= seasonLength * 3 ? 'medium' : 'low', method: 'holt-winters-lite' };
}

async function forecastSensorConsumption(readings, horizon = 7) {
  const series = readings
    .slice()
    .reverse()
    .map((r) => ({ value: r.value, date: r.timestamp }));
  return holtWintersForecast(series, { horizon });
}

module.exports = { holtWintersForecast, forecastSensorConsumption };
