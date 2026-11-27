import React from 'react';
import EmptyState from '../ui/EmptyState';
import './GrafanaPanel.css';

/**
 * Grafana-style panel wrapper with header, optional actions, loading and empty states.
 */
export default function GrafanaPanel({
  title,
  subtitle,
  actions,
  children,
  loading = false,
  empty = false,
  emptyTitle = 'Sin datos disponibles',
  emptyDescription = 'No hay información para el periodo seleccionado.',
  className = '',
  bodyClassName = '',
}) {
  return (
    <section className={`grafana-panel ${className}`.trim()}>
      {(title || actions) && (
        <header className="grafana-panel-header">
          <div className="grafana-panel-header-text">
            {title && <h3 className="grafana-panel-title">{title}</h3>}
            {subtitle && <p className="grafana-panel-subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="grafana-panel-actions">{actions}</div>}
        </header>
      )}
      <div className={`grafana-panel-body ${bodyClassName}`.trim()}>
        {loading ? (
          <div className="grafana-panel-loading">
            <div className="grafana-panel-spinner" aria-hidden />
            <span>Cargando datos…</span>
          </div>
        ) : empty ? (
          <EmptyState title={emptyTitle} description={emptyDescription} />
        ) : (
          children
        )}
      </div>
    </section>
  );
}
