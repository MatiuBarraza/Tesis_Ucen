import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  ZAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import {
  CHART_COLORS,
  getAxisTick,
  getCartesianGridStroke,
  getScatterCursorProps,
  getTooltipBoxStyle,
} from './chartTheme';
import { BRANDING } from '../../config/branding';
import './PanelAnalyticsSection.css';

function Sparkline({ data, dataKey, color, name }) {
  if (!data?.length) return null;
  return (
    <div className="panel-sparkline" title={name}>
      <span className="panel-sparkline-label">{name}</span>
      <ResponsiveContainer width="100%" height={36}>
        <BarChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 0 }}>
          <Bar dataKey={dataKey} fill={color} maxBarSize={3} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function parseReadingValue(v) {
  if (v == null || v === '') return null;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

function buildReadingsPoints(readings) {
  if (!readings?.length) return { series: [], scatter: [] };
  const labelOf = (r) => (r.time && r.date ? `${r.date} ${r.time}` : r.date || r.time || '—');
  const series = readings.map((r) => ({
    label: labelOf(r).slice(0, 18),
    electricity: parseReadingValue(r.electricity),
    water: parseReadingValue(r.water),
  }));
  const byDate = {};
  readings.forEach((r) => {
    const d = r.date || 'x';
    if (!byDate[d]) {
      byDate[d] = { eSum: 0, eN: 0, wSum: 0, wN: 0 };
    }
    const ev = parseReadingValue(r.electricity);
    const wv = parseReadingValue(r.water);
    if (ev != null) {
      byDate[d].eSum += ev;
      byDate[d].eN += 1;
    }
    if (wv != null) {
      byDate[d].wSum += wv;
      byDate[d].wN += 1;
    }
  });
  const scatter = Object.entries(byDate)
    .map(([date, o]) => ({
      x: o.eN > 0 ? o.eSum / o.eN : null,
      y: o.wN > 0 ? o.wSum / o.wN : null,
      label: date,
    }))
    .filter((p) => p.x != null && p.y != null);
  return { series, scatter };
}

function insightText(savingsData, days) {
  if (!savingsData) return null;
  const { changePercent, currentPeriod, previousPeriod } = savingsData;
  if (!changePercent) return null;
  const e = changePercent.electricity;
  const w = changePercent.water;
  const d = days || savingsData.periodDays || 30;
  const eCur = currentPeriod?.electricity;
  const wCur = currentPeriod?.water;
  const ePrev = previousPeriod?.electricity;
  const wPrev = previousPeriod?.water;
  return (
    <>
      {BRANDING.productName} — últimos {d} días: electricidad {eCur != null ? `${eCur} kWh` : '—'}
      {ePrev != null && ` (tramo previo: ${ePrev} kWh; variación ${e > 0 ? '↓ consumo' : e < 0 ? '↑ consumo' : 'sin cambio'} ${Math.abs(e || 0)}% vs tramo previo). `}
      Agua: {wCur != null ? `${wCur} L` : '—'}
      {wPrev != null && ` (previo: ${wPrev} L; variación agua ${Math.abs(w || 0)}% vs tramo previo).`}
    </>
  );
}

export default function PanelAnalyticsSection({
  readings,
  savingsData,
  timeframe,
  hasElectricitySensor = true,
  hasWaterSensor = true,
}) {
  const { darkMode } = useTheme();
  const tStyle = getTooltipBoxStyle(darkMode);
  const tick = getAxisTick(darkMode);
  const gridStroke = getCartesianGridStroke(darkMode);
  const scatterCursor = getScatterCursorProps(darkMode);
  const days = parseInt(timeframe, 10) || 30;

  const { series, scatter } = useMemo(() => buildReadingsPoints(readings), [readings]);
  const sparkData = useMemo(
    () => series.map((r, i) => ({ i, electricity: r.electricity, water: r.water })),
    [series]
  );
  const areaData = useMemo(
    () => series.map((r) => ({ label: r.label, electricity: r.electricity })),
    [series]
  );
  const elecMax = useMemo(() => {
    const nums = series.map((s) => s.electricity).filter((v) => v != null && Number.isFinite(v));
    return nums.length ? Math.max(1, ...nums) : 1;
  }, [series]);

  const lastElectricity = useMemo(() => {
    for (let i = series.length - 1; i >= 0; i -= 1) {
      const v = series[i].electricity;
      if (v != null && Number.isFinite(v)) return v;
    }
    return null;
  }, [series]);

  if (!readings?.length) {
    return (
      <div className="panel-analytics section-card">
        <h2>Exploración de datos</h2>
        <p className="panel-analytics-hint">No hay lecturas en este intervalo; amplía el rango en el análisis temporal.</p>
      </div>
    );
  }

  return (
    <div className="panel-analytics">
      {savingsData && (
        <div className="insight-callout" role="status">
          <strong>Resumen {BRANDING.productName}:</strong> {insightText(savingsData, days)}
        </div>
      )}

      <div className="panel-sparkline-row" aria-label="Tendencia rápida de medidores activos">
        {hasElectricitySensor ? (
          <Sparkline data={sparkData} dataKey="electricity" color={CHART_COLORS.electricity} name="Tend. kWh" />
        ) : null}
        {hasWaterSensor ? (
          <Sparkline data={sparkData} dataKey="water" color={CHART_COLORS.water} name="Tend. L" />
        ) : null}
      </div>

      <div className="panel-analytics-grid">
        <div className="section-card">
          <h2>
            {hasElectricitySensor && hasWaterSensor
              ? 'Consumo: electricidad y agua (doble eje)'
              : hasWaterSensor
                ? 'Consumo: agua (Litros)'
                : hasElectricitySensor
                  ? 'Consumo: electricidad (kWh)'
                  : 'Consumo (sin medidores activos)'}
          </h2>
          {!hasElectricitySensor && !hasWaterSensor ? (
            <p className="panel-analytics-hint">Electricidad y agua: No activo. Configure sensores con dev_eui en ChirpStack.</p>
          ) : (
          <div className="chart-wrap-h320">
            <ResponsiveContainer width="100%" height={320}>
              <ComposedChart data={series} margin={{ top: 16, right: 20, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="label" tick={tick} interval="preserveStartEnd" tickLine={false} />
                {hasElectricitySensor ? (
                  <YAxis
                    yAxisId="e"
                    tick={tick}
                    tickLine={false}
                    axisLine={false}
                    label={{ value: 'kWh (prom. / lectura)', ...tick, position: 'insideLeft' }}
                  />
                ) : null}
                {hasWaterSensor ? (
                  <YAxis
                    yAxisId={hasElectricitySensor ? 'w' : 'e'}
                    orientation={hasElectricitySensor ? 'right' : 'left'}
                    tick={tick}
                    tickLine={false}
                    axisLine={false}
                    label={{ value: 'Litros (prom. / lectura)', ...tick, position: hasElectricitySensor ? 'insideRight' : 'insideLeft' }}
                  />
                ) : null}
                <Tooltip contentStyle={tStyle} labelStyle={{ color: tick.fill }} />
                <Legend wrapperStyle={{ color: tick.fill }} />
                {hasElectricitySensor ? (
                  <Line
                    yAxisId="e"
                    type="monotone"
                    dataKey="electricity"
                    name="Electricidad (kWh)"
                    stroke={CHART_COLORS.electricity}
                    dot={false}
                    strokeWidth={2}
                  />
                ) : null}
                {hasWaterSensor ? (
                  <Line
                    yAxisId={hasElectricitySensor ? 'w' : 'e'}
                    type="monotone"
                    dataKey="water"
                    name="Agua (L)"
                    stroke={CHART_COLORS.water}
                    dot={false}
                    strokeWidth={2}
                  />
                ) : null}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          )}
        </div>

        {hasElectricitySensor ? (
        <div className="section-card">
          <h2>Perfil de electricidad (área)</h2>
          <div className="chart-wrap-h280">
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart data={areaData} margin={{ top: 16, right: 20, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="label" tick={tick} interval="preserveStartEnd" minTickGap={8} tickLine={false} />
                <YAxis tick={tick} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tStyle} labelStyle={{ color: tick.fill }} />
                <Area
                  type="monotone"
                  dataKey="electricity"
                  name="kWh"
                  fill={CHART_COLORS.electricity}
                  stroke={CHART_COLORS.electricity}
                  fillOpacity={0.25}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
        ) : null}
      </div>

      {hasElectricitySensor && hasWaterSensor && scatter.length >= 2 && (
        <div className="section-card">
          <h2>Relación kWh – litros por día (dispersión)</h2>
          <p className="panel-analytics-hint">Cada punto promedia las lecturas del mismo día: exploración de correlación consumo eléctrico / agua.</p>
          <div className="chart-wrap-h300">
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart margin={{ top: 16, right: 20, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="kWh"
                  tick={tick}
                  label={{ value: 'kWh (prom. día)', position: 'bottom', offset: 0, ...tick }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="L"
                  tick={tick}
                  label={{ value: 'L (prom. día)', angle: -90, position: 'insideLeft', ...tick }}
                />
                <ZAxis range={[50, 50]} />
                <Tooltip
                  contentStyle={tStyle}
                  cursor={scatterCursor}
                  formatter={(v) => (typeof v === 'number' ? v.toFixed(2) : v)}
                  labelFormatter={(_, p) => (p && p[0] && p[0].payload ? `Día ${p[0].payload.label}` : '')}
                />
                <Scatter name="Días" data={scatter} fill={CHART_COLORS.electricity} fillOpacity={0.75} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {hasElectricitySensor ? (
      <div className="section-card">
        <h2>Indicador relativo: electricidad vs máximo de la ventana</h2>
        <p className="panel-analytics-hint">Referencia de intensidad energética. Último segmento: electricidad promedio / máximo de la ventana mostrada.</p>
        <div className="radial-wrap">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart
              data={[
                {
                  name: 'Intensidad relativa (%)',
                  v:
                    lastElectricity != null && elecMax > 0
                      ? Math.min(100, (lastElectricity / elecMax) * 100)
                      : 0,
                },
              ]}
              layout="vertical"
              margin={{ top: 8, right: 40, left: 24, bottom: 8 }}
            >
              <XAxis type="number" domain={[0, 100]} tick={tick} unit="%" />
              <YAxis type="category" dataKey="name" tick={tick} width={160} />
              <Tooltip contentStyle={tStyle} />
              <Bar dataKey="v" name="Relativo %" fill={CHART_COLORS.electricity} maxBarSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      ) : null}
    </div>
  );
}
