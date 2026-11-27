import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { CHART_COLORS, getAxisTick, getCartesianGridStroke, getTooltipBoxStyle } from './chartTheme';
import { BRANDING } from '../../config/branding';
import './LocationBenchmarkBlock.css';

export default function LocationBenchmarkBlock({ benchmarkData, loading }) {
  const { darkMode } = useTheme();
  const tStyle = getTooltipBoxStyle(darkMode);
  const tick = getAxisTick(darkMode);
  const gridStroke = getCartesianGridStroke(darkMode);

  const chartData = useMemo(() => {
    const locs = benchmarkData?.locations || [];
    return locs.map((l) => ({
      name: (l.location || 'Sin ubicación').slice(0, 22),
      electricity: Math.round((l.electricity || 0) * 100) / 100,
      water: Math.round(l.water || 0),
    }));
  }, [benchmarkData]);

  if (loading) {
    return <div className="benchmark-block loading">Cargando comparativa por ubicación…</div>;
  }
  if (!chartData.length) {
    return null;
  }

  const avgE = benchmarkData?.averages?.electricity;
  const avgW = benchmarkData?.averages?.water;

  return (
    <div className="benchmark-block section-card">
      <h2>Desempeño por ubicación (empresa) — {BRANDING.productName}</h2>
      <p className="benchmark-sub">
        Suma de lecturas en {benchmarkData?.periodDays || 30} días. Promedio global kWh: {avgE ?? '—'} · L: {avgW ?? '—'}
      </p>
      <div className="benchmark-chart-h">
        <ResponsiveContainer width="100%" height={Math.max(220, chartData.length * 36)}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
            <XAxis type="number" tick={tick} />
            <YAxis type="category" dataKey="name" width={120} tick={tick} tickLine={false} />
            <Tooltip contentStyle={tStyle} />
            <Legend wrapperStyle={{ color: tick.fill }} />
            <Bar dataKey="electricity" name="kWh" fill={CHART_COLORS.electricity} maxBarSize={18} />
            <Bar dataKey="water" name="Litros" fill={CHART_COLORS.water} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="benchmark-table-wrap">
        <table className="benchmark-table">
          <thead>
            <tr>
              <th>Ubicación</th>
              <th>kWh</th>
              <th>Litros</th>
              <th>vs prom. kWh</th>
            </tr>
          </thead>
          <tbody>
            {chartData.map((row) => {
              const vs =
                avgE > 0 ? `${((((row.electricity - avgE) / avgE) * 100).toFixed(1))}%` : '—';
              return (
                <tr key={row.name + row.electricity}>
                  <td>{row.name}</td>
                  <td>{row.electricity}</td>
                  <td>{row.water}</td>
                  <td>{vs}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
