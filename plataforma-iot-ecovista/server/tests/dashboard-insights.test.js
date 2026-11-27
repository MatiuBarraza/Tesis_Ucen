const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildInsightsFromDeltas } = require('../services/dashboard-insights.service');

test('buildInsightsFromDeltas detects electricity spike', () => {
  const insights = buildInsightsFromDeltas({ electricity: 15, water: 2 });
  assert.ok(insights.some((t) => t.includes('eléctrico')));
});

test('buildInsightsFromDeltas moderate when small change', () => {
  const insights = buildInsightsFromDeltas({ electricity: 3, water: -2 });
  assert.ok(insights.some((t) => t.includes('moderada')));
});
