import React, { useMemo } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { CHART_COLORS, getAxisTick, getTooltipBoxStyle, getTooltipLabelStyle } from './chartTheme';
import './CompositionRing.css';

/**
 * Muestra participación aproximada: kWh vs miles de L (misma gráfica, unidades híbridas; solo guía de mix).
 */
export default function CompositionRing({ totalElectricity, totalWater }) {
  const { darkMode } = useTheme();
  const tStyle = getTooltipBoxStyle(darkMode);
  const tick = getAxisTick(darkMode);
  const tooltipLabelStyle = getTooltipLabelStyle(darkMode);
  const data = useMemo(() => {
    const e = Math.max(0, Number(totalElectricity) || 0);
    const wK = Math.max(0, (Number(totalWater) || 0) / 1000);
    return [
      { name: 'kWh (total período)', value: e },
      { name: 'Miles de litros (kL)', value: wK },
    ];
  }, [totalElectricity, totalWater]);
  const isEmpty = (data[0].value + data[1].value) === 0;
  if (isEmpty) {
    return (
      <div className="composition-ring section-card">
        <h2>Composición del periodo</h2>
        <p className="composition-ring-hint">No hay totales en el rango para graficar la composición.</p>
      </div>
    );
  }
  return (
    <div className="composition-ring section-card">
      <h2>Composición del periodo (escala aprox. para lectura gráfica)</h2>
      <p className="composition-ring-hint">kWh frente a miles de litros; no es costo energético comparativo estricto.</p>
      <div className="composition-ring-h">
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={68}
              outerRadius={100}
              paddingAngle={2}
            >
              <Cell fill={CHART_COLORS.electricity} />
              <Cell fill={CHART_COLORS.water} />
            </Pie>
            <Tooltip
              contentStyle={tStyle}
              labelStyle={tooltipLabelStyle}
              formatter={(v) => (Number(v) < 2 && data[0].value < 0.1 ? v : Math.round(v * 100) / 100)}
            />
            <Legend wrapperStyle={{ color: tick.fill }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
