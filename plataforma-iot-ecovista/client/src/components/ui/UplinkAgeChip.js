import React, { useEffect, useState } from 'react';
import { getUplinkAgeState } from '../../utils/formatUplinkAge';

/**
 * Chip de edad de uplink — reemplaza badge tricolor (fresh / warn / stale).
 */
export default function UplinkAgeChip({
  lastUplinkAt,
  freshSeconds = 60,
  warnSeconds = 300,
  refreshIntervalMs = 1000,
  className = '',
  ...props
}) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (refreshIntervalMs <= 0) return undefined;
    const id = setInterval(() => setTick((t) => t + 1), refreshIntervalMs);
    return () => clearInterval(id);
  }, [refreshIntervalMs]);

  const { label, tone } = getUplinkAgeState(lastUplinkAt, { freshSeconds, warnSeconds });

  return (
    <span
      className={`eco-uplink-age-chip eco-uplink-age-chip--${tone} ${className}`.trim()}
      role="status"
      {...props}
    >
      {label}
    </span>
  );
}
