import React, { useState, useEffect, useCallback } from 'react';
import { getInsights } from '../../services/analytics.api';
import GaugeChart from '../../components/charts/GaugeChart';
import InsightCallout from '../../components/analytics/InsightCallout';
import EmptyState from '../../components/ui/EmptyState';
import { EcoViewShell, MetricValue } from '../../components/ui/eco';
import FeatureKpiGrid from '../shared/FeatureKpiGrid';
import ViewToolbar from '../shared/ViewToolbar';
import '../eco-feature-view.css';

export default function InsightsView({ onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const insights = await getInsights();
      setData(insights);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Error al cargar');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const score = data?.sustainabilityScore ?? 0;
  const snapshot = data?.snapshot;

  return (
    <EcoViewShell
      dataTour="insights-page"
      onBack={onBack}
      headerActions={<ViewToolbar onRefresh={fetchData} loading={loading} />}
      focal={
        <FeatureKpiGrid
          dataTour="insights-page-kpis"
          loading={loading}
          items={[
            {
              label: 'Índice ambiental',
              value: loading ? '—' : score,
              unit: '/100',
              iconName: 'leaf',
              variant: 'focal',
            },
            {
              label: 'Emisiones acumuladas',
              value: snapshot?.ytdCo2eKg ?? '—',
              unit: 'kg CO₂',
              iconName: 'cloud',
              resource: 'co2',
            },
            {
              label: 'Avance meta anual',
              value: snapshot?.progressPercent ?? '—',
              unit: '%',
              iconName: 'trendingUp',
            },
          ]}
        />
      }
    >
      {error && (
        <div className="error">
          <p>{error}</p>
          <button type="button" onClick={fetchData}>Reintentar</button>
        </div>
      )}

      <div className="eco-grid-2">
        <div className="section-card" style={{ textAlign: 'center' }} data-tour="insights-page-score">
          <h2 className="exec-section-title">Índice de desempeño ambiental</h2>
          <p className="exec-section-desc">Puntuación consolidada según consumo y metas del período</p>
          {loading ? (
            <div className="loading">Calculando…</div>
          ) : (
            <>
              <GaugeChart
                value={score}
                max={100}
                label="Score"
                unit="/100"
                warningAt={50}
                dangerAt={30}
              />
              <p style={{ opacity: 0.85, fontSize: '0.9rem' }}>
                {score >= 70 ? 'Buen desempeño ambiental' : score >= 40 ? 'Hay margen de mejora' : 'Consumo elevado — revisar oportunidades'}
              </p>
            </>
          )}
        </div>

        <div className="section-card" data-tour="insights-page-resumen">
          <h2 className="exec-section-title">Resumen del período</h2>
          <p className="exec-section-desc">Indicadores clave de emisiones y avance hacia la meta anual</p>
          {!loading && snapshot && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <span className="eco-instrument-secondary-label">CO₂ acumulado (YTD)</span>
                <MetricValue value={snapshot.ytdCo2eKg ?? '—'} unit="kg" size="metric" />
              </div>
              <div>
                <span className="eco-instrument-secondary-label">Progreso meta anual</span>
                <MetricValue value={snapshot.progressPercent ?? '—'} unit="%" size="metric" />
              </div>
            </div>
          )}
          {!loading && !snapshot && (
            <EmptyState title="Sin snapshot" description="No hay datos de sustentabilidad disponibles aún." />
          )}
        </div>
      </div>

      <InsightCallout insights={data?.insights || []} />
    </EcoViewShell>
  );
}
