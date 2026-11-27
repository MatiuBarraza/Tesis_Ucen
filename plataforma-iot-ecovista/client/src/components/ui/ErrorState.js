import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';

/**
 * ErrorState — fallo recuperable de API/fetch/integración.
 * Texto debe explicar qué pasó + por qué + cómo arreglarlo.
 *
 * @param {string} title
 * @param {string} description
 * @param {React.ReactNode} action — botón "Reintentar" / "Configurar"
 * @param {string|React.ReactNode} [details] — error técnico colapsable
 */
export default function ErrorState({
  title = 'Algo no respondió',
  description,
  action,
  secondaryAction,
  details,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`ev-error-state ev-empty ${className}`} role="alert">
      <div className="ev-empty-icon" aria-hidden="true">
        <AlertTriangle size={22} strokeWidth={1.5} />
      </div>
      <p className="ev-error-state-title">{title}</p>
      {description && <p className="ev-error-state-desc">{description}</p>}
      {(action || secondaryAction) && (
        <div className="ev-empty-actions">
          {action}
          {secondaryAction}
        </div>
      )}
      {details && (
        <>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="ev-btn ev-btn--link ev-btn--sm"
            aria-expanded={open}
            style={{ marginTop: '0.5rem' }}
          >
            {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {open ? 'Ocultar detalle técnico' : 'Ver detalle técnico'}
          </button>
          {open && <pre className="ev-error-state-details">{String(details)}</pre>}
        </>
      )}
    </div>
  );
}
