import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { formatNumber } from '../../utils/format';

/**
 * KPI — métrica de panel con label + value + unit + trend + sparkline opcional.
 *
 * Cuando no hay dato, NO mostrar guion solo: usar variant="empty" con descripción.
 *
 * @param {string} label
 * @param {number|string|null|undefined} value
 * @param {string} [unit]
 * @param {React.ReactNode} [icon] — icono Lucide opcional (16-20px)
 * @param {number} [trend] — porcentaje vs período anterior (puede ser negativo)
 * @param {string} [trendLabel='vs período anterior']
 * @param {React.ReactNode} [sparkline] — viz pequeño bajo el valor
 * @param {React.ReactNode} [meta] — texto debajo (caption)
 * @param {'default'|'focal'|'empty'} [variant='default']
 * @param {'electric'|'water'|'co2'|'iot'} [resource] — borde izquierdo coloreado
 * @param {number} [decimals]
 */
function KPI({
  label,
  value,
  unit,
  icon,
  trend,
  trendLabel = 'vs período anterior',
  trendInvert = false,
  sparkline,
  meta,
  variant = 'default',
  resource,
  decimals,
  className = '',
  emptyAction,
  emptyDescription = 'Sin datos disponibles',
}) {
  const isEmpty = variant === 'empty' || value === null || value === undefined || value === '' || (typeof value === 'number' && Number.isNaN(value));
  const cls = [
    'ev-kpi',
    variant === 'focal' ? 'ev-kpi--focal' : '',
    isEmpty ? 'ev-kpi--empty' : '',
    resource ? `ev-kpi--${resource}` : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  let trendComp = null;
  if (typeof trend === 'number' && Number.isFinite(trend)) {
    const rawSign = trend > 0 ? 'up' : trend < 0 ? 'down' : 'flat';
    const colorSign = trendInvert
      ? rawSign === 'up'
        ? 'down'
        : rawSign === 'down'
          ? 'up'
          : 'flat'
      : rawSign;
    const Icon = rawSign === 'up' ? TrendingUp : rawSign === 'down' ? TrendingDown : Minus;
    const absStr = formatNumber(Math.abs(trend), { decimals: 1 });
    trendComp = (
      <span className={`ev-kpi-trend ev-kpi-trend--${colorSign}`} aria-label={`Variación ${rawSign === 'down' ? '−' : rawSign === 'up' ? '+' : ''}${absStr} % ${trendLabel}`}>
        <Icon size={12} strokeWidth={2} aria-hidden="true" />
        {rawSign === 'down' ? '−' : rawSign === 'up' ? '+' : ''}{absStr}%
        <span style={{ color: 'var(--text-tertiary)', fontWeight: 400, marginLeft: 4 }}>{trendLabel}</span>
      </span>
    );
  }

  return (
    <article className={cls} role="group" aria-label={label}>
      <header className="ev-kpi-head">
        <p className="ev-kpi-label">
          {icon && <span className="ev-kpi-icon" aria-hidden="true">{icon}</span>}
          {label}
        </p>
      </header>

      {isEmpty ? (
        <div>
          <p className="ev-kpi-value" aria-label="Sin datos">⊘ sin datos</p>
          <p className="ev-kpi-meta">{emptyDescription}</p>
          {emptyAction && <div style={{ marginTop: 8 }}>{emptyAction}</div>}
        </div>
      ) : (
        <>
          <div className="ev-kpi-value-row">
            <span className="ev-kpi-value">
              {typeof value === 'number' ? formatNumber(value, { decimals }) : value}
            </span>
            {unit && <span className="ev-kpi-unit">{unit}</span>}
          </div>
          {trendComp}
          {meta && <p className="ev-kpi-meta">{meta}</p>}
          {sparkline && <div className="ev-kpi-spark">{sparkline}</div>}
        </>
      )}
    </article>
  );
}

export default React.memo(KPI);
