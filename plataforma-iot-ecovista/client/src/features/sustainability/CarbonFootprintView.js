import React, { useState, useEffect, useCallback } from 'react';
import { getCarbonFootprint } from '../../services/sustainability.api';
import { exportReportPdf } from '../../services/reports.api';
import CompositionRing from '../../components/analytics/CompositionRing';
import EmptyState from '../../components/ui/EmptyState';
import { EcoViewShell } from '../../components/ui/eco';
import { Button, Select } from '../../components/ui';
import FeatureKpiGrid from '../shared/FeatureKpiGrid';
import ViewToolbar from '../shared/ViewToolbar';
import '../eco-feature-view.css';

const PERIOD_OPTIONS = [7, 14, 30, 90];

export default function CarbonFootprintView({ onBack, isAdmin }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [exporting, setExporting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const footprint = await getCarbonFootprint({ days });
      setData(footprint);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Error al cargar');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const end = new Date().toISOString().split('T')[0];
      const start = new Date(Date.now() - days * 86400000).toISOString().split('T')[0];
      const blob = await exportReportPdf({ startDate: start, endDate: end });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `ecovista-huella-${start}-${end}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al exportar PDF');
    } finally {
      setExporting(false);
    }
  };

  const headerActions = isAdmin ? (
    <Button type="button" variant="secondary" size="sm" onClick={handleExportPdf} loading={exporting} data-tour="huella-carbono-export">
      {exporting ? 'Generando…' : 'Exportar informe PDF'}
    </Button>
  ) : null;

  return (
    <EcoViewShell
      dataTour="huella-carbono"
      onBack={onBack}
      headerActions={headerActions}
      focal={
        <FeatureKpiGrid
          dataTour="huella-carbono-kpis"
          loading={loading}
          items={[
            {
              label: 'Emisiones totales',
              value: data?.totalCO2Kg ?? '—',
              unit: 'kg CO₂',
              trend: data?.changePercent ?? null,
              trendInvert: true,
              iconName: 'leaf',
              variant: 'focal',
              resource: 'co2',
            },
            {
              label: 'Electricidad',
              value: data?.co2Breakdown?.electricity ?? '—',
              unit: 'kg CO₂',
              iconName: 'zap',
              resource: 'electric',
            },
            {
              label: 'Agua',
              value: data?.co2Breakdown?.water ?? '—',
              unit: 'kg CO₂',
              iconName: 'droplets',
              resource: 'water',
            },
            {
              label: 'Consumo eléctrico',
              value: data?.totalKwh ?? '—',
              unit: 'kWh',
              iconName: 'gauge',
            },
          ]}
        />
      }
      meta={`Período: ${days} días`}
    >
      <div className="exec-filter-bar">
        <Select label="Período" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {PERIOD_OPTIONS.map((d) => (
            <option key={d} value={d}>{d} días</option>
          ))}
        </Select>
        <ViewToolbar onRefresh={fetchData} loading={loading} />
      </div>

      {error && (
        <div className="error">
          <p>{error}</p>
          <button type="button" onClick={fetchData}>Reintentar</button>
        </div>
      )}

      {!error && !loading && data && (
        <>
          <div className="eco-equiv-cards">
            <div className="eco-equiv-card">
              <strong>{data.equivalences?.treesEquivalent ?? '—'}</strong>
              <span>árboles/año equivalentes</span>
            </div>
            <div className="eco-equiv-card">
              <strong>{data.equivalences?.carKmEquivalent ?? '—'}</strong>
              <span>km en auto equivalentes</span>
            </div>
          </div>

          <div data-tour="huella-carbono-chart">
            <CompositionRing
              totalElectricity={data.totalKwh}
              totalWater={data.totalWaterLiters}
            />
          </div>
        </>
      )}

      {!loading && !data?.hasElectricitySensor && !data?.hasWaterSensor && (
        <EmptyState
          title="Sin sensores activos"
          description="Configure sensores de electricidad y agua para calcular la huella de carbono."
        />
      )}
    </EcoViewShell>
  );
}
