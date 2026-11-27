import React from 'react';

/**
 * Loader inline (spinner + texto opcional).
 * Para cargas de página/sección preferir <Skeleton>.
 */
export default function Loader({ label = 'Cargando…', className = '' }) {
  return (
    <span className={`ev-loader ${className}`} role="status" aria-live="polite">
      <span className="ev-loader-spinner" aria-hidden="true" />
      {label && <span>{label}</span>}
    </span>
  );
}
