import React from 'react';
import MeterStatusBadge from './MeterStatusBadge';
import './meters.css';

export default function WaterTankGauge({ level = 0, status = 'normal', percentOfLimit, inactive }) {
  const fill = inactive ? 0 : Math.min(100, Math.max(0, level));
  return (
    <div className={`water-tank-gauge meter-visual-${status}${inactive ? ' inactive' : ''}`}>
      <div className="water-tank-shell" aria-hidden="true">
        <div className="water-tank-fill" style={{ height: `${fill}%` }} />
        {status === 'high' && !inactive ? <div className="water-tank-waves" /> : null}
      </div>
      <MeterStatusBadge status={inactive ? 'inactive' : status} percentOfLimit={percentOfLimit} />
    </div>
  );
}
