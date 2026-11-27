import React from 'react';
import MeterStatusBadge from './MeterStatusBadge';
import './meters.css';

export default function BulbIntensity({ intensity = 0.5, status = 'normal', percentOfLimit, inactive }) {
  const glow = inactive ? 0.15 : Math.min(1, Math.max(0.1, intensity));
  const bulbClass = [
    'bulb-intensity',
    `meter-visual-${status}`,
    inactive ? 'inactive' : '',
    status === 'high' ? 'bulb-pulse' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={bulbClass}>
      <svg
        className="bulb-svg"
        viewBox="0 0 64 64"
        width="72"
        height="72"
        aria-hidden="true"
        style={{
          opacity: 0.35 + glow * 0.65,
          filter: status === 'high' ? `drop-shadow(0 0 ${8 + glow * 12}px rgba(157, 184, 56, 0.85))` : undefined,
        }}
      >
        <path
          d="M32 8c-8.8 0-16 7.2-16 16 0 5.2 2.5 9.8 6.4 12.7V44h19.2v-7.3c3.9-2.9 6.4-7.5 6.4-12.7 0-8.8-7.2-16-16-16z"
          fill="currentColor"
        />
        <rect x="22" y="46" width="20" height="6" rx="2" fill="currentColor" />
        <rect x="24" y="54" width="16" height="4" rx="1" fill="currentColor" />
      </svg>
      <MeterStatusBadge status={inactive ? 'inactive' : status} percentOfLimit={percentOfLimit} />
    </div>
  );
}
