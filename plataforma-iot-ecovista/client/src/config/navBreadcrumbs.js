import { getPageMeta } from './pageMeta';

const CONFIG_SUB_LABELS = {
  sistema: 'Ajustes',
  empresa: 'Gestión de empresa',
  alertas: 'Alertas',
  benchmark: 'Benchmark',
  auditoria: 'Registro de auditoría',
};

/**
 * Items para <Breadcrumb /> en Topbar.
 */
export function buildNavBreadcrumbs(pathname, configSubView) {
  const segments = pathname.replace(/^\//, '').split('/').filter(Boolean);
  const activeMenu = segments[0] || 'panel';
  const meta = getPageMeta(activeMenu);

  const items = [
    { label: 'Inicio', to: '/panel' },
    { label: meta.group },
  ];

  if (activeMenu === 'configuracion' && configSubView && configSubView !== 'sistema') {
    items.push({ label: meta.title, to: '/configuracion' });
    items.push({ label: CONFIG_SUB_LABELS[configSubView] || configSubView });
  } else {
    items.push({ label: meta.title });
  }

  return items;
}
