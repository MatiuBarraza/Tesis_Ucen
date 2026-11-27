import React from 'react';
import { PageShell } from '../../components/ui/eco';
import ConsumptionCards from './ConsumptionCards';
import SavingsPanel from './SavingsPanel';
import PanelTrendTabs from './PanelTrendTabs';
import PanelExecutiveExport from './PanelExecutiveExport';
import PanelKpiRow from './PanelKpiRow';
import PanelActivityFeed from './PanelActivityFeed';
import PanelExecutiveSummary from './PanelExecutiveSummary';
import InsightCallout from '../../components/analytics/InsightCallout';
import AlertStrip from '../../components/analytics/AlertStrip';
import ComparisonHub from '../../components/analytics/ComparisonHub';
import ReadingsTable from './ReadingsTable';
import TimeRangePicker from '../../components/analytics/TimeRangePicker';
import ViewToolbar from '../shared/ViewToolbar';
import './panel-executive.css';

export default function AdminPanelView({
  displayName,
  consumption,
  readings,
  thresholds,
  panelHasElectricitySensor,
  panelHasWaterSensor,
  panelElecChange,
  panelWaterChange,
  savingsData,
  savingsLoading,
  insights,
  alertSummary,
  comparison,
  benchmarkData,
  benchmarkLoading,
  sustainabilitySnapshot,
  timeframe,
  setTimeframe,
  trendDataFromReadings,
  thresholdReference,
  readingsTableProps,
  onOpenAlertConfig,
  pushToast,
  onRefresh,
  refreshing = false,
  lastUpdated = null,
}) {
  const timeframePreset = timeframe === '7' ? '7d' : timeframe === '30' ? '30d' : '24h';

  const handleTimeframeChange = (preset) => {
    if (preset === '7d') setTimeframe('7');
    else if (preset === '30d') setTimeframe('30');
    else if (preset === '24h') setTimeframe('1');
  };

  return (
    <div className="panel-exec-layout" data-tour="panel">
      <PageShell
        headerActions={
          <div className="panel-exec-header-actions">
            <ViewToolbar
              lastUpdated={lastUpdated}
              onRefresh={onRefresh}
              loading={refreshing}
            />
            <TimeRangePicker value={timeframePreset} onChange={handleTimeframeChange} />
          </div>
        }
        focal={
          <PanelKpiRow
            savingsData={savingsData}
            sustainabilitySnapshot={sustainabilitySnapshot}
            alertSummary={alertSummary}
            trendDataFromReadings={trendDataFromReadings}
            loading={savingsLoading}
          />
        }
        meta={displayName}
        support={
          <>
            <div className="panel-exec-main-grid">
              <section className="panel-exec-charts-focal" aria-label="Tendencias de consumo">
                <PanelTrendTabs
                  timeframe={timeframe}
                  setTimeframe={setTimeframe}
                  trendDataFromReadings={trendDataFromReadings}
                  readings={readings}
                  savingsData={savingsData}
                  hasElectricitySensor={panelHasElectricitySensor}
                  hasWaterSensor={panelHasWaterSensor}
                  thresholdReference={thresholdReference}
                />
              </section>
              <aside className="panel-exec-side-panel" aria-label="Estado y actividad">
                <AlertStrip alertSummary={alertSummary} onOpenConfig={onOpenAlertConfig} />
                <PanelActivityFeed alertSummary={alertSummary} />
              </aside>
            </div>

            <PanelExecutiveSummary
              savingsData={savingsData}
              alertSummary={alertSummary}
              sustainabilitySnapshot={sustainabilitySnapshot}
              comparison={comparison}
            />

            <PanelExecutiveExport onToast={pushToast}>
              <section className="panel-exec-section" aria-label="Consumo en tiempo real">
                <ConsumptionCards
                  consumption={consumption}
                  readings={readings}
                  thresholds={thresholds}
                  hasElectricitySensor={panelHasElectricitySensor}
                  hasWaterSensor={panelHasWaterSensor}
                  variant="admin"
                  elecChange={panelElecChange}
                  waterChange={panelWaterChange}
                />
              </section>

              <InsightCallout insights={insights} savingsData={savingsData} />

              <ComparisonHub
                savingsData={savingsData}
                comparison={comparison}
                benchmarkData={benchmarkData}
                benchmarkLoading={benchmarkLoading}
                sustainabilitySnapshot={sustainabilitySnapshot}
                totalElectricity={savingsData?.currentPeriod?.electricity}
                totalWater={savingsData?.currentPeriod?.water}
              />

              <SavingsPanel savingsData={savingsData} savingsLoading={savingsLoading} variant="admin" />
            </PanelExecutiveExport>

            <ReadingsTable {...readingsTableProps} defaultCollapsed={false} />
          </>
        }
      />
    </div>
  );
}
