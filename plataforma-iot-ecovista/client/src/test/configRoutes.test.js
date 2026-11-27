import { describe, it, expect } from 'vitest';
import {
  CONFIG_SUB_VIEWS,
  configPath,
  parseConfigSubView,
  isInvalidConfigSegment,
} from '../config/configRoutes';

describe('configRoutes', () => {
  it('define las sub-vistas de configuración', () => {
    expect(CONFIG_SUB_VIEWS).toEqual(['sistema', 'empresa', 'alertas', 'benchmark', 'auditoria']);
  });

  it('configPath devuelve rutas correctas', () => {
    expect(configPath('sistema')).toBe('/configuracion');
    expect(configPath('alertas')).toBe('/configuracion/alertas');
    expect(configPath('benchmark')).toBe('/configuracion/benchmark');
  });

  it('parseConfigSubView interpreta segmentos de URL', () => {
    expect(parseConfigSubView(undefined)).toBe('sistema');
    expect(parseConfigSubView('sistema')).toBe('sistema');
    expect(parseConfigSubView('alertas')).toBe('alertas');
    expect(parseConfigSubView('foo')).toBe('sistema');
  });

  it('isInvalidConfigSegment detecta segmentos desconocidos', () => {
    expect(isInvalidConfigSegment(undefined)).toBe(false);
    expect(isInvalidConfigSegment('alertas')).toBe(false);
    expect(isInvalidConfigSegment('foo')).toBe(true);
  });
});
