import React from 'react';
import './InsightCallout.css';

export default function InsightCallout({ insights = [], savingsData }) {
  if (!insights?.length && !savingsData) return null;

  const dE = savingsData?.changePercent?.electricity;
  const dW = savingsData?.changePercent?.water;

  return (
    <div className="insight-callout-panel section-card" role="status" data-tour="insights">
      <h2>¿Qué significan estos datos?</h2>
      {dE != null || dW != null ? (
        <p className="insight-callout-summary">
          Variación vs tramo anterior: electricidad{' '}
          <strong className={dE > 0 ? 'up' : dE < 0 ? 'down' : ''}>
            {dE == null ? '—' : `${dE > 0 ? '+' : ''}${dE}%`}
          </strong>
          {' · '}
          agua{' '}
          <strong className={dW > 0 ? 'up' : dW < 0 ? 'down' : ''}>
            {dW == null ? '—' : `${dW > 0 ? '+' : ''}${dW}%`}
          </strong>
        </p>
      ) : null}
      <ul className="insight-callout-list">
        {insights.map((text, i) => (
          <li key={i}>{text}</li>
        ))}
      </ul>
    </div>
  );
}
