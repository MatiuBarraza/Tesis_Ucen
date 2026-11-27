import React from 'react';

/**
 * KPIGrid — layout responsivo para widgets KPI ejecutivos.
 *
 * @param {'2'|'3'|'4'|'auto'} [columns='auto'] — auto: 1→2→4 según breakpoint
 * @param {boolean} [focalFirst] — primer hijo ocupa 2 columnas en lg+
 * @param {'sm'|'md'|'lg'} [gap='md']
 */
export default function KPIGrid({
  children,
  columns = 'auto',
  focalFirst = false,
  gap = 'md',
  className = '',
  ...rest
}) {
  const cls = [
    'ev-kpi-grid',
    columns !== 'auto' ? `ev-kpi-grid--cols-${columns}` : '',
    focalFirst ? 'ev-kpi-grid--focal-first' : '',
    `ev-kpi-grid--gap-${gap}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cls} role="group" aria-label="Indicadores clave" {...rest}>
      {children}
    </div>
  );
}
