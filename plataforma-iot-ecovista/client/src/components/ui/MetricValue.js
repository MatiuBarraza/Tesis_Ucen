import React from 'react';

const SIZE_CLASS = {
  metric: 'eco-metric-value--metric',
  display: 'eco-metric-value--display',
  compact: 'eco-metric-value--compact',
};

/**
 * Valor numérico + unidad en mono (thin space entre ambos).
 */
export default function MetricValue({
  value,
  unit,
  size = 'metric',
  className = '',
  as: Tag = 'p',
  ...props
}) {
  const sizeClass = SIZE_CLASS[size] || SIZE_CLASS.metric;
  const displayValue = value ?? '—';

  return (
    <Tag className={`eco-metric-value ${sizeClass} ${className}`.trim()} {...props}>
      {displayValue}
      {unit ? (
        <span className="eco-metric-value-unit" aria-hidden="true">
          {'\u2009'}
          {unit}
        </span>
      ) : null}
    </Tag>
  );
}
