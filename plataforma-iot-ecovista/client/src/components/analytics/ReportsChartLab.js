import React, { useRef, useState, useMemo, useCallback } from 'react';
import { captureElementAsPng, downloadDataUrl } from '../../utils/captureScreenshot';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  Brush,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import {
  CHART_COLORS,
  getAxisTick,
  getCartesianGridStroke,
  getTooltipBoxStyle,
  getTooltipLabelStyle,
} from './chartTheme';
import './ReportsChartLab.css';

const TYPES = [
  { id: 'grouped', label: 'Barras' },
  { id: 'line', label: 'Líneas' },
  { id: 'area', label: 'Área' },
  { id: 'mix100', label: 'Mix % (por bucket)' },
];

export default function ReportsChartLab({ data, hasPeriodB, onToast }) {
  const { darkMode } = useTheme();
  const tStyle = getTooltipBoxStyle(darkMode);
  const tick = getAxisTick(darkMode);
  const tooltipLabelStyle = getTooltipLabelStyle(darkMode);
  const legendStyle = { color: tick.fill };
  const [chartType, setChartType] = useState('grouped');
  const [dualAxis, setDualAxis] = useState(true);
  const chartBoxRef = useRef(null);
  const hasB = hasPeriodB && data?.[0] && 'electricityB' in data[0];

  const withMix = useMemo(
    () =>
      (data || []).map((d) => {
        const e = Number(d.electricity) || 0;
        const w = Number(d.water) || 0;
        const t = e + w;
        return {
          ...d,
          pctE: t > 0 ? (e / t) * 100 : 0,
          pctW: t > 0 ? (w / t) * 100 : 0,
        };
      }),
    [data]
  );

  const avgElec = useMemo(() => {
    if (!data?.length) return 0;
    const s = data.reduce((a, d) => a + (Number(d.electricity) || 0), 0);
    return s / data.length;
  }, [data]);
  const avgWat = useMemo(() => {
    if (!data?.length) return 0;
    const s = data.reduce((a, d) => a + (Number(d.water) || 0), 0);
    return s / data.length;
  }, [data]);

  const exportPng = useCallback(async () => {
    if (!chartBoxRef.current) return;
    try {
      const dataUrl = await captureElementAsPng(chartBoxRef.current, {
        backgroundColor: darkMode ? '#252526' : '#ffffff',
        scale: 2,
      });
      downloadDataUrl(dataUrl, `ecovista-informe-grafico-${new Date().toISOString().slice(0, 10)}.png`);
      onToast?.('success', 'Gráfico exportado a PNG');
    } catch (e) {
      console.error(e);
      onToast?.('error', 'No se pudo exportar el gráfico');
    }
  }, [darkMode, onToast]);

  if (!data?.length) {
    return <p className="report-chart-lab-empty">Aplica filtros y carga datos para el laboratorio de gráficos.</p>;
  }

  const showBrush = data.length > 6;
  const gridStroke = getCartesianGridStroke(darkMode);

  return (
    <div className="report-chart-lab">
      <div className="report-chart-lab-toolbar">
        <div className="report-chart-lab-types" role="group" aria-label="Tipo de gráfico">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={chartType === t.id ? 'active' : ''}
              onClick={() => setChartType(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        {chartType !== 'mix100' && (
          <label className="report-chart-lab-dual">
            <input type="checkbox" checked={dualAxis} onChange={(e) => setDualAxis(e.target.checked)} />
            Doble eje (kWh / L)
          </label>
        )}
        <button type="button" className="report-chart-lab-png" onClick={exportPng}>
          Exportar PNG
        </button>
      </div>
      {chartType === 'mix100' && (
        <p className="report-chart-lab-note">
          Mix %: participación aproximada de cada medición dentro del total (kWh + L) de ese bucket. Solo para ver **perfil**,
          unidades mezcladas; no es análisis económico.
        </p>
      )}

      <div className="report-chart-lab-plot" ref={chartBoxRef}>
        <div className="report-chart-lab-h">
          <ResponsiveContainer width="100%" height={400}>
            {chartType === 'mix100' ? (
              <ComposedChart data={withMix} margin={{ top: 12, right: 20, left: 8, bottom: showBrush ? 32 : 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="label" tick={tick} height={50} tickLine={false} interval="preserveStartEnd" />
                <YAxis
                  tick={tick}
                  tickLine={false}
                  domain={[0, 100]}
                  unit="%"
                  label={{ value: 'Participación en el bucket (%)', angle: -90, position: 'insideLeft', ...tick }}
                />
                <Tooltip contentStyle={tStyle} labelStyle={tooltipLabelStyle} />
                <Legend wrapperStyle={legendStyle} />
                <Bar dataKey="pctE" name="Peso kWh" stackId="m" fill={CHART_COLORS.electricity} maxBarSize={50} />
                <Bar dataKey="pctW" name="Peso L" stackId="m" fill={CHART_COLORS.water} maxBarSize={50} />
                {showBrush && <Brush dataKey="label" height={24} tickFormatter={() => ''} stroke={CHART_COLORS.water} />}
              </ComposedChart>
            ) : (
              <ComposedChart data={data} margin={{ top: 12, right: dualAxis ? 20 : 12, left: 8, bottom: showBrush ? 32 : 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="label" tick={tick} height={50} tickLine={false} interval="preserveStartEnd" minTickGap={8} />
                {dualAxis ? (
                  <>
                    <YAxis
                      yAxisId="e"
                      tick={tick}
                      tickLine={false}
                      axisLine={false}
                      label={{ value: 'kWh', angle: -90, position: 'insideLeft', ...tick }}
                    />
                    <YAxis
                      yAxisId="w"
                      orientation="right"
                      tick={tick}
                      tickLine={false}
                      axisLine={false}
                      label={{ value: 'L', position: 'insideRight', ...tick }}
                    />
                    <Tooltip contentStyle={tStyle} labelStyle={tooltipLabelStyle} />
                    <Legend wrapperStyle={legendStyle} />
                    <ReferenceLine
                      yAxisId="e"
                      y={avgElec}
                      stroke={CHART_COLORS.ref}
                      strokeDasharray="4 4"
                      label={{ value: 'μ kWh', position: 'top', ...tick, fontSize: 10 }}
                    />
                    {chartType === 'grouped' && (
                      <>
                        <Bar yAxisId="e" dataKey="electricity" name="kWh" fill={CHART_COLORS.electricity} maxBarSize={28} />
                        <Bar yAxisId="w" dataKey="water" name="L" fill={CHART_COLORS.water} maxBarSize={28} />
                      </>
                    )}
                    {chartType === 'line' && (
                      <>
                        <Line
                          yAxisId="e"
                          type="monotone"
                          dataKey="electricity"
                          name="kWh"
                          stroke={CHART_COLORS.electricity}
                          dot={false}
                          strokeWidth={2}
                        />
                        <Line
                          yAxisId="w"
                          type="monotone"
                          dataKey="water"
                          name="L"
                          stroke={CHART_COLORS.water}
                          dot={false}
                          strokeWidth={2}
                        />
                        {hasB && (
                          <>
                            <Line
                              yAxisId="e"
                              type="monotone"
                              dataKey="electricityB"
                              name="kWh (período B)"
                              stroke={CHART_COLORS.elecB}
                              dot={false}
                              strokeWidth={1.5}
                              strokeDasharray="5 5"
                            />
                            <Line
                              yAxisId="w"
                              type="monotone"
                              dataKey="waterB"
                              name="L (período B)"
                              stroke={CHART_COLORS.waterB}
                              dot={false}
                              strokeWidth={1.5}
                              strokeDasharray="5 5"
                            />
                          </>
                        )}
                      </>
                    )}
                    {chartType === 'area' && (
                      <>
                        <Area
                          yAxisId="e"
                          type="monotone"
                          dataKey="electricity"
                          name="kWh"
                          fill={CHART_COLORS.electricity}
                          stroke={CHART_COLORS.electricity}
                          fillOpacity={0.2}
                        />
                        <Area
                          yAxisId="w"
                          type="monotone"
                          dataKey="water"
                          name="L"
                          fill={CHART_COLORS.water}
                          stroke={CHART_COLORS.water}
                          fillOpacity={0.2}
                        />
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <YAxis tick={tick} tickLine={false} />
                    <Tooltip contentStyle={tStyle} labelStyle={tooltipLabelStyle} />
                    <Legend wrapperStyle={legendStyle} />
                    <ReferenceLine y={avgElec + avgWat} stroke="transparent" />
                    {chartType === 'grouped' && (
                      <>
                        <Bar dataKey="electricity" name="kWh" fill={CHART_COLORS.electricity} maxBarSize={32} />
                        <Bar dataKey="water" name="L" fill={CHART_COLORS.water} maxBarSize={32} />
                      </>
                    )}
                    {chartType === 'line' && (
                      <>
                        <Line type="monotone" dataKey="electricity" name="kWh" stroke={CHART_COLORS.electricity} dot={false} />
                        <Line type="monotone" dataKey="water" name="L" stroke={CHART_COLORS.water} dot={false} />
                      </>
                    )}
                    {chartType === 'area' && (
                      <>
                        <Area type="monotone" dataKey="electricity" name="kWh" fill={CHART_COLORS.electricity} stroke={CHART_COLORS.electricity} fillOpacity={0.2} />
                        <Area type="monotone" dataKey="water" name="L" fill={CHART_COLORS.water} stroke={CHART_COLORS.water} fillOpacity={0.2} />
                      </>
                    )}
                  </>
                )}
                {showBrush && <Brush dataKey="label" height={24} stroke={CHART_COLORS.electricity} />}
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
