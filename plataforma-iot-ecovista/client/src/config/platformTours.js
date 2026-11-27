/**
 * Tours guiados por área de EcoVista.
 * Claves alineadas con navigation.js y configRoutes.
 */

function step(element, title, description, popover = {}) {
  return {
    ...(element ? { element } : {}),
    popover: {
      title,
      description,
      side: 'bottom',
      align: 'center',
      ...popover,
    },
  };
}

export function resolveTourKey(activeMenu, configSubView) {
  if (activeMenu === 'configuracion' && configSubView && configSubView !== 'sistema') {
    return `configuracion-${configSubView}`;
  }
  return activeMenu || 'panel';
}

export const PLATFORM_TOURS = {
  panel: {
    label: 'Panel ejecutivo',
    steps: [
      step('.consumption-cards', 'Estado visual del consumo', 'El estanque de agua y la ampolleta eléctrica cambian según umbrales, promedios y alertas activas.', { side: 'bottom', align: 'center' }),
      step('[data-tour="panel-kpis"]', 'Indicadores clave', 'KPIs de ahorro, huella ambiental y alertas del período en un vistazo.', { side: 'bottom' }),
      step('[data-tour="insights"]', 'Insights accionables', 'Interpretación automática de los datos para detectar oportunidades de ahorro.', { side: 'top' }),
      step('[data-tour="comparison-hub"]', 'Comparativas VS', 'Compara período vs anterior, ubicaciones, mix energético y meta de CO₂.', { side: 'top' }),
      step('[data-tour="alerts"]', 'Alertas en el panel', 'Umbrales superados y alertas recientes sin salir del panel.', { side: 'left' }),
      step('[data-tour="export-png"]', 'Resumen ejecutivo', 'Descarga un PNG del panel para reuniones o reportes.', { side: 'bottom', align: 'end' }),
    ],
  },

  'inventario-iot': {
    label: 'Inventario IoT',
    steps: [
      step('[data-tour="inventario-iot"]', 'Inventario IoT', 'Vista centralizada de conectores de red, medidores y sensores registrados.', { side: 'bottom' }),
      step('[data-tour="inventario-iot-kpis"]', 'Resumen operativo', 'Equipos en línea, total registrado y estado de la red de medición.', { side: 'bottom' }),
      step('[data-tour="inventario-iot-filtros"]', 'Búsqueda y filtros', 'Filtra por nombre, tipo de equipo o estado de conexión.', { side: 'top' }),
      step('[data-tour="inventario-iot-equipos"]', 'Detalle de equipos', 'Cada tarjeta muestra estado, señal, última conexión e identificador técnico.', { side: 'top' }),
    ],
  },

  'salud-iot': {
    label: 'Salud IoT',
    steps: [
      step('[data-tour="salud-iot"]', 'Salud de la red', 'Monitorea disponibilidad de sensores y calidad de la red LoRaWAN.', { side: 'bottom' }),
      step('[data-tour="salud-iot-kpis"]', 'Indicadores de salud', 'Sensores en línea, sin conexión y estado general de la infraestructura.', { side: 'bottom' }),
      step('[data-tour="salud-iot-gateways"]', 'Conectores de red', 'Revisa el estado de los gateways que reciben telemetría de los sensores.', { side: 'top' }),
      step('[data-tour="salud-iot-sensores"]', 'Sensores individuales', 'Detalle por dispositivo: señal RSSI, última lectura y tipo de medición.', { side: 'top' }),
    ],
  },

  sustentabilidad: {
    label: 'Centro ambiental',
    steps: [
      step('[data-tour="sustentabilidad"]', 'Centro ambiental', 'Huella de carbono, metas ambientales y desempeño consolidado del período.', { side: 'bottom' }),
      step('[data-tour="sustentabilidad-kpis"]', 'Métricas ambientales', 'CO₂e del período, variación vs anterior y avance hacia metas.', { side: 'bottom' }),
      step('[data-tour="sustentabilidad-charts"]', 'Tendencias y gráficos', 'Evolución diaria de consumo eléctrico y hídrico con contexto ambiental.', { side: 'top' }),
      step('[data-tour="sustentabilidad-export"]', 'Exportar resumen', 'Genera un PNG ejecutivo del centro ambiental para compartir.', { side: 'left', align: 'end' }),
    ],
  },

  'alertas-agua': {
    label: 'Alertas de agua',
    steps: [
      step('[data-tour="alertas-agua"]', 'Alertas de agua', 'Fugas, consumos inusuales y eventos que requieren atención inmediata.', { side: 'bottom' }),
      step('[data-tour="alertas-agua-kpis"]', 'Resumen de alertas', 'Alertas activas y posibles fugas detectadas en la red de medición.', { side: 'bottom' }),
      step('[data-tour="alertas-agua-lista"]', 'Listado de eventos', 'Revisa, confirma o descarta cada alerta según su prioridad.', { side: 'top' }),
    ],
  },

  'huella-carbono': {
    label: 'Huella de carbono',
    steps: [
      step('[data-tour="huella-carbono"]', 'Huella de carbono', 'Emisiones estimadas por electricidad y agua en el período seleccionado.', { side: 'bottom' }),
      step('[data-tour="huella-carbono-kpis"]', 'Emisiones del período', 'Total CO₂, desglose por recurso y variación vs período anterior.', { side: 'bottom' }),
      step('[data-tour="huella-carbono-chart"]', 'Composición de emisiones', 'Distribución visual entre electricidad, agua y otros factores.', { side: 'top' }),
      step('[data-tour="huella-carbono-export"]', 'Informe PDF', 'Exporta un informe formal de huella de carbono para auditorías.', { side: 'left', align: 'end' }),
    ],
  },

  prediccion: {
    label: 'Análisis predictivo',
    steps: [
      step('[data-tour="prediccion"]', 'Análisis predictivo', 'Proyecciones de consumo y detección temprana de anomalías por recurso.', { side: 'bottom' }),
      step('[data-tour="prediccion-kpis"]', 'Parámetros del modelo', 'Historial analizado, horizonte de proyección y canales monitoreados.', { side: 'bottom' }),
      step('[data-tour="prediccion-filtros"]', 'Configurar análisis', 'Ajusta días de historial y horizonte de proyección para cada recurso.', { side: 'top' }),
      step('[data-tour="prediccion-charts"]', 'Gráficos de tendencia', 'Línea histórica vs proyección con bandas de confianza.', { side: 'top' }),
    ],
  },

  insights: {
    label: 'Insights y score',
    steps: [
      step('[data-tour="insights-page"]', 'Insights y score', 'Puntuación ambiental consolidada y hallazgos accionables.', { side: 'bottom' }),
      step('[data-tour="insights-page-kpis"]', 'Indicadores del score', 'Índice ambiental, emisiones acumuladas y avance de meta anual.', { side: 'bottom' }),
      step('[data-tour="insights-page-score"]', 'Índice de desempeño', 'Gauge con puntuación 0–100 y recomendación según el nivel.', { side: 'top' }),
      step('[data-tour="insights-page-resumen"]', 'Resumen del período', 'CO₂ acumulado y progreso hacia la meta configurada.', { side: 'top' }),
    ],
  },

  notificaciones: {
    label: 'Centro de alertas',
    steps: [
      step('[data-tour="notificaciones"]', 'Centro de alertas', 'Eventos del sistema y avisos que requieren seguimiento.', { side: 'bottom' }),
      step('[data-tour="notificaciones-kpis"]', 'Estado de avisos', 'Pendientes de revisión y total de notificaciones registradas.', { side: 'bottom' }),
      step('[data-tour="notificaciones-lista"]', 'Bandeja de notificaciones', 'Marca como leídas o navega al módulo relacionado con cada aviso.', { side: 'top' }),
    ],
  },

  informes: {
    label: 'Informes',
    steps: [
      step('[data-tour="informes"]', 'Informes gerenciales', 'Comparativas de consumo y exportación para reportes ejecutivos.', { side: 'bottom' }),
      step('[data-tour="informes-kpis"]', 'Resumen del período', 'Totales de electricidad, agua y período analizado.', { side: 'bottom' }),
      step('[data-tour="informes-fechas"]', 'Rango de fechas', 'Usa atajos rápidos o selecciona fechas personalizadas.', { side: 'top' }),
      step('[data-tour="informes-charts"]', 'Gráficos y comparativas', 'Visualiza tendencias y exporta datos en CSV o PDF.', { side: 'top' }),
    ],
  },

  'gestion-usuarios': {
    label: 'Gestión de usuarios',
    steps: [
      step('[data-tour="gestion-usuarios"]', 'Gestión de usuarios', 'Administra accesos, roles y permisos del equipo.', { side: 'bottom' }),
      step('[data-tour="gestion-usuarios-acciones"]', 'Acciones rápidas', 'Busca usuarios, filtra por rol y crea nuevas cuentas.', { side: 'bottom' }),
      step('[data-tour="gestion-usuarios-tabla"]', 'Listado de usuarios', 'Edita roles, actualiza datos o elimina cuentas desde la tabla.', { side: 'top' }),
    ],
  },

  configuracion: {
    label: 'Configuración',
    steps: [
      step('[data-tour="configuracion"]', 'Hub de configuración', 'Acceso central a ajustes de empresa, alertas, benchmark y auditoría.', { side: 'bottom' }),
      step('[data-tour="configuracion-nav"]', 'Módulos de ajuste', 'Selecciona el área que deseas configurar desde estos accesos directos.', { side: 'top' }),
    ],
  },

  'configuracion-empresa': {
    label: 'Gestión de empresa',
    steps: [
      step('[data-tour="configuracion-empresa"]', 'Datos de empresa', 'Nombre, logo y parámetros generales de la organización.', { side: 'bottom' }),
      step('[data-tour="configuracion-empresa-form"]', 'Formulario de empresa', 'Actualiza la información visible en reportes y el panel.', { side: 'top' }),
    ],
  },

  'configuracion-alertas': {
    label: 'Alertas',
    steps: [
      step('[data-tour="configuracion-alertas"]', 'Configuración de alertas', 'Define umbrales de consumo y canales de notificación.', { side: 'bottom' }),
      step('[data-tour="configuracion-alertas-umbrales"]', 'Umbrales operativos', 'Límites de electricidad y agua que disparan alertas automáticas.', { side: 'top' }),
    ],
  },

  'configuracion-benchmark': {
    label: 'Benchmark',
    steps: [
      step('[data-tour="configuracion-benchmark"]', 'Benchmark', 'Referencias de consumo para comparar ubicaciones y períodos.', { side: 'bottom' }),
      step('[data-tour="configuracion-benchmark-form"]', 'Metas y referencias', 'Configura valores de referencia para las comparativas del panel.', { side: 'top' }),
    ],
  },

  'configuracion-auditoria': {
    label: 'Registro de auditoría',
    steps: [
      step('[data-tour="configuracion-auditoria"]', 'Auditoría del sistema', 'Historial de acciones administrativas y cambios de configuración.', { side: 'bottom' }),
      step('[data-tour="configuracion-auditoria-filtros"]', 'Filtros de búsqueda', 'Filtra por usuario, acción, módulo o rango de fechas.', { side: 'top' }),
      step('[data-tour="configuracion-auditoria-tabla"]', 'Registro de eventos', 'Consulta el detalle y exporta el log en CSV.', { side: 'top' }),
    ],
  },

  recomendaciones: {
    label: 'Recomendaciones',
    steps: [
      step('[data-tour="recomendaciones"]', 'Recomendaciones', 'Sugerencias de eficiencia energética basadas en tu consumo.', { side: 'bottom' }),
      step('[data-tour="recomendaciones-filtros"]', 'Filtrar consejos', 'Alterna entre no leídas, leídas o todas las recomendaciones.', { side: 'bottom' }),
      step('[data-tour="recomendaciones-lista"]', 'Tarjetas de consejo', 'Cada tarjeta indica el tipo de recurso y acciones sugeridas.', { side: 'top' }),
    ],
  },

  perfil: {
    label: 'Mi perfil',
    steps: [
      step('[data-tour="perfil"]', 'Mi perfil', 'Datos personales, seguridad y preferencias de tu cuenta.', { side: 'bottom' }),
      step('[data-tour="perfil-datos"]', 'Información personal', 'Actualiza nombre, correo y datos visibles para el equipo.', { side: 'top' }),
      step('[data-tour="perfil-seguridad"]', 'Seguridad', 'Cambia tu contraseña y revisa opciones de acceso.', { side: 'top' }),
    ],
  },

  recordatorios: {
    label: 'Recordatorios',
    steps: [
      step('[data-tour="recordatorios"]', 'Recordatorios', 'Tareas operativas y seguimiento pendiente del equipo.', { side: 'bottom' }),
      step('[data-tour="recordatorios-lista"]', 'Lista de tareas', 'Marca como leídos o gestiona recordatorios activos.', { side: 'top' }),
    ],
  },
};

export function getTourDefinition(tourKey) {
  return PLATFORM_TOURS[tourKey] || {
    label: 'EcoVista',
    steps: [
      step('[data-tour="sidebar"]', 'Navegación', 'Usa el menú lateral para moverte entre módulos de la plataforma.', { side: 'right' }),
      step(null, 'Explora EcoVista', 'Cada sección tiene su propio tour. Usa el botón flotante en la esquina inferior derecha.', { side: 'bottom' }),
    ],
  };
}

export function tourStorageKey(tourKey) {
  return `ecovista_tour_completed_${tourKey}`;
}
