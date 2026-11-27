import React from 'react';
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts';

/**
 * Gauge chart for goals/limits in real time.
 */
export default function GaugeChart({
  value = 0,
  max = 100,
  label = '',
  unit = '%',
  color = 'var(--cobre-vivo, #B26B3A)',
  warningAt = 80,
  dangerAt = 95,
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const fill = pct >= dangerAt ? '#e74c3c' : pct >= warningAt ? '#f39c12' : color;
  const data = [{ name: label, value: pct, fill }];

  return (
    <div className="gauge-chart" role="img" aria-label={`${label}: ${value} ${unit}, ${pct}% del límite`}>
      <ResponsiveContainer width="100%" height={160}>
        <RadialBarChart
          cx="50%"
          cy="70%"
          innerRadius="60%"
          outerRadius="100%"
          barSize={14}
          data={data}
          startAngle={180}
          endAngle={0}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar background dataKey="value" cornerRadius={8} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="gauge-chart-label">
        <strong>{value}</strong>
        <span>{unit}</span>
        <small>{pct}%</small>
      </div>
    </div>
  );
}
