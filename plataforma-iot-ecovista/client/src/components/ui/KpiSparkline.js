import React, { useMemo } from 'react';

/**
 * Mini sparkline SVG para widgets KPI.
 * @param {number[]} data
 * @param {string} [color] — stroke color (CSS value)
 * @param {number} [height=36]
 * @param {number} [width=120]
 */
export default function KpiSparkline({
  data = [],
  color = 'var(--brand-500)',
  height = 36,
  width = 120,
  className = '',
}) {
  const path = useMemo(() => {
    const points = data.filter((v) => typeof v === 'number' && Number.isFinite(v));
    if (points.length < 2) return null;
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    const pad = 2;
    const innerW = width - pad * 2;
    const innerH = height - pad * 2;
    const coords = points.map((v, i) => {
      const x = pad + (i / (points.length - 1)) * innerW;
      const y = pad + innerH - ((v - min) / range) * innerH;
      return `${x},${y}`;
    });
    return `M ${coords.join(' L ')}`;
  }, [data, height, width]);

  if (!path) {
    return (
      <svg
        className={`ev-kpi-sparkline ev-kpi-sparkline--empty ${className}`.trim()}
        width={width}
        height={height}
        aria-hidden
      >
        <line
          x1={4}
          y1={height / 2}
          x2={width - 4}
          y2={height / 2}
          stroke="var(--border-subtle)"
          strokeWidth={1}
          strokeDasharray="3 3"
        />
      </svg>
    );
  }

  return (
    <svg
      className={`ev-kpi-sparkline ${className}`.trim()}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
