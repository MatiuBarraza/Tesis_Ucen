import React, { useState, useEffect, useCallback } from 'react';
import {
  listWaterAlerts,
  acknowledgeWaterAlert,
  evaluateWaterAlerts,
} from '../../services/sustainability.api';
import { useToast } from '../../context/ToastContext';
import GrafanaPanel from '../analytics/GrafanaPanel';
import { EcoViewShell } from '../../components/ui/eco';
import { Button } from '../../components/ui';
import FeatureKpiGrid from '../../features/shared/FeatureKpiGrid';
import ViewToolbar from '../../features/shared/ViewToolbar';
import './WaterAlertsView.css';

const TYPE_LABELS = {
  fuga: 'Posible fuga',
  consumo_alto: 'Consumo elevado',
  anomalia: 'Anomalía',
};

export default function WaterAlertsView({ onBack, isAdmin, onAlertsChange }) {
  const { pushToast } = useToast();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [filter, setFilter] = useState('active');

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const params =
        filter === 'active'
          ? { acknowledged: false }
          : filter === 'history'
            ? { acknowledged: true }
            : {};
      const data = await listWaterAlerts(params);
      setAlerts(data.alerts || []);
      setLastUpdated(new Date());
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'Error al cargar alertas');
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }, [filter, pushToast]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const acknowledge = async (id) => {
    try {
      await acknowledgeWaterAlert(id);
      pushToast('success', 'Alerta reconocida');
      fetchAlerts();
      onAlertsChange?.();
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'Error al reconocer');
    }
  };

  const evaluate = async () => {
    try {
      await evaluateWaterAlerts();
      pushToast('success', 'Evaluación completada');
      fetchAlerts();
      onAlertsChange?.();
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'Error en evaluación');
    }
  };

  const activeCount = alerts.filter((a) => !a.acknowledged).length;
  const leakCount = alerts.filter((a) => !a.acknowledged && a.type === 'fuga').length;

  return (
    <div className="water-alerts-page" data-tour="alertas-agua">
      <EcoViewShell
        onBack={onBack}
        headerActions={
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <ViewToolbar
              lastUpdated={lastUpdated}
              onRefresh={fetchAlerts}
              loading={loading}
            />
            {isAdmin ? (
              <Button type="button" variant="secondary" size="sm" onClick={evaluate}>
                Evaluar ahora
              </Button>
            ) : null}
          </div>
        }
        focal={
          <FeatureKpiGrid
            dataTour="alertas-agua-kpis"
            loading={loading}
            items={[
              {
                label: 'Alertas activas',
                value: activeCount,
                unit: activeCount === 1 ? 'evento' : 'eventos',
                iconName: 'triangleAlert',
                variant: 'focal',
              },
              {
                label: 'Posibles fugas',
                value: leakCount,
                unit: leakCount === 1 ? 'caso' : 'casos',
                iconName: 'droplets',
              },
              {
                label: 'Total registradas',
                value: alerts.length,
                unit: '',
                iconName: 'clipboardList',
              },
            ]}
          />
        }
      >
        <div className="water-alerts-toolbar">
          <div className="time-range-picker">
            {[
              { key: 'active', label: 'Activas' },
              { key: 'history', label: 'Historial' },
              { key: 'all', label: 'Todas' },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                className={`time-range-btn ${filter === f.key ? 'active' : ''}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <GrafanaPanel
          title="Eventos de consumo de agua"
          subtitle="Detección automática de fugas, picos inusuales y patrones anómalos."
          loading={loading}
          empty={!loading && alerts.length === 0}
          emptyTitle="Sin alertas de agua"
          emptyDescription="El sistema evaluará automáticamente los sensores. Si hay consumo anómalo, aparecerá aquí."
        >
          <div className="water-alerts-table-wrap" data-tour="alertas-agua-lista">
            <table className="readings-table water-alerts-table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Sensor</th>
                  <th>Valor (L)</th>
                  <th>Umbral ref.</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.id} className={a.acknowledged ? 'acknowledged' : 'active-row'}>
                    <td>
                      <span className={`water-alert-type type-${a.type}`}>
                        {TYPE_LABELS[a.type] || a.type}
                      </span>
                    </td>
                    <td>{a.sensor_name || '—'}</td>
                    <td><strong>{a.observed_value}</strong></td>
                    <td>{a.threshold_value ?? '—'}</td>
                    <td>{new Date(a.triggered_at).toLocaleString('es-CL')}</td>
                    <td>
                      <span className={`lora-pill ${a.acknowledged ? 'offline' : 'online'}`}>
                        {a.acknowledged ? 'Reconocida' : 'Activa'}
                      </span>
                    </td>
                    <td>
                      {!a.acknowledged && (
                        <button type="button" className="btn-apply-range btn-sm" onClick={() => acknowledge(a.id)}>
                          Reconocer
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GrafanaPanel>
      </EcoViewShell>
    </div>
  );
}
