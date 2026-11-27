/** Metadatos de vista — sincronizado con Topbar (tono ejecutivo) */
export const PAGE_META = {
  panel: {
    group: 'Monitoreo',
    title: 'Panel ejecutivo',
    subtitle: 'Resumen de consumo, alertas y estado general de la operación',
  },
  'inventario-iot': {
    group: 'Monitoreo',
    title: 'Inventario IoT',
    subtitle: 'Equipos de medición conectados y su estado operativo',
  },
  'salud-iot': {
    group: 'Monitoreo',
    title: 'Salud IoT',
    subtitle: 'Disponibilidad de sensores y calidad de la red de monitoreo',
  },
  sustentabilidad: {
    group: 'Sustentabilidad',
    title: 'Centro ambiental',
    subtitle: 'Huella de carbono, metas ambientales y desempeño del período',
  },
  'alertas-agua': {
    group: 'Sustentabilidad',
    title: 'Alertas de agua',
    subtitle: 'Fugas, consumos inusuales y eventos que requieren atención',
  },
  'huella-carbono': {
    group: 'Sustentabilidad',
    title: 'Huella de carbono',
    subtitle: 'Emisiones estimadas y avance hacia las metas de reducción',
  },
  prediccion: {
    group: 'Innovación',
    title: 'Análisis predictivo',
    subtitle: 'Proyecciones de consumo y detección temprana de anomalías',
  },
  insights: {
    group: 'Innovación',
    title: 'Insights y score',
    subtitle: 'Puntuación ambiental y hallazgos accionables para la gestión',
  },
  notificaciones: {
    group: 'Innovación',
    title: 'Centro de alertas',
    subtitle: 'Eventos del sistema y avisos que requieren seguimiento',
  },
  informes: {
    group: 'Análisis',
    title: 'Informes',
    subtitle: 'Comparativas de consumo y exportación para reportes gerenciales',
  },
  'gestion-usuarios': {
    group: 'Gestión',
    title: 'Gestión de usuarios',
    subtitle: 'Accesos y permisos del equipo administrativo',
  },
  configuracion: {
    group: 'Gestión',
    title: 'Configuración',
    subtitle: 'Parámetros de empresa, alertas y umbrales operativos',
  },
  perfil: {
    group: 'Mi cuenta',
    title: 'Mi perfil',
    subtitle: 'Datos personales y seguridad de la cuenta',
  },
  recomendaciones: {
    group: 'Mi cuenta',
    title: 'Recomendaciones',
    subtitle: 'Sugerencias de eficiencia energética',
  },
  recordatorios: {
    group: 'Mi cuenta',
    title: 'Recordatorios',
    subtitle: 'Tareas y seguimiento operativo',
  },
};

export function getPageMeta(activeMenu) {
  return PAGE_META[activeMenu] || {
    group: 'EcoVista',
    title: 'EcoVista',
    subtitle: 'Plataforma de gestión ambiental e IoT',
  };
}
