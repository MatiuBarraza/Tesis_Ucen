import { describe, test, expect } from 'vitest';
import { computeMeterLevel } from './meterLevel';

describe('meterLevel', () => {
  test('computeMeterLevel high when above 80%', () => {
    const r = computeMeterLevel(90, 100);
    expect(r.status).toBe('high');
    expect(r.level).toBe(90);
  });

  test('computeMeterLevel low when below 40%', () => {
    const r = computeMeterLevel(30, 100);
    expect(r.status).toBe('low');
  });
});
