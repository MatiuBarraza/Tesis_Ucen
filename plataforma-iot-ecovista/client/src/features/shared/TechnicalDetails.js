import React from 'react';
import { Icon } from '../../components/ui/Icon';

/** Panel colapsable para datos técnicos (IoT, integraciones, IDs) */
export default function TechnicalDetails({
  title = 'Detalle técnico',
  summary,
  children,
  className = '',
}) {
  return (
    <details className={`exec-tech-details ${className}`.trim()}>
      <summary className="exec-tech-details-summary">
        <Icon name="cpu" size={14} strokeWidth={1.75} aria-hidden />
        <span>{summary || title}</span>
        <Icon name="chevronDown" size={14} className="exec-tech-details-chevron" aria-hidden />
      </summary>
      <div className="exec-tech-details-body">{children}</div>
    </details>
  );
}
