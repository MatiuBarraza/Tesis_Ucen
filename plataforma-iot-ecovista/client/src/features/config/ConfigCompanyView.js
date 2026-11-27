import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { BackButton } from '../../components/ui/eco';
import ConfigBreadcrumb from './ConfigBreadcrumb';
import '../../features/gestion/legacy-admin.css';

export default function ConfigCompanyView({ onBackToSystem, onGoHome }) {
  const { pushToast } = useToast();

  const [empresaData, setEmpresaData] = useState({
    empresa: '',
    direccion: '',
    telefonos: '',
    identificacion: '',
  });
  const [configBasica, setConfigBasica] = useState({
    zonaHoraria: 'America/Santiago',
    emailBackup: '',
    emailSoporte: '',
    emailFacturacion: '',
    validarCedula: true,
  });
  const [loginImage, setLoginImage] = useState('login-bg-6.jpg');
  const [empresaSaveSuccess, setEmpresaSaveSuccess] = useState(null);
  const [configBasicaSaveSuccess, setConfigBasicaSaveSuccess] = useState(null);
  const [loginImageSaveSuccess, setLoginImageSaveSuccess] = useState(null);
  const [companySettingsLoading, setCompanySettingsLoading] = useState(false);
  const [companySettingsError, setCompanySettingsError] = useState(null);

  const fetchCompanySettings = useCallback(async () => {
    try {
      setCompanySettingsLoading(true);
      setCompanySettingsError(null);
      const response = await apiClient.get('/api/company/settings');
      const s = response.data;
      if (s.empresaData) setEmpresaData(s.empresaData);
      if (s.configBasica) setConfigBasica(s.configBasica);
      if (s.loginImage) setLoginImage(s.loginImage);
    } catch (err) {
      setCompanySettingsError(err.response?.data?.message || 'No se pudieron cargar los ajustes');
    } finally {
      setCompanySettingsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCompanySettings();
  }, [fetchCompanySettings]);

  const saveCompanySection = async (payload, setSuccess) => {
    try {
      await apiClient.put('/api/company/settings', payload);
      setSuccess('Cambios guardados.');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setSuccess(null);
      pushToast('error', err.response?.data?.message || 'Error al guardar');
    }
  };

  return (
    <div className="general-settings-section" data-tour="configuracion-empresa">
      <BackButton onBack={onBackToSystem} label="Volver a ajustes" />
      <ConfigBreadcrumb current="General" onGoHome={onGoHome} onGoSystem={onBackToSystem} />
      <h1 className="general-settings-title">Ajustes generales</h1>
      {companySettingsLoading && (
        <p className="settings-save-msg" style={{ color: '#6c757d' }}>Cargando ajustes...</p>
      )}
      {companySettingsError && (
        <p className="settings-save-msg" style={{ color: '#dc3545' }}>{companySettingsError}</p>
      )}

      <div className="general-settings-grid" data-tour="configuracion-empresa-form">
        <div className="general-settings-col">
          <div className="settings-panel">
            <h2 className="settings-panel-header">Datos de la empresa</h2>
            <div className="settings-panel-body">
              <div className="form-group">
                <label>Empresa</label>
                <input
                  type="text"
                  className="form-input"
                  value={empresaData.empresa}
                  onChange={(e) => setEmpresaData({ ...empresaData, empresa: e.target.value })}
                  placeholder="Ej. Ecovista Inmobiliaria"
                />
              </div>
              <div className="form-group">
                <label>Dirección</label>
                <input
                  type="text"
                  className="form-input"
                  value={empresaData.direccion}
                  onChange={(e) => setEmpresaData({ ...empresaData, direccion: e.target.value })}
                  placeholder="Dirección"
                />
              </div>
              <div className="form-group">
                <label>Teléfonos</label>
                <input
                  type="text"
                  className="form-input"
                  value={empresaData.telefonos}
                  onChange={(e) => setEmpresaData({ ...empresaData, telefonos: e.target.value })}
                  placeholder="+56 ..."
                />
              </div>
              <div className="form-group">
                <label>Identificación</label>
                <input
                  type="text"
                  className="form-input"
                  value={empresaData.identificacion}
                  onChange={(e) => setEmpresaData({ ...empresaData, identificacion: e.target.value })}
                  placeholder="RUT, CUIT, NIT, etc."
                />
                <small className="form-hint">RUT, CUIT, NIT, SAT, RUT, R.T.N</small>
              </div>
              {empresaSaveSuccess && <p className="settings-save-msg success">{empresaSaveSuccess}</p>}
              <div className="settings-panel-actions">
                <button
                  type="button"
                  className="btn-save-changes"
                  onClick={() => saveCompanySection({ empresaData }, setEmpresaSaveSuccess)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 21" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                  Guardar cambios
                </button>
              </div>
            </div>
          </div>

          <div className="settings-panel">
            <h2 className="settings-panel-header">Imagen Login administrador</h2>
            <div className="settings-panel-body">
              <div className="form-group">
                <label>Seleccionar imagen</label>
                <select className="form-input" value={loginImage} onChange={(e) => setLoginImage(e.target.value)}>
                  <option value="login-bg-1.jpg">login-bg-1.jpg</option>
                  <option value="login-bg-2.jpg">login-bg-2.jpg</option>
                  <option value="login-bg-3.jpg">login-bg-3.jpg</option>
                  <option value="login-bg-4.jpg">login-bg-4.jpg</option>
                  <option value="login-bg-5.jpg">login-bg-5.jpg</option>
                  <option value="login-bg-6.jpg">login-bg-6.jpg</option>
                </select>
                <small className="form-hint">
                  Opcional: imagen de fondo para la pantalla de acceso. Por defecto se usa el tema de la plataforma Ecovista.
                </small>
              </div>
              <div className="login-preview-box">
                <div className="login-preview-inner">
                  <img src="/logo-ecovista-inmobiliaria.png" alt="Ecovista" className="login-preview-logo-img" />
                  <svg className="login-preview-icon" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="11" width="18" height="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <div className="login-preview-form">
                    <input type="text" placeholder="Usuario" readOnly className="login-preview-input" />
                    <input type="password" placeholder="Contraseña" readOnly className="login-preview-input" />
                    <button type="button" className="login-preview-btn" disabled>Ingresar al Administrador</button>
                  </div>
                </div>
              </div>
              {loginImageSaveSuccess && <p className="settings-save-msg success">{loginImageSaveSuccess}</p>}
              <div className="settings-panel-actions">
                <button
                  type="button"
                  className="btn-save-changes"
                  onClick={() => saveCompanySection({ loginImage }, setLoginImageSaveSuccess)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 21" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                  Guardar cambios
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="general-settings-col">
          <div className="settings-panel">
            <h2 className="settings-panel-header">Configuración básica</h2>
            <div className="settings-panel-body">
              <div className="form-group">
                <label>Zona Horaria</label>
                <select
                  className="form-input"
                  value={configBasica.zonaHoraria}
                  onChange={(e) => setConfigBasica({ ...configBasica, zonaHoraria: e.target.value })}
                >
                  <option value="America/Santiago">America/Santiago</option>
                  <option value="America/New_York">America/New_York</option>
                  <option value="America/Mexico_City">America/Mexico_City</option>
                  <option value="America/Bogota">America/Bogota</option>
                  <option value="Europe/Madrid">Europe/Madrid</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div className="form-group">
                <label>Email backup</label>
                <input
                  type="email"
                  className="form-input"
                  value={configBasica.emailBackup}
                  onChange={(e) => setConfigBasica({ ...configBasica, emailBackup: e.target.value })}
                  placeholder="backup@ecovista.cl"
                />
              </div>
              <div className="form-group">
                <label>Email Soporte</label>
                <input
                  type="email"
                  className="form-input"
                  value={configBasica.emailSoporte}
                  onChange={(e) => setConfigBasica({ ...configBasica, emailSoporte: e.target.value })}
                  placeholder="soporte@ecovista.cl"
                />
              </div>
              <div className="form-group form-group-checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={configBasica.validarCedula}
                    onChange={(e) => setConfigBasica({ ...configBasica, validarCedula: e.target.checked })}
                  />
                  Validar Cédula/DNI/Rut/Cuit
                </label>
                <span className="help-icon" title="Activar validación de identificación">?</span>
              </div>
              {configBasicaSaveSuccess && <p className="settings-save-msg success">{configBasicaSaveSuccess}</p>}
              <div className="settings-panel-actions">
                <button
                  type="button"
                  className="btn-save-changes"
                  onClick={() => saveCompanySection({ configBasica }, setConfigBasicaSaveSuccess)}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 21" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                  Guardar cambios
                </button>
              </div>
            </div>
          </div>

          <div className="settings-panel">
            <h2 className="settings-panel-header">Logo de la plataforma</h2>
            <div className="settings-panel-body">
              <p className="form-hint" style={{ marginBottom: '1rem' }}>
                La plataforma utiliza el logo de Ecovista en el menú y en la pantalla de acceso.
              </p>
              <div className="logo-ecovista-display">
                <img src="/logo-ecovista-inmobiliaria.png" alt="Ecovista" className="logo-ecovista-img" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
