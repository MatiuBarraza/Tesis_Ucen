export const CONFIG_SUB_VIEWS = ['sistema', 'empresa', 'alertas', 'benchmark', 'auditoria'];

export function configPath(subView = 'sistema') {
  return subView === 'sistema' ? '/configuracion' : `/configuracion/${subView}`;
}

export function parseConfigSubView(segment) {
  if (!segment || segment === 'sistema') return 'sistema';
  return CONFIG_SUB_VIEWS.includes(segment) ? segment : 'sistema';
}

export function isInvalidConfigSegment(segment) {
  if (!segment || segment === 'sistema') return false;
  return !CONFIG_SUB_VIEWS.includes(segment);
}
