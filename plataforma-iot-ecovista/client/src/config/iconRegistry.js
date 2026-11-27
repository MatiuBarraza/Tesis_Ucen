/**
 * EcoVista · Registro de iconografía por módulo
 * Sistema: .interface-design/system.md v2.0
 *
 * Claves compatibles con navigation.js (`icon` en NAV_GROUPS)
 * y con <Icon name="…" />.
 */

/** Iconos de grupo en sidebar (accordion headers) */
export const NAV_GROUP_ICONS = {
  monitor: 'radar',
  sustain: 'leaf',
  innovacion: 'sparkles',
  analysis: 'barChart3',
  admin: 'shield',
  account: 'userCircle',
};

/**
 * Iconos por ítem de navegación (menuKey).
 * Alineado con la propuesta ejecutiva del rediseño.
 */
export const NAV_ITEM_ICONS = {
  panel: 'layoutDashboard',
  'inventario-iot': 'cpu',
  'salud-iot': 'activity',
  sustentabilidad: 'leaf',
  'alertas-agua': 'droplets',
  'huella-carbono': 'cloud',
  prediccion: 'brainCircuit',
  insights: 'lightbulb',
  notificaciones: 'bellRing',
  informes: 'barChart3',
  'gestion-usuarios': 'users',
  configuracion: 'settings',
  perfil: 'userCircle',
};

/** Sub-secciones de Configuración */
export const CONFIG_ICONS = {
  sistema: 'settings',
  empresa: 'building2',
  alertas: 'triangleAlert',
  benchmark: 'gauge',
  auditoria: 'clipboardList',
};

/** KPIs y recursos */
export const RESOURCE_ICONS = {
  electric: 'zap',
  water: 'droplets',
  co2: 'cloud',
  iot: 'cpu',
  savings: 'trendingDown',
  alerts: 'bell',
};

/** Estados operativos — usar con <StatusIcon status="…" /> */
export const STATUS_ICONS = {
  success: 'checkCircle2',
  ok: 'checkCircle2',
  active: 'checkCircle2',
  online: 'wifi',
  warning: 'alertTriangle',
  warn: 'alertTriangle',
  error: 'xCircle',
  critical: 'xCircle',
  danger: 'xCircle',
  info: 'info',
  offline: 'wifiOff',
  disconnected: 'wifiOff',
  syncing: 'loader2',
  loading: 'loader2',
  inactive: 'circle',
  idle: 'pause',
  stale: 'clock',
  fresh: 'activity',
};

/** Alertas por prioridad */
export const ALERT_PRIORITY_ICONS = {
  critical: 'alertTriangle',
  warning: 'alertCircle',
  info: 'info',
  low: 'info',
};

/** Resuelve icono de nav item; fallback al key o grid */
export function getNavItemIcon(menuKey, fallback = 'layoutDashboard') {
  return NAV_ITEM_ICONS[menuKey] ?? fallback;
}

export function getNavGroupIcon(groupId, fallback = 'grid') {
  return NAV_GROUP_ICONS[groupId] ?? fallback;
}

export function getConfigIcon(subView, fallback = 'settings') {
  return CONFIG_ICONS[subView] ?? fallback;
}
