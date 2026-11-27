import React from 'react';

const DEFAULT_RANGES = [
  { key: '24h', label: '24 h' },
  { key: '7d', label: '7 días' },
  { key: '30d', label: '30 días' },
  { key: 'custom', label: 'Personalizado' },
];

export default function TimeRangePicker({ value, onChange, ranges = DEFAULT_RANGES, className = '' }) {
  return (
    <div className={`time-range-picker ${className}`.trim()} role="group" aria-label="Rango temporal">
      {ranges.map((r) => (
        <button
          key={r.key}
          type="button"
          className={`time-range-btn ${value === r.key ? 'active' : ''}`}
          onClick={() => onChange(r.key)}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

/** Compute ISO date range from preset key */
export function getDateRangeFromPreset(preset) {
  const to = new Date();
  const from = new Date();
  if (preset === '24h') {
    from.setDate(from.getDate() - 1);
  } else if (preset === '7d') {
    from.setDate(from.getDate() - 7);
  } else if (preset === '30d') {
    from.setDate(from.getDate() - 30);
  } else {
    from.setDate(from.getDate() - 7);
  }
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}
