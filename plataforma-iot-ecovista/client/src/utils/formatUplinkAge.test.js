import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getUplinkAgeState, formatUplinkAge } from './formatUplinkAge';

describe('formatUplinkAge', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-28T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns sin uplink when date is null', () => {
    expect(getUplinkAgeState(null).label).toBe('sin uplink');
    expect(getUplinkAgeState(null).tone).toBe('none');
  });

  it('formats fresh uplink in seconds', () => {
    const at = new Date('2026-06-28T11:59:30Z').toISOString();
    const state = getUplinkAgeState(at);
    expect(state.label).toBe('uplink 30 s');
    expect(state.tone).toBe('fresh');
  });

  it('formats warn uplink in minutes', () => {
    const at = new Date('2026-06-28T11:57:00Z').toISOString();
    const state = getUplinkAgeState(at);
    expect(state.label).toBe('uplink 3 min');
    expect(state.tone).toBe('warn');
  });

  it('formats stale as sin uplink with hours', () => {
    const at = new Date('2026-06-28T09:45:00Z').toISOString();
    const state = getUplinkAgeState(at);
    expect(state.label).toBe('sin uplink 2 h 15 m');
    expect(state.tone).toBe('stale');
  });

  it('formatUplinkAge delegates to getUplinkAgeState', () => {
    const at = new Date('2026-06-28T11:59:00Z').toISOString();
    expect(formatUplinkAge(at)).toBe('uplink 1 min');
  });
});
