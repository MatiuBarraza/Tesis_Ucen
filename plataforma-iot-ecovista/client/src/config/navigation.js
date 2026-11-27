/**
 * Navegación centralizada — Sidebar + showNav + guards de ruta.
 *
 * Scope: admin-only (ver .cursor/rules/admin-only-scope.mdc).
 * Los roles `resident` y `viewer` están fuera de alcance: cualquier usuario
 * autenticado se trata efectivamente como admin en toda la UI.
 */

export const NAV_GROUPS = [
  {
    id: 'monitor',
    label: 'Monitoreo',
    items: [
      { key: 'panel', to: '/panel', label: 'Panel ejecutivo', icon: 'layoutDashboard' },
      { key: 'inventario-iot', to: '/inventario-iot', label: 'Inventario IoT', icon: 'cpu' },
      { key: 'salud-iot', to: '/salud-iot', label: 'Salud IoT', icon: 'activity' },
    ],
  },
  {
    id: 'sustain',
    label: 'Sustentabilidad',
    items: [
      { key: 'sustentabilidad', to: '/sustentabilidad', label: 'Centro ambiental', icon: 'leaf' },
      { key: 'alertas-agua', to: '/alertas-agua', label: 'Alertas de agua', icon: 'droplets', badgeKey: 'water' },
      { key: 'huella-carbono', to: '/huella-carbono', label: 'Huella de carbono', icon: 'cloud' },
    ],
  },
  {
    id: 'innovacion',
    label: 'Innovación',
    items: [
      { key: 'prediccion', to: '/prediccion', label: 'Análisis predictivo', icon: 'brainCircuit' },
      { key: 'insights', to: '/insights', label: 'Insights y score', icon: 'lightbulb' },
      { key: 'notificaciones', to: '/notificaciones', label: 'Centro de alertas', icon: 'bellRing' },
    ],
  },
  {
    id: 'analysis',
    label: 'Análisis',
    items: [
      { key: 'informes', to: '/informes', label: 'Informes', icon: 'barChart3' },
    ],
  },
  {
    id: 'admin',
    label: 'Gestión',
    items: [
      { key: 'gestion-usuarios', to: '/gestion-usuarios', label: 'Usuarios', icon: 'users' },
      { key: 'configuracion', to: '/configuracion', label: 'Configuración', icon: 'settings' },
    ],
  },
  {
    id: 'account',
    label: 'Mi cuenta',
    items: [
      { key: 'recomendaciones', to: '/recomendaciones', label: 'Recomendaciones', icon: 'lightbulb', badgeKey: 'recs' },
      { key: 'perfil', to: '/perfil', label: 'Perfil', icon: 'userCircle' },
    ],
  },
];

/**
 * Devuelve el rol leído del JWT (si existe) — solo informativo.
 * El comportamiento de la UI ya no depende de este valor:
 * todo se trata como admin.
 */
export function getRoleFromAccessToken() {
  try {
    const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return null;
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload?.role ?? null;
  } catch {
    return null;
  }
}

/**
 * Resolución de rol — admin-only.
 *
 * Conservamos la firma para no romper a los consumidores existentes
 * (Sidebar, MainLayout, guards), pero el rol efectivo siempre es admin.
 */
export function resolveNavRole(_user) {
  return { isAdmin: true, isViewer: false, isResident: false, role: 'admin' };
}

/** Visibilidad de ítem en sidebar — admin ve todo. */
export function canShowNavItem(_menuKey, _user) {
  return true;
}

/** Guard de ruta — admin accede a todo. */
export function canAccessRoute(_menuKey, _user) {
  return true;
}

export function getVisibleNavGroups(user, showNav) {
  return NAV_GROUPS.filter((g) => g.items.some((item) => showNav(item.key)));
}
