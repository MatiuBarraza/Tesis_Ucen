import React from 'react';
import './meters.css';

const LABELS = {
  high: 'Consumo alto',
  normal: 'Consumo normal',
  low: 'Consumo bajo',
  inactive: 'Sin datos',
};

export default function MeterStatusBadge({ status = 'normal', percentOfLimit }) {
  const label = LABELS[status] || LABELS.normal;
  return (
    <span className={`meter-status-badge meter-status-${status}`} role="status">
      {label}
      {percentOfLimit != null ? ` · ${percentOfLimit}% del límite` : ''}
    </span>
  );
}
