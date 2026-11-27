import React from 'react';
import { Icon } from './Icon';
import PageShell from './PageShell';

export function BackButton({ onBack, label = 'Volver al panel' }) {
  if (!onBack) return null;
  return (
    <button type="button" className="back-nav-btn" onClick={onBack} title={label}>
      <Icon name="arrowLeft" size={20} strokeWidth={2} aria-hidden />
      {label}
    </button>
  );
}

/**
 * Envoltorio estándar de vista: back + PageShell focal/support/meta.
 */
export default function EcoViewShell({
  onBack,
  backLabel,
  focal,
  meta,
  headerActions,
  children,
  className = 'eco-feature-view',
  dataTour,
}) {
  return (
    <div className={className} data-tour={dataTour}>
      <BackButton onBack={onBack} label={backLabel} />
      <PageShell
        focal={focal}
        support={children}
        meta={meta}
        headerActions={headerActions}
      />
    </div>
  );
}
