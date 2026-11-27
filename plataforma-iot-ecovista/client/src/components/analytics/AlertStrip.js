import React from 'react';
import './AlertStrip.css';

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '—';
  }
}

export default function AlertStrip({ alertSummary, onOpenConfig }) {
  const recent = alertSummary?.recentAlerts || [];
  const meters = alertSummary?.meters || [];

  if (!recent.length && !meters.length) return null;

  return (
    <div className="alert-strip section-card" data-tour="alerts">
      <div className="alert-strip-header">
        <h2>Alertas y umbrales</h2>
        {onOpenConfig ? (
          <button type="button" className="alert-strip-link" onClick={onOpenConfig}>
            Configurar umbrales
          </button>
        ) : null}
      </div>

      {meters.length > 0 ? (
        <div className="alert-meter-badges">
          {meters.map((m) => (
            <span
              key={`${m.sensorId}-${m.thresholdType}`}
              className={`alert-meter-pill${m.percentOfLimit > 80 ? ' critical' : ''}`}
            >
              {m.sensorName || 'Sensor'}: {m.percentOfLimit}% del límite ({m.thresholdType})
            </span>
          ))}
        </div>
      ) : null}

      {recent.length > 0 ? (
        <ul className="alert-recent-list">
          {recent.map((a) => (
            <li key={a.id}>
              <strong>{a.sensorName || 'Sensor'}</strong> — {a.valueObserved} / {a.limitValue} · {fmtDate(a.triggeredAt)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="alert-strip-empty">Sin alertas recientes. Los medidores están dentro de los límites configurados.</p>
      )}
    </div>
  );
}
