/**
 * Catálogo de botones admin — fuente de verdad para pruebas unitarias y E2E.
 * Scope: admin-only (navigation.js).
 */
import { NAV_GROUPS } from '../config/navigation';

/** Ítems de navegación sidebar (cada uno es un enlace clicable). */
export const SIDEBAR_NAV_BUTTONS = NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({
    module: `Sidebar / ${group.label}`,
    label: item.label,
    route: item.to,
    key: item.key,
  }))
);

/** Botones de acción por módulo (texto visible o aria-label). */
export const ACTION_BUTTONS = [
  // Login
  { module: 'Login', match: 'Ingresar al panel', type: 'submit' },
  { module: 'Login', match: 'Recuperar', type: 'button' },
  { module: 'Login', match: 'Enviar enlace de recuperación', type: 'submit' },
  { module: 'Login', match: 'Restablecer contraseña', type: 'submit' },
  { module: 'Login', match: 'inicio de sesión', type: 'button' },

  // Layout
  { module: 'Layout', match: 'Abrir menú', type: 'aria' },
  { module: 'Layout', match: 'Cerrar sesión', type: 'aria' },
  { module: 'Layout', match: 'Cerrar menú', type: 'aria' },

  // Panel ejecutivo
  { module: 'Panel ejecutivo', match: 'Actualizar', type: 'button' },

  // Vistas con back + refresh
  { module: 'Inventario IoT', match: 'Volver al panel', type: 'button' },
  { module: 'Inventario IoT', match: 'Actualizar', type: 'button' },
  { module: 'Salud IoT', match: 'Volver al panel', type: 'button' },
  { module: 'Salud IoT', match: 'Actualizar', type: 'button' },
  { module: 'Centro ambiental', match: 'Volver al panel', type: 'button' },
  { module: 'Centro ambiental', match: 'Exportar resumen (PNG)', type: 'button' },
  { module: 'Alertas de agua', match: 'Volver al panel', type: 'button' },
  { module: 'Alertas de agua', match: 'Actualizar', type: 'button' },
  { module: 'Huella de carbono', match: 'Volver al panel', type: 'button' },
  { module: 'Huella de carbono', match: 'Exportar informe PDF', type: 'button' },
  { module: 'Análisis predictivo', match: 'Volver al panel', type: 'button' },
  { module: 'Análisis predictivo', match: 'Actualizar', type: 'button' },
  { module: 'Insights', match: 'Volver al panel', type: 'button' },
  { module: 'Insights', match: 'Actualizar', type: 'button' },
  { module: 'Centro de alertas', match: 'Volver al panel', type: 'button' },
  { module: 'Centro de alertas', match: 'Marcar todas como leídas', type: 'button' },

  // Informes
  { module: 'Informes', match: 'Volver al panel', type: 'button' },
  { module: 'Informes', match: 'Actualizar', type: 'button' },
  { module: 'Informes', match: 'Aplicar', type: 'button' },
  { module: 'Informes', match: 'Exportar PDF', type: 'button' },
  { module: 'Informes', match: 'Exportar CSV', type: 'button' },
  { module: 'Informes', match: 'Imprimir', type: 'button' },

  // Gestión usuarios
  { module: 'Usuarios', match: 'Volver al panel', type: 'button' },
  { module: 'Usuarios', match: 'Añadir Nuevo Usuario', type: 'button' },
  { module: 'Usuarios', match: 'Editar usuario', type: 'aria' },
  { module: 'Usuarios', match: 'Eliminar usuario', type: 'aria' },
  { module: 'Usuarios', match: 'Eliminar', type: 'button' },
  { module: 'Usuarios', match: 'Crear', type: 'button' },
  { module: 'Usuarios', match: 'Actualizar', type: 'button' },

  // Perfil
  { module: 'Perfil', match: 'Volver al panel', type: 'button' },
  { module: 'Perfil', match: 'Guardar cambios', type: 'button' },
  { module: 'Perfil', match: 'Cambiar contraseña', type: 'button' },

  // Configuración
  { module: 'Configuración', match: 'Guardar cambios', type: 'button' },
  { module: 'Configuración', match: 'Crear umbral', type: 'button' },
  { module: 'Configuración', match: 'Evaluar ahora', type: 'button' },
  { module: 'Configuración', match: 'Eliminar', type: 'button' },
];

const CONFIG_SUB_MODULES = ['Alertas', 'Benchmark', 'Empresa', 'Auditoría'];

/** Botones de retroceso y navegación ascendente — fuente de verdad para pruebas. */
export const BACK_BUTTONS = [
  // EcoViewShell — volver al panel
  { module: 'Inventario IoT', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  { module: 'Salud IoT', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  { module: 'Centro ambiental', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  { module: 'Alertas de agua', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  { module: 'Huella de carbono', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  { module: 'Análisis predictivo', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  { module: 'Insights', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  { module: 'Centro de alertas', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  { module: 'Informes', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  { module: 'Perfil', label: 'Volver al panel', target: '/panel', source: 'EcoViewShell' },
  // Dashboard legacy
  { module: 'Recomendaciones', label: 'Volver al panel', target: '/panel', source: 'Dashboard' },
  { module: 'Usuarios', label: 'Volver al panel', target: '/panel', source: 'Dashboard' },
  { module: 'Configuración', label: 'Volver al panel', target: '/panel', source: 'Dashboard' },
  // Config sub-vistas
  ...CONFIG_SUB_MODULES.flatMap((sub) => [
    {
      module: `Configuración / ${sub}`,
      label: 'Volver a ajustes',
      target: '/configuracion',
      source: 'Dashboard',
    },
    {
      module: `Configuración / ${sub}`,
      label: 'Inicio',
      target: '/panel',
      source: 'Breadcrumb',
    },
    {
      module: `Configuración / ${sub}`,
      label: 'Ajustes',
      target: '/configuracion',
      source: 'Breadcrumb',
    },
  ]),
  // Login
  { module: 'Login', label: 'inicio de sesión', target: 'view:login', source: 'Login' },
  // Topbar breadcrumb
  { module: 'Topbar', label: 'EcoVista', target: '/panel', source: 'Breadcrumb' },
  { module: 'Topbar', label: 'Configuración', target: '/configuracion', source: 'Breadcrumb' },
];

export const ALL_CATALOGUED_CONTROLS = [
  ...SIDEBAR_NAV_BUTTONS.map((n) => ({ ...n, kind: 'nav' })),
  ...ACTION_BUTTONS.map((b) => ({ ...b, kind: 'action' })),
  ...BACK_BUTTONS.map((b) => ({ ...b, kind: 'back' })),
];
