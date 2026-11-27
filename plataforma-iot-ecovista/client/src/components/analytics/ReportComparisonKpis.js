import React from 'react';
import { BRANDING } from '../../config/branding';
import './ReportComparisonKpis.css';

function fmt(d) {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '—';
  }
}

export default function ReportComparisonKpis({ comparison, insights }) {
  if (!comparison) return null;
  const c = comparison.current;
  const p = comparison.previous;
  const dE = comparison.deltaPercent?.electricity;
  const dW = comparison.deltaPercent?.water;
  return (
    <div className="report-kpi-block">
      <h2 className="report-kpi-title">Comparativa con el tramo inmediatamente anterior ({BRANDING.productName})</h2>
      <div className="report-kpi-grid">
        <div className="report-kpi-card">
          <div className="report-kpi-label">Período analizado</div>
          <div className="report-kpi-dates">
            {fmt(c?.start)} – {fmt(c?.end)}
          </div>
          <div className="report-kpi-values">
            {c?.totalElectricity ?? '—'} kWh · {c?.totalWater ?? '—'} L
          </div>
        </div>
        <div className="report-kpi-card muted">
          <div className="report-kpi-label">Tramo previo (misma duración)</div>
          <div className="report-kpi-dates">
            {fmt(p?.start)} – {fmt(p?.end)}
          </div>
          <div className="report-kpi-values">
            {p?.totalElectricity ?? '—'} kWh · {p?.totalWater ?? '—'} L
          </div>
        </div>
        <div className="report-kpi-card delta">
          <div className="report-kpi-label">Variación</div>
          <div className="report-kpi-delta">
            Electricidad:{' '}
            <strong className={dE > 0 ? 'up' : dE < 0 ? 'down' : ''}>
              {dE == null ? '—' : `${dE > 0 ? '+' : ''}${dE}%`}
            </strong>
          </div>
          <div className="report-kpi-delta">
            Agua:{' '}
            <strong className={dW > 0 ? 'up' : dW < 0 ? 'down' : ''}>
              {dW == null ? '—' : `${dW > 0 ? '+' : ''}${dW}%`}
            </strong>
          </div>
        </div>
      </div>
      {Array.isArray(insights) && insights.length > 0 && (
        <ul className="report-insights-list">
          {insights.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
