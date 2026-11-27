import React from 'react';

export default function ViewSkeleton({ label = 'Cargando vista' }) {
  return (
    <div className="view-skeleton" role="status" aria-live="polite" aria-label={label}>
      <div className="view-skeleton-header skeleton-shimmer" />
      <div className="view-skeleton-grid">
        <div className="view-skeleton-card skeleton-shimmer" />
        <div className="view-skeleton-card skeleton-shimmer" />
        <div className="view-skeleton-card skeleton-shimmer wide" />
        <div className="view-skeleton-chart skeleton-shimmer" />
      </div>
    </div>
  );
}
