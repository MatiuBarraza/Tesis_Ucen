import React, { useMemo } from 'react';
import { KPI, KPIGrid, SkeletonKPI, Tooltip, Icon, KpiSparkline } from '../../components/ui';
import UplinkPulse from '../../components/ui/UplinkPulse';
import { useUplinkPulseKey } from '../../hooks/useUplinkPulseKey';
import { getChartColors } from '../../components/analytics/chartTheme';

function sparkFromTrend(trendData, key, max = 14) {
  if (!Array.isArray(trendData) || trendData.length === 0) return [];
  return trendData
    .slice(-max)
    .map((row) => row[key])
    .filter((v) => v != null && Number.isFinite(v));
}

function isEmptyVal(v) {
  return v == null || v === '' || (typeof v === 'number' && Number.isNaN(v));
}

/** Widgets ejecutivos premium — reemplaza InstrumentRegleta en panel admin */
export default function PanelKpiRow({
  savingsData,
  sustainabilitySnapshot,
  alertSummary,
  trendDataFromReadings = [],
  loading = false,
  pulse = true,
}) {
  const { pulseKey } = useUplinkPulseKey();
  const colors = getChartColors();

  const elecDelta = savingsData?.changePercent?.electricity ?? null;
  const waterDelta = savingsData?.changePercent?.water ?? null;
  const co2Value =
    sustainabilitySnapshot?.ytd?.co2eKg ??
    sustainabilitySnapshot?.ytdCo2eKg ??
    sustainabilitySnapshot?.totalCO2eKg ??
    null;
  const sensorsOnline = alertSummary?.sensorsOnline ?? alertSummary?.onlineCount;
  const sensorsTotal = alertSummary?.sensorsTotal ?? alertSummary?.totalSensors;
  const activeAlerts = alertSummary?.activeAlerts;

  const elecSpark = useMemo(
    () => sparkFromTrend(trendDataFromReadings, 'electricity'),
    [trendDataFromReadings]
  );
  const waterSpark = useMemo(() => sparkFromTrend(trendDataFromReadings, 'water'), [trendDataFromReadings]);

  const sensorValue =
    sensorsOnline != null && sensorsTotal != null
      ? `${sensorsOnline}/${sensorsTotal}`
      : activeAlerts != null
        ? String(activeAlerts)
        : null;

  const sensorMeta =
    sensorsOnline != null && sensorsTotal != null
      ? `${sensorsTotal - sensorsOnline} fuera de línea`
      : activeAlerts != null
        ? 'Requieren revisión'
        : null;

  if (loading) {
    return (
      <KPIGrid focalFirst>
        <SkeletonKPI />
        <SkeletonKPI />
        <SkeletonKPI />
        <SkeletonKPI />
      </KPIGrid>
    );
  }

  const elecKpi = (
    <KPI
      variant="focal"
      resource="electric"
      label="Consumo eléctrico"
      icon={<Icon name="zap" size={16} strokeWidth={1.75} />}
      value={savingsData?.currentPeriod?.electricity}
      unit="kWh"
      trend={elecDelta}
      trendInvert
      trendLabel="vs período anterior"
      meta="Energía del período seleccionado"
      sparkline={<KpiSparkline data={elecSpark} color={colors.electricity} width={140} />}
      emptyDescription="Sin lecturas eléctricas en el período"
    />
  );

  return (
    <KPIGrid focalFirst className="panel-kpi-grid" data-tour="panel-kpis">
      {pulse ? (
        <UplinkPulse pulseKey={pulseKey} severity="normal" meta={{ gateway: 'panel' }} className="panel-kpi-focal-wrap">
          {elecKpi}
        </UplinkPulse>
      ) : (
        <div className="panel-kpi-focal-wrap">{elecKpi}</div>
      )}

      <Tooltip content="Consumo de agua en el período activo" placement="top">
        <KPI
          resource="water"
          label="Agua"
          icon={<Icon name="droplets" size={16} strokeWidth={1.75} />}
          value={savingsData?.currentPeriod?.water}
          unit="L"
          trend={waterDelta}
          trendInvert
          trendLabel="vs período anterior"
          sparkline={<KpiSparkline data={waterSpark} color={colors.water} width={100} />}
          variant={isEmptyVal(savingsData?.currentPeriod?.water) ? 'empty' : 'default'}
          emptyDescription="Sin lecturas de agua"
        />
      </Tooltip>

      <Tooltip content="Estimación de emisiones CO₂e acumuladas" placement="top">
        <KPI
          resource="co2"
          label="Huella CO₂e"
          icon={<Icon name="cloud" size={16} strokeWidth={1.75} />}
          value={co2Value}
          unit="kg"
          meta="Estimación del período"
          variant={isEmptyVal(co2Value) ? 'empty' : 'default'}
          emptyDescription="Sin datos de carbono"
        />
      </Tooltip>

      <Tooltip
        content={
          sensorsOnline != null
            ? 'Dispositivos conectados a la red LoRa'
            : 'Alertas operativas pendientes'
        }
        placement="top"
      >
        <KPI
          resource="iot"
          label="Red IoT"
          icon={<Icon name="cpu" size={16} strokeWidth={1.75} />}
          value={sensorValue}
          unit={
            sensorsOnline != null && sensorsTotal != null
              ? 'en línea'
              : activeAlerts != null
                ? 'alertas'
                : undefined
          }
          meta={sensorMeta}
          variant={sensorValue == null ? 'empty' : 'default'}
          emptyDescription="Sin estado de sensores"
        />
      </Tooltip>
    </KPIGrid>
  );
}
