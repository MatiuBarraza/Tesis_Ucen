const { describe, it } = require('node:test');
const assert = require('node:assert');
const { holtWintersForecast } = require('../services/forecast.service');
const { zScoreAnomalies } = require('../services/anomaly-detection.service');

describe('forecast.service', () => {
  it('returns forecast array for sufficient series', () => {
    const series = Array.from({ length: 21 }, (_, i) => ({ value: 10 + (i % 7) }));
    const result = holtWintersForecast(series, { horizon: 3 });
    assert.ok(result.forecast.length === 3);
  });
});

describe('anomaly-detection.service', () => {
  it('detects z-score outliers', () => {
    const values = [10, 11, 9, 10, 12, 10, 100];
    const anomalies = zScoreAnomalies(values, 2);
    assert.ok(anomalies.length >= 1);
  });
});
