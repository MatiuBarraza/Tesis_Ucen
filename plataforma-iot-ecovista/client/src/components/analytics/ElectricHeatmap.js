import React, { useMemo } from 'react';
import { useTheme } from '../../context/ThemeContext';
import './ElectricHeatmap.css';

export default function ElectricHeatmap({ heatmap }) {
  const { darkMode } = useTheme();
  const matrix = useMemo(() => {
    if (!heatmap?.available || !heatmap.cells) return null;
    return heatmap.cells;
  }, [heatmap]);

  if (!heatmap) return null;
  if (heatmap.available === false) {
    return (
      <div className="heatmap-card section-card">
        <h2>Mapa de calor (electricidad)</h2>
        <p className="heatmap-hint">{heatmap.message || 'No disponible'}</p>
      </div>
    );
  }
  if (!matrix) return null;
  const max = heatmap.max || 1;
  const dayLabels = heatmap.dayLabels || ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return (
    <div className="heatmap-card section-card">
      <h2>Mapa de calor: suma de kWh eléctricos por día de la semana y hora</h2>
      <p className="heatmap-hint">{heatmap.metric}</p>
      <div className="heatmap-table-wrap" role="img" aria-label="Mapa de calor de consumo eléctrico">
        <table className="heatmap-table">
          <thead>
            <tr>
              <th className="heatmap-corner" />
              {Array.from({ length: 24 }, (_, h) => (
                <th key={h} className="heatmap-hour">
                  {h}h
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, d) => (
              <tr key={d}>
                <th className="heatmap-dow">{dayLabels[d]}</th>
                {row.map((cell, h) => {
                  const base = darkMode ? 0.28 : 0.15;
                  const span = darkMode ? 0.72 : 0.85;
                  const op = base + span * (cell / max);
                  return (
                    <td
                      key={h}
                      className="heatmap-cell"
                      style={{ background: `rgba(157, 184, 56, ${op})` }}
                      title={`${dayLabels[d]} ${h}:00 — ${Math.round(cell * 10) / 10}`}
                    />
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
