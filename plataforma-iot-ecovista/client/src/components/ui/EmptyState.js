import React from 'react';
import { Sparkles } from 'lucide-react';

/**
 * EmptyState — sin datos / no configurado.
 * NUNCA mostrar solo "No hay datos". Siempre acción accionable.
 *
 * @param {React.ReactNode} icon — preferentemente un icono Lucide (24-32px)
 * @param {string} title
 * @param {string|React.ReactNode} description
 * @param {React.ReactNode} action — botón primario
 * @param {React.ReactNode} secondaryAction
 * @param {'compact'|'default'} variant
 */
export default function EmptyState({
  icon,
  title,
  description,
  action,
  secondaryAction,
  variant = 'default',
  className = '',
}) {
  const cls = [
    'ev-empty',
    variant === 'compact' ? 'ev-empty--compact' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cls} role="status">
      <div className="ev-empty-icon" aria-hidden="true">
        {icon || <Sparkles size={20} strokeWidth={1.5} />}
      </div>
      {title && <p className="ev-empty-title">{title}</p>}
      {description && (
        <p className="ev-empty-desc">
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="ev-empty-actions">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
