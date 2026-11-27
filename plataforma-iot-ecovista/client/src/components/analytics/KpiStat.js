import React from 'react';

/**
 * KPI card with optional delta vs previous period.
 * @param {string} variant - electricity | water | co2 | iot | green
 * @param {number|null} delta - percentage change (positive = increase)
 */
export default function KpiStat({
  label,
  value,
  unit = '',
  delta = null,
  deltaLabel = 'vs periodo anterior',
  variant = 'green',
  icon,
  loading = false,
}) {
  const deltaClass =
    delta === null || delta === undefined
      ? 'neutral'
      : delta <= 0
        ? 'positive'
        : 'negative';

  const deltaPrefix = delta > 0 ? '+' : '';

  return (
    <article className={`kpi-stat ${variant}`}>
      {icon && <div className="kpi-stat-icon">{icon}</div>}
      <p className="kpi-stat-label">{label}</p>
      {loading ? (
        <div className="kpi-stat-value eco-skeleton" style={{ height: '2rem', width: '60%' }} />
      ) : (
        <p className="kpi-stat-value">
          {value ?? '—'}
          {unit && <span className="kpi-stat-unit"> {unit}</span>}
        </p>
      )}
      {delta !== null && delta !== undefined && !loading && (
        <p className={`kpi-stat-delta ${deltaClass}`}>
          {deltaPrefix}{typeof delta === 'number' ? delta.toFixed(1) : delta}% {deltaLabel}
        </p>
      )}
    </article>
  );
}
