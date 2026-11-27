import { configPath } from './configRoutes';

export const NOTIFICATION_ROUTE_MAP = {
  recommendation: '/recomendaciones',
  water_alert: '/alertas-agua',
  alert_history: configPath('alertas'),
};

export function getNotificationRoute(source) {
  return NOTIFICATION_ROUTE_MAP[source] ?? null;
}
