import React from 'react';

const PanelPage = React.lazy(() => import('./pages/PanelPage'));
const IotInventoryPage = React.lazy(() => import('./pages/IotInventoryPage'));
const SensorHealthPage = React.lazy(() => import('./pages/SensorHealthPage'));
const SustainabilityPage = React.lazy(() => import('./pages/SustainabilityPage'));
const WaterAlertsPage = React.lazy(() => import('./pages/WaterAlertsPage'));
const CarbonFootprintPage = React.lazy(() => import('./pages/CarbonFootprintPage'));
const ForecastPage = React.lazy(() => import('./pages/ForecastPage'));
const InsightsPage = React.lazy(() => import('./pages/InsightsPage'));
const NotificationsPage = React.lazy(() => import('./pages/NotificationsPage'));
const ReportsPage = React.lazy(() => import('./pages/ReportsPage'));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage'));
const UsersPage = React.lazy(() => import('./pages/UsersPage'));
const ConfigPage = React.lazy(() => import('./pages/ConfigPage'));
const RecommendationsPage = React.lazy(() => import('./pages/RecommendationsPage'));
const RemindersPage = React.lazy(() => import('./pages/RemindersPage'));

export const appRouteChildren = [
  { path: 'panel', element: <PanelPage /> },
  { path: 'inventario-iot', element: <IotInventoryPage /> },
  { path: 'salud-iot', element: <SensorHealthPage /> },
  { path: 'sustentabilidad', element: <SustainabilityPage /> },
  { path: 'alertas-agua', element: <WaterAlertsPage /> },
  { path: 'huella-carbono', element: <CarbonFootprintPage /> },
  { path: 'prediccion', element: <ForecastPage /> },
  { path: 'insights', element: <InsightsPage /> },
  { path: 'notificaciones', element: <NotificationsPage /> },
  { path: 'informes', element: <ReportsPage /> },
  { path: 'perfil', element: <ProfilePage /> },
  { path: 'gestion-usuarios', element: <UsersPage /> },
  { path: 'configuracion', element: <ConfigPage /> },
  { path: 'configuracion/*', element: <ConfigPage /> },
  { path: 'recomendaciones', element: <RecommendationsPage /> },
  { path: 'recordatorios', element: <RemindersPage /> },
];
