import React from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { parseConfigSubView, isInvalidConfigSegment, configPath } from '../../config/configRoutes';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import ConfigSystemView from './ConfigSystemView';
import ConfigCompanyView from './ConfigCompanyView';
import ConfigAlertsView from './ConfigAlertsView';
import ConfigBenchmarkView from './ConfigBenchmarkView';
import ConfigAuditView from './ConfigAuditView';
import '../../features/gestion/legacy-admin.css';

export default function ConfigRoute({ isAdmin }) {
  const location = useLocation();
  const { navigate, goBack } = useAppNavigation();

  const pathSegments = location.pathname.replace(/^\//, '').split('/').filter(Boolean);
  const rawConfigSegment = pathSegments[0] === 'configuracion' ? pathSegments[1] : undefined;
  const configSubView = parseConfigSubView(rawConfigSegment);

  if (isInvalidConfigSegment(rawConfigSegment)) {
    return <Navigate to="/configuracion" replace />;
  }

  const onNavigateSubView = (view) => navigate(configPath(view));
  const onBackToSystem = () => navigate(configPath('sistema'));
  const onGoHome = () => navigate('/panel');

  const sharedProps = { onBackToSystem, onGoHome, isAdmin };

  return (
    <div className="exec-admin-page">
      {configSubView === 'empresa' && <ConfigCompanyView {...sharedProps} />}
      {configSubView === 'alertas' && <ConfigAlertsView {...sharedProps} />}
      {configSubView === 'benchmark' && <ConfigBenchmarkView {...sharedProps} />}
      {configSubView === 'auditoria' && <ConfigAuditView {...sharedProps} />}
      {configSubView === 'sistema' && (
        <ConfigSystemView onBack={goBack} onNavigateSubView={onNavigateSubView} />
      )}
    </div>
  );
}
