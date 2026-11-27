import React, { useState, useEffect, useCallback } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { getForecast, getAnomalies } from '../../services/analytics.api';
import { useTheme } from '../../context/ThemeContext';
import EmptyState from '../../components/ui/EmptyState';
import { EcoViewShell } from '../../components/ui/eco';
import { Select } from '../../components/ui';
import FeatureKpiGrid from '../shared/FeatureKpiGrid';
import TechnicalDetails from '../shared/TechnicalDetails';
import {
  CHART_COLORS, CHART_MARGIN, getAxisTick, getCartesianGridStroke,
  getTooltipBoxStyle, getTooltipLabelStyle, getLegendProps,
} from '../../components/analytics/chartTheme';
import '../eco-feature-view.css';

const SENSOR_TYPES = [
  { key: 'electricity', label: 'Electricidad', color: CHART_COLORS.electricity, unit: 'kWh' },
  { key: 'water', label: 'Agua', color: CHART_COLORS.water, unit: 'L' },
];

function SensorForecastPanel({ type, label, color, unit, days, horizon }) {
  const { darkMode } = useTheme();
  const [forecast, setForecast] = useState(null);
  const [anomalies, setAnomalies] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fcData, anData] = await Promise.all([
        getForecast({ type, days, horizon }),
        getAnomalies({ type, days }),
      ]);
      setForecast(fcData);
      setAnomalies(anData);
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }, [type, days, horizon]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const chartData = (forecast?.forecast || []).map((p) => ({
    label: `D+${p.step}`,
    predicted: p.value,
  }));

  const zAnomalies = anomalies?.zScore || [];
  const tick = getAxisTick(darkMode);
  const gridStroke = getCartesianGridStroke(darkMode);
  const tStyle = getTooltipBoxStyle(darkMode);
  const labelStyle = getTooltipLabelStyle(darkMode);
  const legendProps = getLegendProps(darkMode);

  return (
    <div className="section-card">
      <h2 className="exec-section-title">{label}</h2>
      <p className="exec-section-desc">Proyección de consumo y detección de patrones inusuales</p>
      {error && <p className="error">{error}</p>}
      <FeatureKpiGrid
        loading={loading}
        skeletonCount={2}
        items={[
          {
            label: 'Eventos inusuales',
            value: zAnomalies.length,
            unit: zAnomalies.length === 1 ? 'evento' : 'eventos',
            iconName: 'triangleAlert',
            variant: 'focal',
          },
          {
            label: 'Confianza del modelo',
            value: forecast?.confidence === 'medium' ? 'Media' : 'Estándar',
            unit: '',
            iconName: 'brainCircuit',
          },
        ]}
      />

      {loading ? (
        <div className="loading">Calculando predicción…</div>
      ) : chartData.length === 0 ? (
        <EmptyState
          title="Datos insuficientes"
          description={`Se necesitan al menos 14 días de lecturas del sensor de ${label.toLowerCase()} para generar predicción.`}
        />
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={chartData} margin={CHART_MARGIN}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
            <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} />
            <YAxis tick={tick} tickLine={false} axisLine={false} width={48} />
            <Tooltip contentStyle={tStyle} labelStyle={labelStyle} />
            <Legend {...legendProps} />
            <Line
              type="monotone"
              dataKey="predicted"
              name={`Predicción (${unit})`}
              stroke={color}
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={{ r: 4, fill: color }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}

      {zAnomalies.length > 0 && (
        <TechnicalDetails summary={`Ver ${zAnomalies.length} evento(s) detectado(s)`}>
          <ul className="eco-anomaly-list" style={{ margin: 0, paddingLeft: '1.25rem' }}>
            {zAnomalies.slice(0, 5).map((a, i) => (
              <li key={i}>
                Valor observado: <strong>{a.value}</strong> {unit}
                {a.zScore != null && (
                  <span style={{ opacity: 0.7 }}> · desviación {a.zScore.toFixed(2)}σ</span>
                )}
              </li>
            ))}
          </ul>
        </TechnicalDetails>
      )}

      {anomalies?.isAnomalous === false && !loading && (
        <p style={{ marginTop: '0.75rem', opacity: 0.8, fontSize: '0.9rem' }}>
          Sin anomalías significativas en el periodo analizado.
        </p>
      )}
    </div>
  );
}

export default function ForecastView({ onBack }) {
  const [days, setDays] = useState(30);
  const [horizon, setHorizon] = useState(7);

  return (
    <EcoViewShell
      dataTour="prediccion"
      onBack={onBack}
      meta={`Historial ${days} días · proyección ${horizon} días`}
      focal={
        <FeatureKpiGrid
          dataTour="prediccion-kpis"
          items={[
            {
              label: 'Canales analizados',
              value: SENSOR_TYPES.length,
              unit: 'recursos',
              iconName: 'layers',
              variant: 'focal',
            },
            {
              label: 'Historial',
              value: days,
              unit: 'días',
              iconName: 'calendar',
            },
            {
              label: 'Proyección',
              value: horizon,
              unit: 'días',
              iconName: 'trendingUp',
            },
          ]}
        />
      }
    >
      <div className="exec-filter-bar" data-tour="prediccion-filtros">
        <Select label="Historial" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {[14, 30, 60, 90].map((d) => (
            <option key={d} value={d}>{d} días</option>
          ))}
        </Select>
        <Select label="Proyección" value={horizon} onChange={(e) => setHorizon(Number(e.target.value))}>
          {[3, 7, 14].map((d) => (
            <option key={d} value={d}>{d} días</option>
          ))}
        </Select>
      </div>

      <div className="eco-grid-2" data-tour="prediccion-charts">
        {SENSOR_TYPES.map((s) => (
          <SensorForecastPanel
            key={s.key}
            type={s.key}
            label={s.label}
            color={s.color}
            unit={s.unit}
            days={days}
            horizon={horizon}
          />
        ))}
      </div>
    </EcoViewShell>
  );
}
