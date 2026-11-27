import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import EmptyState from '../ui/EmptyState';
import {
  getChartColors,
  CHART_MARGIN,
  getAxisTick,
  getCartesianGridStroke,
  getTooltipBoxStyle,
  getTooltipLabelStyle,
  getLegendProps,
  METRIC_LABELS,
} from '../analytics/chartTheme';

function getSignalCritical() {
  if (typeof document === 'undefined') return '#EF4444';
  const v = getComputedStyle(document.documentElement).getPropertyValue('--signal-critical').trim();
  return v || '#EF4444';
}

export default function TrendChart({
  data,
  primaryKey = 'electricity',
  secondaryKey = 'water',
  hideSecondary = false,
  thresholdReference,
  height = 280,
}) {
  const { darkMode } = useTheme();
  if (!data || data.length === 0) {
    return (
      <EmptyState
        title="Sin datos de tendencia"
        description="No hay lecturas registradas para el periodo seleccionado."
        variant="compact"
      />
    );
  }

  const colors = getChartColors();
  const tick = getAxisTick(darkMode);
  const gridStroke = getCartesianGridStroke(darkMode);
  const tStyle = getTooltipBoxStyle(darkMode);
  const labelStyle = getTooltipLabelStyle(darkMode);
  const legendProps = getLegendProps(darkMode);
  const primary = colors.electricity;
  const secondary = colors.water;
  const thresholdStroke = getSignalCritical();

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={CHART_MARGIN}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
        <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} />
        <YAxis tick={tick} tickLine={false} axisLine={false} width={48} />
        <Tooltip contentStyle={tStyle} labelStyle={labelStyle} />
        <Legend {...legendProps} />
        {thresholdReference != null && Number.isFinite(thresholdReference) ? (
          <ReferenceLine y={thresholdReference} stroke={thresholdStroke} strokeDasharray="4 4" label="Umbral" />
        ) : null}
        <Line
          type="monotone"
          dataKey={primaryKey}
          name={METRIC_LABELS.electricity}
          stroke={primary}
          strokeWidth={2}
          dot={{ r: 3, fill: primary }}
          activeDot={{ r: 5, strokeWidth: 0 }}
        />
        {!hideSecondary && (
          <Line
            type="monotone"
            dataKey={secondaryKey}
            name={METRIC_LABELS.water}
            stroke={secondary}
            strokeWidth={2}
            dot={{ r: 3, fill: secondary }}
            activeDot={{ r: 5, strokeWidth: 0 }}
          />
        )}
      </LineChart>
    </ResponsiveContainer>
  );
}
