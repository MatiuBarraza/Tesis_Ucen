import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useRealtime } from '../../context/RealtimeContext';
import { BackButton } from '../../components/ui/eco';
import usePaginatedList from '../../hooks/usePaginatedList';
import ConfigBreadcrumb from './ConfigBreadcrumb';
import '../../features/gestion/legacy-admin.css';

function filterThreshold(t, q) {
  if (!q) return true;
  return (
    (t.sensor_name || '').toLowerCase().includes(q)
    || (t.threshold_type || '').toLowerCase().includes(q)
  );
}

export default function ConfigAlertsView({ onBackToSystem, onGoHome, isAdmin }) {
  const { pushToast } = useToast();
  const { openConfirm } = useConfirm();
  const { subscribe } = useRealtime();

  const [alertThresholds, setAlertThresholds] = useState([]);
  const [alertHistory, setAlertHistory] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [newThreshold, setNewThreshold] = useState({ sensor_id: '', threshold_type: 'daily', value_limit: 100 });
  const [sensorsForAlerts, setSensorsForAlerts] = useState([]);

  const {
    search: thresholdsSearch,
    setSearch: setThresholdsSearch,
    page: thresholdsPage,
    setPage: setThresholdsPage,
    perPage: thresholdsPerPage,
    setPerPage: setThresholdsPerPage,
    filteredItems: filteredThresholds,
    paginatedItems: paginatedThresholds,
    totalPages: thresholdsTotalPages,
    renderPagination: renderThresholdsPagination,
  } = usePaginatedList({
    items: alertThresholds,
    filterFn: filterThreshold,
    initialPerPage: 5,
    perPageOptions: [5, 10],
  });

  const {
    page: alertHistoryPage,
    setPage: setAlertHistoryPage,
    perPage: alertHistoryPerPage,
    setPerPage: setAlertHistoryPerPage,
    paginatedItems: paginatedAlertHistory,
    totalPages: alertHistoryTotalPages,
    renderPagination: renderAlertHistoryPagination,
  } = usePaginatedList({
    items: alertHistory,
    initialPerPage: 5,
    perPageOptions: [5, 10, 20],
  });

  const fetchSensorsForAlerts = useCallback(async () => {
    try {
      const r = await apiClient.get('/api/data');
      setSensorsForAlerts(r.data?.sensors || []);
    } catch {
      setSensorsForAlerts([]);
    }
  }, []);

  const fetchAlertThresholds = useCallback(async () => {
    try {
      setAlertsLoading(true);
      const r = await apiClient.get('/api/alerts/thresholds');
      setAlertThresholds(r.data?.thresholds || []);
    } catch {
      setAlertThresholds([]);
    } finally {
      setAlertsLoading(false);
    }
  }, []);

  const fetchAlertHistory = useCallback(async () => {
    try {
      const r = await apiClient.get('/api/alerts/history');
      setAlertHistory(r.data?.alerts || []);
    } catch {
      setAlertHistory([]);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    fetchAlertThresholds();
    fetchAlertHistory();
    fetchSensorsForAlerts();
  }, [isAdmin, fetchAlertThresholds, fetchAlertHistory, fetchSensorsForAlerts]);

  useEffect(() => {
    const unsubAlert = subscribe('alert:new', () => {
      if (isAdmin) fetchAlertHistory();
    });
    return () => unsubAlert();
  }, [subscribe, isAdmin, fetchAlertHistory]);

  const createAlertThreshold = async () => {
    try {
      await apiClient.post('/api/alerts/thresholds', {
        sensor_id: parseInt(newThreshold.sensor_id, 10) || null,
        threshold_type: newThreshold.threshold_type,
        value_limit: parseFloat(newThreshold.value_limit),
        unit: 'kWh',
      });
      pushToast('success', 'Umbral creado');
      setNewThreshold({ sensor_id: '', threshold_type: 'daily', value_limit: 100 });
      fetchAlertThresholds();
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'Error al crear umbral');
    }
  };

  const deleteAlertThreshold = (id) => {
    openConfirm({
      title: 'Eliminar umbral',
      message: '¿Eliminar este umbral de alerta?',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await apiClient.delete(`/api/alerts/thresholds/${id}`);
          pushToast('success', 'Umbral eliminado');
          fetchAlertThresholds();
        } catch (err) {
          pushToast('error', err.response?.data?.message || 'Error al eliminar');
        }
      },
    });
  };

  const evaluateAlerts = async () => {
    try {
      await apiClient.post('/api/alerts/evaluate', {});
      pushToast('success', 'Evaluación completada');
      fetchAlertHistory();
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'Error al evaluar');
    }
  };

  if (!isAdmin) {
    return (
      <div className="general-settings-section">
        <BackButton onBack={onBackToSystem} label="Volver a ajustes" />
        <p>No tienes permisos para acceder a esta sección.</p>
      </div>
    );
  }

  return (
    <div className="general-settings-section" data-tour="configuracion-alertas">
      <BackButton onBack={onBackToSystem} label="Volver a ajustes" />
      <ConfigBreadcrumb current="Alertas" onGoHome={onGoHome} onGoSystem={onBackToSystem} />
      <h1 className="general-settings-title">Alertas y umbrales</h1>

      <div className="alerts-panel" data-tour="configuracion-alertas-umbrales">
        <div className="settings-panel">
          <h2>Nuevo umbral</h2>
          <div className="alert-form-row">
            <div className="form-group">
              <label>Sensor</label>
              <select
                value={newThreshold.sensor_id}
                onChange={(e) => setNewThreshold({ ...newThreshold, sensor_id: e.target.value })}
              >
                <option value="">Seleccionar...</option>
                {sensorsForAlerts.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.type})</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Período</label>
              <select
                value={newThreshold.threshold_type}
                onChange={(e) => setNewThreshold({ ...newThreshold, threshold_type: e.target.value })}
              >
                <option value="daily">Diario</option>
                <option value="weekly">Semanal</option>
                <option value="monthly">Mensual</option>
              </select>
            </div>
            <div className="form-group">
              <label>Límite (kWh o L)</label>
              <input
                type="number"
                min="0"
                value={newThreshold.value_limit}
                onChange={(e) => setNewThreshold({ ...newThreshold, value_limit: e.target.value })}
              />
            </div>
            <button type="button" className="btn-save-changes" onClick={createAlertThreshold}>Crear umbral</button>
          </div>
        </div>

        <div className="settings-panel">
          <div className="panel-header-row">
            <h2>Umbrales activos</h2>
            <div className="table-toolbar" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Buscar sensor..."
                value={thresholdsSearch}
                onChange={(e) => { setThresholdsSearch(e.target.value); setThresholdsPage(1); }}
                className="table-search-input"
                style={{ minWidth: '140px' }}
              />
              <button type="button" className="btn-save-changes" onClick={evaluateAlerts}>Evaluar ahora</button>
            </div>
          </div>
          {alertsLoading ? (
            <div className="loading">Cargando...</div>
          ) : (
            <>
              <div className="thresholds-list">
                {filteredThresholds.length === 0 ? (
                  <p className="no-data">No hay umbrales configurados.</p>
                ) : (
                  paginatedThresholds.map((t) => (
                    <div key={t.id} className="threshold-row">
                      <span>
                        {t.sensor_name || 'Sensor'} · {t.threshold_type} · límite {t.value_limit} {t.unit}
                      </span>
                      <button type="button" className="btn-action btn-delete" onClick={() => deleteAlertThreshold(t.id)}>
                        Eliminar
                      </button>
                    </div>
                  ))
                )}
              </div>
              {renderThresholdsPagination(
                thresholdsPage,
                setThresholdsPage,
                thresholdsTotalPages,
                thresholdsPerPage,
                setThresholdsPerPage,
                filteredThresholds.length,
                [5, 10],
              )}
            </>
          )}
        </div>

        <div className="settings-panel">
          <h2>Historial de alertas</h2>
          <div className="alert-history-list">
            {alertHistory.length === 0 ? (
              <p className="no-data">No hay alertas disparadas.</p>
            ) : (
              <>
                {paginatedAlertHistory.map((a) => (
                  <div key={a.id} className="alert-history-row">
                    <span>
                      {a.sensor_name} superó el umbral: {parseFloat(a.value_observed).toFixed(1)} &gt; {parseFloat(a.limit_value).toFixed(1)}
                    </span>
                    <span className="alert-date">{new Date(a.triggered_at).toLocaleString('es-ES')}</span>
                  </div>
                ))}
                {renderAlertHistoryPagination(
                  alertHistoryPage,
                  setAlertHistoryPage,
                  alertHistoryTotalPages,
                  alertHistoryPerPage,
                  setAlertHistoryPerPage,
                  alertHistory.length,
                  [5, 10, 20],
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
