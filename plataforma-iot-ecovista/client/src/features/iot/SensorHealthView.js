import React, { useState, useCallback } from 'react';
import { getLoraHealth } from '../../services/iot.api';
import EmptyState from '../../components/ui/EmptyState';
import { useLoraLiveRefresh } from '../../hooks/useLoraLiveRefresh';
import { EcoViewShell, MetricValue, UplinkAgeChip, UplinkPulse } from '../../components/ui/eco';
import { Badge } from '../../components/ui';
import { Icon } from '../../components/ui/Icon';
import { useUplinkPulseKey } from '../../hooks/useUplinkPulseKey';
import FeatureKpiGrid from '../shared/FeatureKpiGrid';
import ViewToolbar from '../shared/ViewToolbar';
import TechnicalDetails from '../shared/TechnicalDetails';
import '../eco-feature-view.css';

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('es-CL', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

const TYPE_LABELS = {
  electricity: 'Electricidad',
  water_gray: 'Agua',
  water: 'Agua',
};

function signalLabel(rssi) {
  if (rssi == null) return '—';
  if (rssi >= -75) return 'Excelente';
  if (rssi >= -90) return 'Buena';
  if (rssi >= -105) return 'Regular';
  return 'Débil';
}

export default function SensorHealthView({ onBack }) {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const { pulseKey } = useUplinkPulseKey();

  const fetchHealth = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const data = await getLoraHealth();
      setHealth(data);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Error al cargar');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useLoraLiveRefresh(fetchHealth, []);

  const sensors = health?.loraSensors || [];
  const onlineCount = sensors.filter((s) => s.online).length;
  const totalUplinks = health?.uplinks24hTotal ?? sensors.reduce((acc, s) => acc + (s.uplinks_24h || 0), 0);
  const gateways = health?.gateways || [];
  const gatewaySummary = health?.gatewaySummary || null;
  const mqttConnected = health?.automation?.mqtt?.connected;
  const thresholdMin = health?.automation?.onlineThresholdMinutes;

  const kpiItems = [
    {
      label: 'Sensores disponibles',
      value: sensors.length > 0 ? `${onlineCount}/${sensors.length}` : '—',
      unit: 'en línea',
      iconName: 'activity',
      variant: 'focal',
    },
    ...(gatewaySummary ? [{
      label: 'Conectores activos',
      value: gatewaySummary.total > 0 ? `${gatewaySummary.online}/${gatewaySummary.total}` : '—',
      unit: '',
      iconName: 'network',
    }] : []),
    {
      label: 'Reportes 24 h',
      value: totalUplinks,
      unit: 'eventos',
      iconName: 'chart',
    },
    {
      label: 'Canal de datos',
      value: mqttConnected ? 'Activo' : 'Inactivo',
      unit: '',
      iconName: mqttConnected ? 'wifi' : 'wifiOff',
      resource: mqttConnected ? 'iot' : undefined,
    },
  ];

  return (
    <EcoViewShell
      dataTour="salud-iot"
      onBack={onBack}
      headerActions={
        <ViewToolbar lastUpdated={lastUpdated} onRefresh={() => fetchHealth(false)} loading={loading && !health} />
      }
      focal={
        <FeatureKpiGrid
          dataTour="salud-iot-kpis"
          loading={loading && !health}
          pulse
          pulseMeta={{ gateway: 'salud-iot' }}
          items={kpiItems}
        />
      }
      meta={thresholdMin ? `Umbral de conexión: ${thresholdMin} min` : undefined}
    >
      {error && (
        <div className="error">
          <p>{error}</p>
          <button type="button" onClick={fetchHealth}>Reintentar</button>
        </div>
      )}

      {gateways.length > 0 && (
        <div className="section-card" data-tour="salud-iot-gateways">
          <h2 className="exec-section-title">Conectores de red</h2>
          <p className="exec-section-desc">Puntos de enlace que reciben datos de los sensores</p>
          <div className="eco-grid-2">
            {gateways.map((g) => (
              <div key={g.id} className={`exec-sensor-card${g.online ? '' : ' is-offline'}`}>
                <div className="exec-sensor-card-head">
                  <div>
                    <strong>{g.name || 'Conector'}</strong>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', marginTop: '0.125rem' }}>
                      Conector de red
                    </div>
                  </div>
                  <Badge variant={g.online ? 'success' : 'danger'}>
                    {g.online ? 'En línea' : 'Sin conexión'}
                  </Badge>
                </div>
                <div className="exec-sensor-highlight">
                  <div className="exec-sensor-stat">
                    <span className="exec-sensor-stat-label">Última conexión</span>
                    <span>{fmtDate(g.lastSeenAt)}</span>
                  </div>
                  {g.location && (
                    <div className="exec-sensor-stat">
                      <span className="exec-sensor-stat-label">Ubicación</span>
                      <span>{g.location}</span>
                    </div>
                  )}
                </div>
                <TechnicalDetails summary="Detalle técnico">
                  <dl>
                    <dt>ID conector</dt>
                    <dd>{g.gatewayId || g.id}</dd>
                  </dl>
                </TechnicalDetails>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && !health ? (
        <div className="loading">Cargando estado de sensores…</div>
      ) : sensors.length === 0 ? (
        <EmptyState
          title="Sin sensores registrados"
          description="Asocie equipos de medición para monitorear su disponibilidad y lecturas."
        />
      ) : (
        <div className="section-card" data-tour="salud-iot-sensores">
          <h2 className="exec-section-title">Sensores de medición</h2>
          <p className="exec-section-desc">Disponibilidad y últimas lecturas de cada punto de medición</p>
          <div className="eco-grid-2">
            {sensors.map((s) => (
              <div key={s.id} className={`exec-sensor-card${s.online ? '' : ' is-offline'}`}>
                <div className="exec-sensor-card-head">
                  <div>
                    <strong>{s.name || 'Sensor'}</strong>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-tertiary)', marginTop: '0.125rem' }}>
                      {TYPE_LABELS[s.type] || s.type}
                    </div>
                  </div>
                  <Badge variant={s.online ? 'success' : 'danger'}>
                    {s.online ? 'En línea' : 'Sin conexión'}
                  </Badge>
                </div>
                <div className="exec-sensor-highlight">
                  <div className="exec-sensor-stat">
                    <span className="exec-sensor-stat-label">Última lectura</span>
                    <MetricValue value={s.last_value ?? '—'} unit={s.unit || ''} size="compact" as="span" />
                  </div>
                  <div className="exec-sensor-stat">
                    <span className="exec-sensor-stat-label">Calidad de señal</span>
                    <span>{signalLabel(s.lora_last_rssi)}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <UplinkAgeChip lastUplinkAt={s.lora_last_seen_at} />
                </div>
                {s.location && (
                  <span className="exec-equipment-location" style={{ marginBottom: '0.5rem' }}>
                    <Icon name="building2" size={14} strokeWidth={1.75} aria-hidden />
                    {s.location}
                  </span>
                )}
                <TechnicalDetails summary="Detalle técnico">
                  <dl>
                    <dt>Último reporte</dt>
                    <dd>{fmtDate(s.lora_last_seen_at)}</dd>
                    <dt>Señal (RSSI)</dt>
                    <dd>{s.lora_last_rssi != null ? `${s.lora_last_rssi} dBm` : '—'}</dd>
                    <dt>Relación señal/ruido</dt>
                    <dd>{s.lora_last_snr != null ? `${s.lora_last_snr} dB` : '—'}</dd>
                    <dt>Reportes 24 h</dt>
                    <dd>{s.uplinks_24h ?? 0}</dd>
                  </dl>
                </TechnicalDetails>
              </div>
            ))}
          </div>
        </div>
      )}

      {health?.recentUplinks?.length > 0 && (
        <UplinkPulse pulseKey={pulseKey}>
          <div className="section-card">
            <h2 className="exec-section-title">Actividad reciente</h2>
            <p className="exec-section-desc">Últimos reportes recibidos desde los sensores</p>
            <ul className="exec-activity-feed">
              {health.recentUplinks.slice(0, 10).map((u) => (
                <li key={u.id}>
                  <Icon name="radar" size={16} style={{ color: 'var(--success-500)', flexShrink: 0 }} />
                  <div className="exec-activity-body">
                    <span className="exec-activity-title">{u.sensor_name || 'Equipo sin nombre'}</span>
                    <span className="exec-activity-meta">{fmtDate(u.received_at)}</span>
                  </div>
                  <TechnicalDetails summary="Técnico" className="exec-tech-details--compact">
                    <dl>
                      <dt>Señal</dt>
                      <dd>{u.rssi != null ? `${u.rssi} dBm` : '—'}</dd>
                      <dt>ID</dt>
                      <dd>{u.dev_eui}</dd>
                    </dl>
                  </TechnicalDetails>
                </li>
              ))}
            </ul>
          </div>
        </UplinkPulse>
      )}
    </EcoViewShell>
  );
}
