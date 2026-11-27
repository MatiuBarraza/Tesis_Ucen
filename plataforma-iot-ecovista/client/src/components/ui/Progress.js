import React from 'react';

const VARIANTS = ['brand', 'success', 'warning', 'danger', 'info', 'neutral'];

/**
 * Progress — barra o anillo de progreso con etiqueta opcional.
 *
 * @param {number} value — 0–100
 * @param {'linear'|'circular'} [variant='linear']
 * @param {'brand'|'success'|'warning'|'danger'|'info'|'neutral'} [color='brand']
 * @param {string} [label]
 * @param {boolean} [showValue] — muestra porcentaje
 * @param {'sm'|'md'|'lg'} [size='md']
 */
export default function Progress({
  value = 0,
  variant = 'linear',
  color = 'brand',
  label,
  showValue = false,
  size = 'md',
  className = '',
  id,
  ...rest
}) {
  const clamped = Math.min(100, Math.max(0, Number(value) || 0));
  const v = VARIANTS.includes(color) ? color : 'brand';
  const labelId = id ? `${id}-label` : undefined;

  if (variant === 'circular') {
    const dim = size === 'sm' ? 40 : size === 'lg' ? 64 : 52;
    const stroke = size === 'sm' ? 3 : 4;
    const r = (dim - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ - (clamped / 100) * circ;

    return (
      <div
        className={`ev-progress ev-progress--circular ev-progress--${v} ev-progress--${size} ${className}`.trim()}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby={label ? labelId : undefined}
        {...rest}
      >
        <svg width={dim} height={dim} viewBox={`0 0 ${dim} ${dim}`} aria-hidden="true">
          <circle
            className="ev-progress-circle-track"
            cx={dim / 2}
            cy={dim / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
          />
          <circle
            className="ev-progress-circle-fill"
            cx={dim / 2}
            cy={dim / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeDasharray={circ}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform={`rotate(-90 ${dim / 2} ${dim / 2})`}
          />
        </svg>
        {(showValue || label) && (
          <div className="ev-progress-circular-meta">
            {showValue && <span className="ev-progress-value">{Math.round(clamped)}%</span>}
            {label && (
              <span className="ev-progress-label" id={labelId}>
                {label}
              </span>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`ev-progress ev-progress--linear ev-progress--${v} ev-progress--${size} ${className}`.trim()}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-labelledby={label ? labelId : undefined}
      {...rest}
    >
      {(label || showValue) && (
        <div className="ev-progress-header">
          {label && (
            <span className="ev-progress-label" id={labelId}>
              {label}
            </span>
          )}
          {showValue && <span className="ev-progress-value">{Math.round(clamped)}%</span>}
        </div>
      )}
      <div className="ev-progress-track">
        <div className="ev-progress-fill" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
}
