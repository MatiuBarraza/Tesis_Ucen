import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import {
  CHART_COLORS,
  getAxisTick,
  getCartesianGridStroke,
  getTooltipBoxStyle,
  getTooltipLabelStyle,
} from '../analytics/chartTheme';

const PREVIOUS_BAR = '#b8c96e';

export default function ConsumptionChart({ data, timeframe }) {
  const { darkMode } = useTheme();
  if (!data || data.length === 0) return null;

  const tick = getAxisTick(darkMode);
  const gridStroke = getCartesianGridStroke(darkMode);
  const tStyle = getTooltipBoxStyle(darkMode);
  const labelStyle = getTooltipLabelStyle(darkMode);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart
        data={data}
        margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
        <XAxis dataKey="week" tick={tick} tickLine={false} />
        <YAxis tick={tick} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={tStyle} labelStyle={labelStyle} />
        <Legend
          wrapperStyle={{ paddingTop: '1rem', color: tick.fill }}
          formatter={(value) => (
            <span style={{ color: tick.fill, fontSize: '0.875rem' }}>{value}</span>
          )}
        />
        <Bar
          dataKey="current"
          name="kWh (ventana actual)"
          fill={CHART_COLORS.electricity}
          radius={[4, 4, 0, 0]}
          maxBarSize={40}
        />
        <Bar
          dataKey="previous"
          name="kWh (referencia previa)"
          fill={PREVIOUS_BAR}
          radius={[4, 4, 0, 0]}
          maxBarSize={40}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
