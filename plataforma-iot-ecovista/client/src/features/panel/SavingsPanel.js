import React from 'react';

export default function SavingsPanel({ savingsData, savingsLoading, variant = 'admin' }) {
  const residentClass = variant === 'resident' ? ' resident-card' : '';

  if (savingsLoading) {
    return <div className={`savings-panel loading-panel${residentClass}`}>Cargando eficiencia de recursos…</div>;
  }
  if (!savingsData) return null;

  const hasSavings = savingsData.savings.electricity > 0 || savingsData.savings.water > 0;
  const co2Avoided = savingsData.co2eAvoidedKg;

  if (hasSavings) {
    return (
      <div className={`savings-panel${residentClass}`} data-tour="savings">
        <h3>
          {variant === 'resident' ? 'Tu eficiencia de recursos' : 'Eficiencia de recursos'} (últimos {savingsData.periodDays} días)
        </h3>
        <p className="savings-panel-hint">Reducción de consumo vs. periodo anterior — impacto ambiental, no financiero.</p>
        <div className="savings-values">
          <span>
            Electricidad: <strong>{savingsData.savings.electricity} kWh</strong>
            {variant === 'admin' && savingsData.changePercent?.electricity != null ? (
              <> ({savingsData.changePercent.electricity >= 0 ? '↓' : '↑'} {Math.abs(savingsData.changePercent.electricity)}%)</>
            ) : null}
          </span>
          <span>
            Agua: <strong>{savingsData.savings.water} L</strong>
            {variant === 'admin' && savingsData.changePercent?.water != null ? (
              <> ({savingsData.changePercent.water >= 0 ? '↓' : '↑'} {Math.abs(savingsData.changePercent.water)}%)</>
            ) : null}
          </span>
          {co2Avoided > 0 ? (
            <span className="savings-co2e">
              CO₂e evitado: <strong>{co2Avoided} kg</strong>
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  if (variant === 'admin') {
    return (
      <div className={`savings-panel no-savings${residentClass}`}>
        <h3>Eficiencia de recursos</h3>
        <p>Mantén o reduce tu consumo para ver mejoras vs. el periodo anterior.</p>
      </div>
    );
  }
  return null;
}
