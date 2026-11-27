import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { BackButton } from '../../components/ui/eco';
import ConfigBreadcrumb from './ConfigBreadcrumb';
import '../../features/gestion/legacy-admin.css';

export default function ConfigAuditView({ onBackToSystem, onGoHome, isAdmin }) {
  const { pushToast } = useToast();

  const [auditLog, setAuditLog] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditFilters, setAuditFilters] = useState({ entity: '', userId: '', action: '', from: '', to: '' });
  const [auditPage, setAuditPage] = useState(1);
  const [auditPerPage, setAuditPerPage] = useState(5);
  const [auditTotal, setAuditTotal] = useState(0);

  const fetchAuditLog = useCallback(async () => {
    try {
      setAuditLoading(true);
      const params = { page: auditPage, perPage: auditPerPage };
      if (auditFilters.entity) params.entity = auditFilters.entity;
      if (auditFilters.userId) params.userId = auditFilters.userId;
      if (auditFilters.action) params.action = auditFilters.action;
      if (auditFilters.from) params.from = auditFilters.from;
      if (auditFilters.to) params.to = auditFilters.to;
      const r = await apiClient.get('/api/audit', { params });
      setAuditLog(r.data?.auditLog || []);
      setAuditTotal(r.data?.pagination?.total || 0);
    } catch {
      setAuditLog([]);
      setAuditTotal(0);
    } finally {
      setAuditLoading(false);
    }
  }, [auditPage, auditPerPage, auditFilters]);

  useEffect(() => {
    if (isAdmin) fetchAuditLog();
  }, [isAdmin, fetchAuditLog]);

  const exportAuditLog = async () => {
    try {
      const params = new URLSearchParams();
      if (auditFilters.entity) params.append('entity', auditFilters.entity);
      if (auditFilters.userId) params.append('userId', auditFilters.userId);
      if (auditFilters.action) params.append('action', auditFilters.action);
      if (auditFilters.from) params.append('from', auditFilters.from);
      if (auditFilters.to) params.append('to', auditFilters.to);
      const r = await apiClient.get(`/api/audit/export?${params.toString()}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([r.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'audit_log.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      pushToast('success', 'Exportación descargada');
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'Error al exportar');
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

  const totalPages = Math.ceil(auditTotal / auditPerPage) || 1;

  return (
    <div className="general-settings-section" data-tour="configuracion-auditoria">
      <BackButton onBack={onBackToSystem} label="Volver a ajustes" />
      <ConfigBreadcrumb current="Registro de auditoría" onGoHome={onGoHome} onGoSystem={onBackToSystem} />
      <h1 className="general-settings-title">Registro de auditoría</h1>
      <p className="form-hint" style={{ marginBottom: '1rem' }}>
        Historial de acciones en el sistema (quién hizo qué y cuándo).
      </p>

      <div className="audit-filters-row" data-tour="configuracion-auditoria-filtros" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', alignItems: 'flex-end' }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Entidad</label>
          <select
            value={auditFilters.entity}
            onChange={(e) => setAuditFilters({ ...auditFilters, entity: e.target.value })}
            style={{ padding: '0.4rem 0.6rem' }}
          >
            <option value="">Todas</option>
            <option value="users">Usuarios</option>
            <option value="auth">Auth</option>
            <option value="edificios">Edificios</option>
            <option value="tickets">Tickets</option>
            <option value="company_settings">Empresa</option>
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Acción</label>
          <select
            value={auditFilters.action}
            onChange={(e) => setAuditFilters({ ...auditFilters, action: e.target.value })}
            style={{ padding: '0.4rem 0.6rem' }}
          >
            <option value="">Todas</option>
            <option value="create">Crear</option>
            <option value="update">Actualizar</option>
            <option value="delete">Eliminar</option>
            <option value="login">Login</option>
          </select>
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Desde</label>
          <input
            type="date"
            value={auditFilters.from}
            onChange={(e) => setAuditFilters({ ...auditFilters, from: e.target.value })}
            style={{ padding: '0.4rem 0.6rem' }}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Hasta</label>
          <input
            type="date"
            value={auditFilters.to}
            onChange={(e) => setAuditFilters({ ...auditFilters, to: e.target.value })}
            style={{ padding: '0.4rem 0.6rem' }}
          />
        </div>
        <button type="button" className="btn-save-changes" onClick={() => { setAuditPage(1); fetchAuditLog(); }}>
          Aplicar filtros
        </button>
        <button type="button" className="btn-save-changes" onClick={exportAuditLog}>Exportar CSV</button>
      </div>

      {auditLoading ? (
        <div className="loading">Cargando auditoría...</div>
      ) : (
        <div className="projections-table-wrap" data-tour="configuracion-auditoria-tabla">
          <table className="projections-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Usuario</th>
                <th>Acción</th>
                <th>Entidad</th>
                <th>ID</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {auditLog.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center', padding: '1.5rem' }}>No hay registros de auditoría</td>
                </tr>
              ) : (
                auditLog.map((row) => (
                  <tr key={row.id}>
                    <td>{row.created_at ? new Date(row.created_at).toLocaleString() : '-'}</td>
                    <td>{row.display_name || row.username || '-'}</td>
                    <td>{row.action}</td>
                    <td>{row.entity}</td>
                    <td>{row.entity_id || '-'}</td>
                    <td>{row.ip_address || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
      {auditTotal > 0 && (
        <div className="table-toolbar" style={{ marginTop: '1rem' }}>
          <span className="table-pagination-info">{auditTotal} registros</span>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button type="button" className="btn-save-changes" disabled={auditPage <= 1} onClick={() => setAuditPage((p) => Math.max(1, p - 1))}>
              Anterior
            </button>
            <span>Página {auditPage} de {totalPages}</span>
            <button type="button" className="btn-save-changes" disabled={auditPage >= totalPages} onClick={() => setAuditPage((p) => p + 1)}>
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
