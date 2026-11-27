import React from 'react';

/** Fallback estático — debe coincidir con --chart-* en ecovista-theme.css */
export const CHART_COLORS_FALLBACK = {
  electricity: '#F59E0B',
  water: '#3B82F6',
  co2: '#475569',
  ref: '#94A3B8',
  elecB: '#D97706',
  waterB: '#2563EB',
  co2B: '#64748B',
  iot: '#7BC043',
  iotSecondary: '#99D047',
  accent: '#61A032',
  accentBlue: '#3B82F6',
  grid: 'rgba(15, 23, 42, 0.06)',
  gridDark: 'rgba(240, 246, 252, 0.06)',
};

/**
 * Lee colores de chart desde CSS variables (--chart-*).
 * En SSR o tests sin DOM, devuelve CHART_COLORS_FALLBACK.
 */
export function getChartColors(root) {
  const el = root ?? (typeof document !== 'undefined' ? document.documentElement : null);
  if (!el || typeof getComputedStyle !== 'function') {
    return { ...CHART_COLORS_FALLBACK };
  }
  const s = getComputedStyle(el);
  const pick = (name, fallbackKey) => {
    const v = s.getPropertyValue(name).trim();
    return v || CHART_COLORS_FALLBACK[fallbackKey];
  };
  return {
    electricity: pick('--chart-electricity', 'electricity'),
    water: pick('--chart-water', 'water'),
    co2: pick('--chart-co2', 'co2'),
    ref: pick('--chart-ref', 'ref'),
    elecB: pick('--chart-electricity-alt', 'elecB'),
    waterB: pick('--chart-water-alt', 'waterB'),
    co2B: pick('--chart-co2-alt', 'co2B'),
    iot: pick('--chart-iot', 'iot'),
    iotSecondary: pick('--chart-iot-secondary', 'iotSecondary'),
    accent: pick('--chart-accent', 'accent'),
    accentBlue: pick('--chart-water', 'accentBlue'),
    grid: pick('--chart-grid', 'grid'),
    gridDark: pick('--chart-grid-dark', 'gridDark'),
  };
}

/** @deprecated Usar getChartColors() — alias para compatibilidad */
export const CHART_COLORS = CHART_COLORS_FALLBACK;

export const METRIC_LABELS = {
  electricity: 'Electricidad',
  water: 'Agua',
  co2: 'CO₂e',
};

export function getTooltipBoxStyle(darkMode) {
  if (typeof document !== 'undefined') {
    const s = getComputedStyle(document.documentElement);
    const bg = s.getPropertyValue('--chart-tooltip-bg').trim();
    const border = s.getPropertyValue('--chart-tooltip-border').trim();
    if (bg) {
      return {
        backgroundColor: bg,
        border: `1px solid ${border || 'transparent'}`,
        borderRadius: '12px',
        boxShadow: darkMode
          ? '0 8px 28px rgba(0, 0, 0, 0.45)'
          : '0 4px 20px rgba(15, 23, 42, 0.08)',
        padding: '10px 14px',
      };
    }
  }
  if (darkMode) {
    return {
      backgroundColor: '#161b22',
      border: '1px solid rgba(240, 246, 252, 0.1)',
      borderRadius: '12px',
      boxShadow: '0 8px 28px rgba(0, 0, 0, 0.45)',
      padding: '10px 14px',
    };
  }
  return {
    backgroundColor: '#ffffff',
    border: '1px solid rgba(15, 23, 42, 0.1)',
    borderRadius: '12px',
    boxShadow: '0 4px 20px rgba(15, 23, 42, 0.08)',
    padding: '10px 14px',
  };
}

export const CHART_TEXT = { fill: '#64748b', fontSize: 12 };
export const CHART_TEXT_DARK = { fill: '#8b949e', fontSize: 12 };

export function getAxisTick(darkMode) {
  return darkMode ? CHART_TEXT_DARK : CHART_TEXT;
}

/** Recharts CartesianGrid stroke — visible on light and dark chart backgrounds */
export function getCartesianGridStroke(darkMode) {
  const colors = getChartColors();
  return darkMode ? colors.gridDark : colors.grid;
}

export function getTooltipLabelStyle(darkMode) {
  const text = darkMode ? '#e6edf3' : '#1a2332';
  if (typeof document !== 'undefined') {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--chart-tooltip-text').trim();
    if (v) {
      return { fontWeight: 600, color: v, marginBottom: 4 };
    }
  }
  return { fontWeight: 600, color: text, marginBottom: 4 };
}

/** Tooltip crosshair on scatter plots */
export function getScatterCursorProps(darkMode) {
  const colors = getChartColors();
  return {
    strokeDasharray: '3 3',
    stroke: darkMode ? `${colors.accent}59` : `${colors.accent}66`,
  };
}

/** Advanced tooltip formatter with unit and optional delta */
export function formatTooltipValue(value, unit = '', decimals = 2) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const num = Number(value);
  const formatted = num >= 1000 ? num.toLocaleString('es-CL', { maximumFractionDigits: decimals }) : num.toFixed(decimals);
  return unit ? `${formatted} ${unit}` : formatted;
}

/** Custom Recharts tooltip content builder */
export function buildTooltipContent({ label, items, darkMode }) {
  return (
    <div style={getTooltipBoxStyle(darkMode)}>
      {label && <p style={getTooltipLabelStyle(darkMode)}>{label}</p>}
      {items.map((item, i) => (
        <p key={i} style={{ color: item.color || (darkMode ? '#e6edf3' : '#1a2332'), fontSize: 13, margin: '2px 0', fontVariantNumeric: 'tabular-nums' }}>
          {item.name}: {formatTooltipValue(item.value, item.unit, item.decimals)}
          {item.delta != null && (
            <span style={{ marginLeft: 6, opacity: 0.75 }}>
              ({item.delta > 0 ? '+' : ''}{item.delta}%)
            </span>
          )}
        </p>
      ))}
    </div>
  );
}

/** Legend formatter for consistent metric colors */
export function getLegendProps(darkMode) {
  return {
    wrapperStyle: { fontSize: 12, paddingTop: 8 },
    formatter: (value) => (
      <span style={{ color: darkMode ? '#8b949e' : '#64748b' }}>{value}</span>
    ),
  };
}

/** Standard chart margin for Grafana-style panels */
export const CHART_MARGIN = { top: 8, right: 16, left: 0, bottom: 0 };
