import React, { useState, useCallback, useMemo } from 'react';
import { getLoraInventory } from '../../services/iot.api';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { useLoraLiveRefresh } from '../../hooks/useLoraLiveRefresh';
import GrafanaPanel from '../../components/analytics/GrafanaPanel';
import { EcoViewShell, MetricValue, UplinkAgeChip, UplinkPulse } from '../../components/ui/eco';
import { Badge, Input, Select } from '../../components/ui';
import { Icon } from '../../components/ui/Icon';
import { useUplinkPulseKey } from '../../hooks/useUplinkPulseKey';
import FeatureKpiGrid from '../shared/FeatureKpiGrid';
import ViewToolbar from '../shared/ViewToolbar';
import TechnicalDetails from '../shared/TechnicalDetails';
import '../eco-feature-view.css';
import './IotInventoryView.css';

const TYPE_LABELS = {
  electricity: 'Medidor eléctrico',
  water: 'Medidor de agua',
  water_gray: 'Aguas grises',
  water_potable: 'Agua potable',
  sensor: 'Sensor',
  medidor: 'Medidor',
  gateway: 'Conector de red',
  device: 'Equipo de medición',
  luminaria: 'Luminaria',
  valvula_agua: 'Válvula de agua',
  temperature: 'Temperatura',
  humidity: 'Humedad',
};

function typeLabel(type) {
  if (!type) return 'Equipo de medición';
  return TYPE_LABELS[type] || type;
}

function signalQuality(rssi) {
  if (rssi == null) return 'Sin datos';
  if (rssi >= -75) return 'Excelente';
  if (rssi >= -90) return 'Buena';
  if (rssi >= -105) return 'Regular';
  return 'Débil';
}

function EquipmentCard({ item, onCopyId }) {
  const isGateway = item.kind === 'gateway';
  const idLabel = isGateway ? item.gatewayId || item.id : item.devEui || item.id;

  return (
    <article className={`exec-equipment-card ${item.online ? 'is-online' : 'is-offline'}`}>
      <header className="exec-equipment-head">
        <div className="exec-equipment-title">
          <span className="exec-equipment-name">{item.name}</span>
          <span className="exec-equipment-type">
            {isGateway ? 'Conector de red' : typeLabel(item.sensorType || item.type) || item.applicationName || 'Equipo de medición'}
          </span>
        </div>
        <Badge variant={item.online ? 'success' : 'danger'}>
          {item.online ? 'En línea' : 'Sin conexión'}
        </Badge>
      </header>

      {!isGateway && (
        <div className="exec-equipment-reading">
          <span className="exec-equipment-reading-label">Última lectura</span>
          <MetricValue value={item.lastValue ?? '—'} unit={item.unit} size="metric" as="div" />
        </div>
      )}

      {item.location && (
        <span className="exec-equipment-location">
          <Icon name="building2" size={14} strokeWidth={1.75} aria-hidden />
          {item.location}
        </span>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <UplinkAgeChip lastUplinkAt={item.lastSeenAt} />
        {!isGateway && item.uplinks24h != null && (
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
            {item.uplinks24h} reportes en 24 h
          </span>
        )}
      </div>

      <TechnicalDetails summary="Ver detalle técnico">
        <dl>
          <dt>Identificador</dt>
          <dd>
            <button type="button" className="iot-deveui mono" onClick={() => onCopyId(idLabel)} title="Copiar ID">
              {idLabel}
            </button>
          </dd>
          {!isGateway && item.rssi != null && (
            <>
              <dt>Calidad de señal</dt>
              <dd>{signalQuality(item.rssi)} ({item.rssi} dBm)</dd>
            </>
          )}
          {!isGateway && item.snr != null && (
            <>
              <dt>Relación señal/ruido</dt>
              <dd>{item.snr} dB</dd>
            </>
          )}
          {!isGateway && item.deviceProfileName && (
            <>
              <dt>Perfil de dispositivo</dt>
              <dd>{item.deviceProfileName}</dd>
            </>
          )}
          {isGateway && item.lastSeenAt && (
            <>
              <dt>Última conexión</dt>
              <dd>{new Date(item.lastSeenAt).toLocaleString('es-CL')}</dd>
            </>
          )}
        </dl>
      </TechnicalDetails>
    </article>
  );
}

export default function IotInventoryView({ onBack }) {
  const { darkMode } = useTheme();
  const { pushToast } = useToast();
  const { pulseKey } = useUplinkPulseKey();

  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [kindFilter, setKindFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  const fetchInventory = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await getLoraInventory();
      setInventory(data);
    } catch (err) {
      setInventory({
        error: true,
        message: err.response?.data?.message || err.message,
        summary: {},
        gateways: [],
        devices: [],
        recentUplinks: [],
      });
    } finally {
      setLoading(false);
      setLastUpdated(new Date());
    }
  }, []);

  useLoraLiveRefresh(fetchInventory, []);

  const summary = inventory?.summary || {};
  const gateways = inventory?.gateways || [];
  const devices = inventory?.devices || [];
  const mqtt = inventory?.automation?.mqtt;
  const chirpstack = inventory?.chirpstack || {};
  const onlineThresholdMin = inventory?.automation?.onlineThresholdMinutes;

  const filteredGateways = useMemo(() => {
    return gateways.filter((item) => {
      if (statusFilter === 'online' && !item.online) return false;
      if (statusFilter === 'offline' && item.online) return false;
      if (search) {
        const q = search.toLowerCase();
        const fields = [item.name, item.id, item.gatewayId, item.location].filter(Boolean);
        if (!fields.some((v) => String(v).toLowerCase().includes(q))) return false;
      }
      return true;
    });
  }, [gateways, statusFilter, search]);

  const filteredDevices = useMemo(() => {
    return devices.filter((item) => {
      if (statusFilter === 'online' && !item.online) return false;
      if (statusFilter === 'offline' && item.online) return false;
      if (search) {
        const q = search.toLowerCase();
        const fields = [item.name, item.id, item.devEui, item.location, item.applicationName].filter(Boolean);
        if (!fields.some((v) => String(v).toLowerCase().includes(q))) return false;
      }
      return true;
    });
  }, [devices, statusFilter, search]);

  const copyId = (id) => {
    if (!id) return;
    navigator.clipboard?.writeText(id).then(
      () => pushToast('success', 'Identificador copiado'),
      () => pushToast('error', 'No se pudo copiar')
    );
  };

  const hasAnyData = gateways.length > 0 || devices.length > 0;
  const showGateways = kindFilter !== 'device';
  const showDevices = kindFilter !== 'gateway';

  const networkOk = chirpstack.connected && (!mqtt?.enabled || mqtt.connected);
  const kpiItems = [
    {
      label: 'Equipos conectados',
      value: summary.devicesTotal > 0 ? `${summary.devicesOnline}/${summary.devicesTotal}` : '—',
      unit: 'medidores',
      iconName: 'radar',
      variant: 'focal',
    },
    {
      label: 'Conectores de red',
      value: summary.gatewaysTotal > 0 ? `${summary.gatewaysOnline}/${summary.gatewaysTotal}` : '—',
      unit: 'activos',
      iconName: 'network',
    },
    {
      label: 'Actividad 24 h',
      value: summary.uplinks24h ?? '—',
      unit: 'reportes',
      iconName: 'activity',
    },
    {
      label: 'Estado de red',
      value: networkOk ? 'Operativa' : chirpstack.configured ? 'Con incidencias' : 'Sin configurar',
      unit: '',
      iconName: networkOk ? 'ok' : 'warn',
      resource: networkOk ? 'iot' : undefined,
    },
  ];

  return (
    <div className={`iot-inventory eco-animate-fade-up ${darkMode ? 'dark' : ''}`} data-tour="inventario-iot">
      <EcoViewShell
        onBack={onBack}
        headerActions={
          <ViewToolbar lastUpdated={lastUpdated} onRefresh={() => fetchInventory(false)} loading={loading} />
        }
        focal={
          <FeatureKpiGrid
            dataTour="inventario-iot-kpis"
            loading={loading && !inventory}
            pulse
            pulseMeta={{ gateway: 'inventario' }}
            items={kpiItems}
          />
        }
        meta={onlineThresholdMin ? `Umbral de conexión: ${onlineThresholdMin} min` : undefined}
      >
        {inventory?.error && <div className="error-inline">{inventory.message}</div>}
        {inventory?.notice && <div className="iot-notice">{inventory.notice}</div>}
        {chirpstack.configured && !chirpstack.connected && chirpstack.error && (
          <div className="iot-notice iot-notice-error">
            No se pudo establecer conexión con el servidor de red. Revise la configuración del servidor.
          </div>
        )}

        <GrafanaPanel
          title="Estado de conexión"
          subtitle="Servicios que mantienen la red de medición en operación"
        >
          <div className="exec-network-status">
            <span className={`exec-network-pill ${chirpstack.connected ? 'is-ok' : chirpstack.configured ? 'is-error' : 'is-warn'}`}>
              <Icon name={chirpstack.connected ? 'ok' : 'warn'} size={16} />
              {chirpstack.connected
                ? 'Servidor de red conectado'
                : chirpstack.configured
                  ? 'Servidor de red no disponible'
                  : 'Servidor de red sin configurar'}
            </span>
            {mqtt?.enabled && (
              <span className={`exec-network-pill ${mqtt.connected ? 'is-ok' : 'is-error'}`}>
                <Icon name={mqtt.connected ? 'wifi' : 'wifiOff'} size={16} />
                {mqtt.connected ? 'Canal de datos activo' : 'Canal de datos inactivo'}
              </span>
            )}
          </div>
          {(chirpstack.error || mqtt?.url) && (
            <TechnicalDetails summary="Configuración técnica" className="exec-tech-details--inline">
              <dl>
                {chirpstack.error && (
                  <>
                    <dt>Error servidor</dt>
                    <dd>{chirpstack.error}</dd>
                  </>
                )}
                {mqtt?.url && (
                  <>
                    <dt>Broker MQTT</dt>
                    <dd>{mqtt.url}</dd>
                  </>
                )}
                {onlineThresholdMin != null && (
                  <>
                    <dt>Umbral en línea</dt>
                    <dd>{onlineThresholdMin} minutos</dd>
                  </>
                )}
              </dl>
            </TechnicalDetails>
          )}
        </GrafanaPanel>

        <div className="exec-filter-bar" data-tour="inventario-iot-filtros">
          <Input
            type="search"
            label="Buscar"
            placeholder="Nombre, ubicación o identificador…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            prefix={<Icon name="search" size={16} strokeWidth={1.75} />}
          />
          <Select
            label="Tipo"
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
          >
            <option value="all">Todos los equipos</option>
            <option value="gateway">Solo conectores</option>
            <option value="device">Solo medidores</option>
          </Select>
          <Select
            label="Estado"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">Todos</option>
            <option value="online">En línea</option>
            <option value="offline">Sin conexión</option>
          </Select>
        </div>

        {showGateways && (
          <GrafanaPanel
            title="Conectores de red"
            subtitle="Puntos de enlace que reciben datos de los medidores"
            loading={loading && !inventory}
            empty={!loading && gateways.length === 0}
            emptyTitle="Sin conectores registrados"
            emptyDescription="No hay conectores de red disponibles. Verifique la configuración del servidor."
          >
            {gateways.length > 0 && (
              <div className="exec-equipment-grid" data-tour="inventario-iot-equipos">
                {filteredGateways.length === 0 ? (
                  <p className="iot-empty-hint">Ningún conector coincide con los filtros.</p>
                ) : (
                  filteredGateways.map((g) => (
                    <EquipmentCard key={g.id} item={g} onCopyId={copyId} />
                  ))
                )}
              </div>
            )}
          </GrafanaPanel>
        )}

        {showDevices && (
          <GrafanaPanel
            title="Medidores y sensores"
            subtitle="Equipos de medición con telemetría en tiempo real"
            loading={loading && !inventory}
            empty={!loading && devices.length === 0}
            emptyTitle="Sin equipos registrados"
            emptyDescription="No hay medidores disponibles. Registre equipos en el servidor de red."
          >
            {devices.length > 0 && (
              <div className="exec-equipment-grid" data-tour="inventario-iot-equipos">
                {filteredDevices.length === 0 ? (
                  <p className="iot-empty-hint">Ningún equipo coincide con los filtros.</p>
                ) : (
                  filteredDevices.map((d) => (
                    <EquipmentCard key={d.id || d.devEui} item={d} onCopyId={copyId} />
                  ))
                )}
              </div>
            )}
          </GrafanaPanel>
        )}

        <UplinkPulse pulseKey={pulseKey} className="iot-uplink-panel-wrap">
          <GrafanaPanel
            title="Actividad reciente"
            subtitle="Últimos reportes recibidos desde los equipos de medición"
            loading={loading && !inventory}
            empty={!loading && !(inventory?.recentUplinks?.length)}
            emptyTitle="Sin actividad reciente"
            emptyDescription="No se han recibido reportes. Verifique la conexión de red y los equipos."
          >
            {inventory?.recentUplinks?.length > 0 && (
              <ul className="exec-activity-feed">
                {inventory.recentUplinks.slice(0, 15).map((u) => (
                  <li key={u.id}>
                    <Icon name="radar" size={16} style={{ color: 'var(--success-500)', flexShrink: 0 }} />
                    <div className="exec-activity-body">
                      <span className="exec-activity-title">{u.sensor_name || 'Equipo sin nombre'}</span>
                      <span className="exec-activity-meta">
                        {new Date(u.received_at).toLocaleString('es-CL')}
                      </span>
                    </div>
                    <UplinkAgeChip lastUplinkAt={u.received_at} />
                    <TechnicalDetails summary="Técnico" className="exec-tech-details--compact">
                      <dl>
                        <dt>ID equipo</dt>
                        <dd>{u.dev_eui}</dd>
                        <dt>Contador</dt>
                        <dd>{u.f_cnt ?? '—'}</dd>
                        <dt>Señal</dt>
                        <dd>{u.rssi != null ? `${u.rssi} dBm` : '—'}</dd>
                      </dl>
                    </TechnicalDetails>
                  </li>
                ))}
              </ul>
            )}
          </GrafanaPanel>
        </UplinkPulse>

        {!loading && !hasAnyData && !inventory?.error && (
          <GrafanaPanel title="Sin equipos en la red" subtitle="No se encontraron conectores ni medidores.">
            <p className="iot-empty-hint">
              Verifique que el servidor de red esté activo y que existan equipos registrados en la plataforma.
            </p>
          </GrafanaPanel>
        )}
      </EcoViewShell>
    </div>
  );
}
