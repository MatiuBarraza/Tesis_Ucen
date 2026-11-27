import React, { useState, useEffect, useCallback, useRef } from 'react';
import { captureElementAsPng, downloadDataUrl } from '../../utils/captureScreenshot';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import {
  getSustainabilitySummary,
  listWaterAlerts,
} from '../../services/sustainability.api';
import { getLoraHealth } from '../../services/iot.api';
import { useTheme } from '../../context/ThemeContext';
import GrafanaPanel from '../analytics/GrafanaPanel';
import { EcoViewShell, UplinkPulse } from '../../components/ui/eco';
import FeatureKpiGrid from '../../features/shared/FeatureKpiGrid';
import { Button } from '../../components/ui';
import { useUplinkPulseKey } from '../../hooks/useUplinkPulseKey';
import TimeRangePicker, { getDateRangeFromPreset } from '../analytics/TimeRangePicker';
import InsightCallout from '../analytics/InsightCallout';
import {
  CHART_COLORS,
  CHART_MARGIN,
  getAxisTick,
  getCartesianGridStroke,
  getTooltipBoxStyle,
  getTooltipLabelStyle,
  getLegendProps,
} from '../analytics/chartTheme';
import { useToast } from '../../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import { useLoraLiveRefresh } from '../../hooks/useLoraLiveRefresh';
import './SustainabilityLoraView.css';

function formatDay(d) {
  if (!d) return '';
  const x = d instanceof Date ? d : new Date(d);
  return x.toLocaleDateString('es-CL', { month: 'short', day: 'numeric' });
}

export default function SustainabilityLoraView({ onBack }) {
  const { darkMode } = useTheme();
  const { pushToast } = useToast();
  const navigate = useNavigate();
  const executiveRef = useRef(null);
  const [rangePreset, setRangePreset] = useState('30d');

  const [from, setFrom] = useState(() => {
    const t = new Date();
    t.setDate(t.getDate() - 30);
    return t.toISOString().split('T')[0];
  });
  const [to, setTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState(null);

  const [lora, setLora] = useState(null);
  const [loraLoading, setLoraLoading] = useState(false);
  const [waterAlerts, setWaterAlerts] = useState([]);
  const [waterAlertsLoading, setWaterAlertsLoading] = useState(false);

  const handleRangeChange = (preset) => {
    setRangePreset(preset);
    if (preset !== 'custom') {
      const { from: f, to: t } = getDateRangeFromPreset(preset);
      setFrom(f);
      setTo(t);
    }
  };

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const data = await getSustainabilitySummary({ from, to });
      setSummary(data);
    } catch (err) {
      setSummaryError(err.response?.data?.message || err.message || 'Error al cargar');
    } finally {
      setSummaryLoading(false);
    }
  }, [from, to]);

  const fetchLora = useCallback(async (silent = false) => {
    if (!silent) setLoraLoading(true);
    try {
      const data = await getLoraHealth();
      setLora(data);
    } catch (err) {
      setLora({ error: true, message: err.response?.data?.message || err.message });
    } finally {
      if (!silent) setLoraLoading(false);
    }
  }, []);

  const fetchWaterAlerts = useCallback(async (silent = false) => {
    if (!silent) setWaterAlertsLoading(true);
    try {
      const data = await listWaterAlerts({ acknowledged: false, limit: 5 });
      setWaterAlerts(data.alerts || []);
    } catch {
      setWaterAlerts([]);
    } finally {
      if (!silent) setWaterAlertsLoading(false);
    }
  }, []);

  const refreshLiveSection = useCallback(async (silent = false) => {
    await Promise.all([fetchLora(silent), fetchWaterAlerts(silent)]);
  }, [fetchLora, fetchWaterAlerts]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useLoraLiveRefresh(refreshLiveSection, []);

  const exportExecutive = async () => {
    if (!executiveRef.current) return;
    try {
      const dataUrl = await captureElementAsPng(executiveRef.current, {
        backgroundColor: darkMode ? '#1a1d24' : '#ffffff',
        scale: 2,
      });
      downloadDataUrl(dataUrl, `ecovista-resumen-sustentabilidad-${from}_${to}.png`);
      pushToast('success', 'Resumen descargado');
    } catch (e) {
      pushToast('error', 'No se pudo generar la imagen');
    }
  };

  const chartData =
    summary?.dailySeries?.map((row) => ({
      name: formatDay(row.day),
      kWh: row.kwh,
      aguaL: row.waterLiters
    })) || [];

  const chartTick = getAxisTick(darkMode);
  const gridStroke = getCartesianGridStroke(darkMode);
  const chartTooltip = getTooltipBoxStyle(darkMode);
  const chartTooltipLabel = getTooltipLabelStyle(darkMode);
  const legendProps = getLegendProps(darkMode);

  const insights = summary ? [
    summary.changePercentVsPrevious <= 0
      ? `Huella CO₂e ${Math.abs(summary.changePercentVsPrevious)}% menor vs periodo anterior — buen desempeño sustentable.`
      : `Huella CO₂e ${summary.changePercentVsPrevious}% mayor vs periodo anterior — revisar consumo anómalo.`,
    summary.annualTarget?.progressPercent != null
      ? `Avance meta anual CO₂e: ${summary.annualTarget.progressPercent.toFixed(1)}% del objetivo configurado.`
      : null,
  ].filter(Boolean) : [];

  const onlineCount = lora?.loraSensors?.filter((s) => s.online)?.length ?? 0;
  const totalSensors = lora?.loraSensors?.length ?? 0;
  const gateways = lora?.gateways ?? [];
  const activeWaterAlerts = waterAlerts.filter((a) => !a.acknowledged);
  const leakAlerts = activeWaterAlerts.filter((a) => a.type === 'fuga');

  const { pulseKey } = useUplinkPulseKey();

  return (
    <div className={`sustainability-lora eco-animate-fade-up ${darkMode ? 'dark' : ''}`} data-tour="sustentabilidad" data-sustainability-page>
      <EcoViewShell
        onBack={onBack}
        headerActions={
          <Button type="button" variant="secondary" size="sm" onClick={exportExecutive} data-tour="sustentabilidad-export">
            Exportar resumen (PNG)
          </Button>
        }
        focal={
          <FeatureKpiGrid
            dataTour="sustentabilidad-kpis"
            loading={summaryLoading}
            pulse
            pulseMeta={{ gateway: 'sustentabilidad' }}
            items={[
              {
                label: 'Huella del período',
                value: summary?.totalCO2eKg ?? '—',
                unit: 'kg CO₂e',
                trend: summary?.changePercentVsPrevious ?? null,
                trendInvert: true,
                iconName: 'leaf',
                variant: 'focal',
                resource: 'co2',
              },
              {
                label: 'Electricidad',
                value: summary?.totalKwh ?? '—',
                unit: 'kWh',
                iconName: 'zap',
                resource: 'electric',
              },
              {
                label: 'Agua',
                value: summary?.totalWaterLiters ?? '—',
                unit: 'L',
                iconName: 'droplets',
                resource: 'water',
              },
              {
                label: 'Equipos en línea',
                value: totalSensors > 0 ? `${onlineCount}/${totalSensors}` : '—',
                unit: 'sensores',
                iconName: 'radar',
                resource: 'iot',
              },
            ]}
          />
        }
        meta={`${from} → ${to}`}
        className="sustainability-lora-inner"
      >
      <div className="sustainability-filters">
        <TimeRangePicker value={rangePreset} onChange={handleRangeChange} />
        {rangePreset === 'custom' && (
          <>
            <label>
              Desde
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label>
              Hasta
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </>
        )}
        <button type="button" className="btn-apply-range" onClick={fetchSummary} disabled={summaryLoading}>
          {summaryLoading ? 'Cargando…' : 'Aplicar'}
        </button>
      </div>

      {summaryError && <div className="error-inline">{summaryError}</div>}

      <div ref={executiveRef} className="executive-capture" data-tour="sustentabilidad-charts">
        {insights.length > 0 && (
          <InsightCallout insights={insights} />
        )}

        <div className="sustainability-panels-grid">
          <GrafanaPanel
            title="Consumo eléctrico diario"
            subtitle="Evolución del consumo en el período seleccionado"
            loading={summaryLoading}
            empty={!summaryLoading && chartData.length === 0}
            emptyTitle="Sin lecturas eléctricas"
            emptyDescription="No hay datos de electricidad para el rango seleccionado."
          >
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={chartData} margin={CHART_MARGIN}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={chartTick} tickLine={false} axisLine={false} />
                <YAxis tick={chartTick} tickLine={false} axisLine={false} width={48} />
                <Tooltip contentStyle={chartTooltip} labelStyle={chartTooltipLabel} />
                <Legend {...legendProps} />
                <Line type="monotone" dataKey="kWh" name="kWh" stroke={CHART_COLORS.electricity} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </GrafanaPanel>

          <GrafanaPanel
            title="Consumo de agua diario"
            subtitle="Evolución del consumo hídrico en el período seleccionado"
            loading={summaryLoading}
            empty={!summaryLoading && chartData.length === 0}
            emptyTitle="Sin lecturas de agua"
            emptyDescription="No hay datos de agua para el rango seleccionado."
          >
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={chartData} margin={CHART_MARGIN}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="name" tick={chartTick} tickLine={false} axisLine={false} />
                <YAxis tick={chartTick} tickLine={false} axisLine={false} width={48} />
                <Tooltip contentStyle={chartTooltip} labelStyle={chartTooltipLabel} />
                <Legend {...legendProps} />
                <Line type="monotone" dataKey="aguaL" name="Litros" stroke={CHART_COLORS.water} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </GrafanaPanel>

          <GrafanaPanel
            title="Meta anual de emisiones"
            subtitle="Avance acumulado del año frente al objetivo de sustentabilidad"
            loading={summaryLoading}
            empty={!summaryLoading && !summary?.annualTarget?.targetCo2eKg}
            emptyTitle="Meta no configurada"
            emptyDescription="Configure el objetivo anual de emisiones para visualizar el avance."
          >
            {summary?.annualTarget?.targetCo2eKg != null && (
              <div className="sus-target-panel">
                <div className="sus-kpi-value">
                  {summary.ytd.co2eKg} / {summary.annualTarget.targetCo2eKg} kg CO₂e
                </div>
                <div className="sus-progress-bar">
                  <div
                    className="sus-progress-fill"
                    style={{ width: `${Math.min(100, summary.annualTarget.progressPercent || 0)}%` }}
                  />
                </div>
                <p className="sus-kpi-sub">Avance acumulado {summary.annualTarget.progressPercent?.toFixed(1) ?? 0}% · Año {summary.ytd.year}</p>
              </div>
            )}
          </GrafanaPanel>
        </div>

        <UplinkPulse pulseKey={pulseKey}>
        <GrafanaPanel
          title="Estado de la red de medición"
          subtitle="Disponibilidad de sensores y conectores en las últimas 24 horas"
          loading={loraLoading}
          empty={!loraLoading && !lora?.error && !lora?.loraSensors?.length && gateways.length === 0}
          emptyTitle="Sin equipos vinculados"
          emptyDescription="Registre sensores y conectores para monitorear la operación en tiempo real."
        >
          {lora?.notice && <div className="lora-notice">{lora.notice}</div>}
          {lora?.error && <p className="error-inline">{lora.message}</p>}
          {gateways.length > 0 && (
            <div className="lora-table-wrap" style={{ marginBottom: '1rem' }}>
              <h3 className="exec-section-title" style={{ margin: '0 0 0.5rem' }}>Conectores de red</h3>
              <table className="lora-table readings-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Estado</th>
                    <th>Última conexión</th>
                  </tr>
                </thead>
                <tbody>
                  {gateways.map((g) => (
                    <tr key={g.id}>
                      <td>{g.name}</td>
                      <td>
                        <span className={`lora-pill ${g.online ? 'online' : 'offline'}`}>
                          {g.online ? 'En línea' : 'Sin conexión'}
                        </span>
                      </td>
                      <td>
                        {g.lastSeenAt
                          ? new Date(g.lastSeenAt).toLocaleString('es-CL')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {lora && !lora.error && lora.loraSensors?.length > 0 && (
            <div className="lora-table-wrap">
              <table className="lora-table readings-table">
                <thead>
                  <tr>
                    <th>Sensor</th>
                    <th>Tipo</th>
                    <th>Estado</th>
                    <th>Reportes 24 h</th>
                    <th>Última actividad</th>
                  </tr>
                </thead>
                <tbody>
                  {lora.loraSensors.map((d) => (
                    <tr key={d.id}>
                      <td>{d.name}</td>
                      <td>{d.type}</td>
                      <td>
                        <span className={`lora-pill ${d.online ? 'online' : 'offline'}`}>
                          {d.online ? 'En línea' : 'Sin conexión'}
                        </span>
                      </td>
                      <td>{d.uplinks_24h ?? 0}</td>
                      <td>
                        {d.lora_last_seen_at
                          ? new Date(d.lora_last_seen_at).toLocaleString('es-CL')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {lora && !lora.error && lora.recentUplinks?.length > 0 && (
            <div className="lora-recent">
              <h3 className="exec-section-title">Actividad reciente</h3>
              <ul>
                {lora.recentUplinks.slice(0, 8).map((u) => (
                  <li key={u.id}>
                    {u.sensor_name || 'Equipo'} ·{' '}
                    {u.received_at && new Date(u.received_at).toLocaleString('es-CL')}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </GrafanaPanel>
        </UplinkPulse>

        <GrafanaPanel
          title="Alertas de agua"
          subtitle="Fugas nocturnas y consumo anómalo detectados automáticamente."
          loading={waterAlertsLoading}
          empty={!waterAlertsLoading && activeWaterAlerts.length === 0}
          emptyTitle="Sin alertas activas"
          emptyDescription="El monitoreo hídrico evaluará los sensores de agua periódicamente."
          actions={
            <Button type="button" variant="secondary" size="sm" onClick={() => navigate('/alertas-agua')}>
              Ver todas
            </Button>
          }
        >
          <FeatureKpiGrid
            skeletonCount={2}
            items={[
              {
                label: 'Alertas activas',
                value: activeWaterAlerts.length,
                unit: activeWaterAlerts.length === 1 ? 'evento' : 'eventos',
                iconName: 'triangleAlert',
              },
              {
                label: 'Posibles fugas',
                value: leakAlerts.length,
                unit: '',
                iconName: 'droplets',
              },
            ]}
          />
          {activeWaterAlerts.length > 0 && (
            <div className="lora-table-wrap">
              <table className="lora-table readings-table">
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Sensor</th>
                    <th>Valor (L)</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {activeWaterAlerts.slice(0, 5).map((a) => (
                    <tr key={a.id}>
                      <td>{a.type === 'fuga' ? 'Fuga' : a.type === 'consumo_alto' ? 'Consumo alto' : a.type}</td>
                      <td>{a.sensor_name || '—'}</td>
                      <td>{a.observed_value}</td>
                      <td>{new Date(a.triggered_at).toLocaleString('es-CL')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GrafanaPanel>
      </div>
      </EcoViewShell>
    </div>
  );
}
