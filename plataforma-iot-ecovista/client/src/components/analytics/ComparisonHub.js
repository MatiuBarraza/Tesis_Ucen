import React from 'react';
import { BRANDING } from '../../config/branding';
import ReportComparisonKpis from './ReportComparisonKpis';
import LocationBenchmarkBlock from './LocationBenchmarkBlock';
import CompositionRing from './CompositionRing';
import './ComparisonHub.css';

function Co2VsTargetCard({ snapshot }) {
  if (!snapshot) return null;
  const { ytdCo2eKg, targetCo2eKg, progressPercent, year } = snapshot;
  const verdict =
    targetCo2eKg == null
      ? 'Meta anual no configurada'
      : progressPercent <= 80
        ? 'Dentro de la meta anual'
        : progressPercent <= 100
          ? 'Cerca del límite de meta'
          : 'Sobre la meta anual de CO₂';

  return (
    <div className="comparison-vs-card">
      <h3>CO₂ vs meta {year}</h3>
      <p className="comparison-vs-verdict">{verdict}</p>
      <div className="comparison-vs-values">
        <span>YTD: {ytdCo2eKg ?? '—'} kg CO₂e</span>
        {targetCo2eKg != null ? <span>Meta: {targetCo2eKg} kg</span> : null}
      </div>
      {progressPercent != null ? (
        <div className="comparison-progress-bar">
          <div className="comparison-progress-fill" style={{ width: `${Math.min(100, progressPercent)}%` }} />
        </div>
      ) : null}
    </div>
  );
}

function PeriodVsCard({ savingsData }) {
  if (!savingsData) return null;
  const dE = savingsData.changePercent?.electricity;
  const dW = savingsData.changePercent?.water;
  return (
    <div className="comparison-vs-card">
      <h3>Este período vs anterior</h3>
      <p className="comparison-vs-verdict">
        {dE != null && dE < 0 ? 'Mejor desempeño en electricidad' : dE != null && dE > 10 ? 'Subió el consumo eléctrico' : 'Variación moderada'}
      </p>
      <div className="comparison-vs-values">
        <span>Electricidad: {dE == null ? '—' : `${dE > 0 ? '+' : ''}${dE}%`}</span>
        <span>Agua: {dW == null ? '—' : `${dW > 0 ? '+' : ''}${dW}%`}</span>
      </div>
    </div>
  );
}

function MixCard({ savingsData }) {
  const e = savingsData?.currentPeriod?.electricity ?? 0;
  const w = savingsData?.currentPeriod?.water ?? 0;
  if (!e && !w) return null;
  const total = e + w / 1000;
  const pctE = total > 0 ? Math.round((e / total) * 100) : 0;
  return (
    <div className="comparison-vs-card">
      <h3>Mix electricidad / agua</h3>
      <p className="comparison-vs-verdict">Electricidad ~{pctE}% del mix visual (kWh vs kL)</p>
      <div className="comparison-vs-values">
        <span>{e} kWh</span>
        <span>{w} L</span>
      </div>
    </div>
  );
}

function BenchmarkMini({ benchmarkData }) {
  const locs = benchmarkData?.locations || [];
  if (!locs.length) {
    return (
      <div className="comparison-vs-card">
        <h3>Ubicación vs promedio</h3>
        <p className="comparison-vs-verdict">Sin múltiples ubicaciones configuradas</p>
      </div>
    );
  }
  const avgE = benchmarkData.averages?.electricity || 0;
  const best = [...locs].sort((a, b) => a.electricity - b.electricity)[0];
  const worst = [...locs].sort((a, b) => b.electricity - a.electricity)[0];
  return (
    <div className="comparison-vs-card">
      <h3>Ubicación vs promedio empresa</h3>
      <p className="comparison-vs-verdict">
        Mejor: {best.location} · Mayor gasto: {worst.location}
      </p>
      <div className="comparison-vs-values">
        <span>Promedio kWh: {avgE}</span>
      </div>
    </div>
  );
}

export default function ComparisonHub({
  savingsData,
  comparison,
  benchmarkData,
  sustainabilitySnapshot,
  benchmarkLoading,
  totalElectricity,
  totalWater,
}) {
  return (
    <section className="comparison-hub" data-tour="comparison-hub">
      <h2 className="comparison-hub-title">Comparativas — {BRANDING.productName}</h2>
      <div className="comparison-hub-grid">
        <PeriodVsCard savingsData={savingsData} />
        <BenchmarkMini benchmarkData={benchmarkData} />
        <MixCard savingsData={savingsData} />
        <Co2VsTargetCard snapshot={sustainabilitySnapshot} />
      </div>
      {comparison ? (
        <ReportComparisonKpis comparison={comparison} insights={[]} />
      ) : null}
      {totalElectricity != null || totalWater != null ? (
        <CompositionRing totalElectricity={totalElectricity} totalWater={totalWater} />
      ) : null}
      {benchmarkData?.locations?.length > 0 ? (
        <LocationBenchmarkBlock benchmarkData={benchmarkData} loading={benchmarkLoading} />
      ) : null}
    </section>
  );
}
