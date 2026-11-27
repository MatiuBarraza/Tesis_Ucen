import React, { useState } from 'react';
import { TrendChart } from '../../components/charts';
import PanelAnalyticsSection from '../../components/analytics/PanelAnalyticsSection';
import './PanelTrendTabs.css';

export default function PanelTrendTabs({
  timeframe,
  setTimeframe,
  trendDataFromReadings,
  readings,
  savingsData,
  hasElectricitySensor,
  hasWaterSensor,
  thresholdReference,
}) {
  const [tab, setTab] = useState('resumen');

  return (
    <div className="panel-trend-tabs trends-section">
      <div className="section-header">
        <h2>Análisis temporal</h2>
        <div className="panel-trend-controls">
          <div className="panel-trend-tab-bar" role="tablist">
            {['resumen', 'avanzado'].map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tab === t}
                className={tab === t ? 'active' : ''}
                onClick={() => setTab(t)}
              >
                {t === 'resumen' ? 'Resumen' : 'Avanzado'}
              </button>
            ))}
          </div>
          <div className="timeframe-selector">
            <button type="button" className={timeframe === '30' ? 'active' : ''} onClick={() => setTimeframe('30')}>
              30 días
            </button>
            <button type="button" className={timeframe === '7' ? 'active' : ''} onClick={() => setTimeframe('7')}>
              7 días
            </button>
            <button type="button" className={timeframe === '1' ? 'active' : ''} onClick={() => setTimeframe('1')}>
              Hoy
            </button>
          </div>
        </div>
      </div>

      {tab === 'resumen' ? (
        <div className="chart-container">
          {trendDataFromReadings.length > 0 ? (
            <TrendChart data={trendDataFromReadings} thresholdReference={thresholdReference} />
          ) : (
            <div className="chart-empty">Sin lecturas en este período.</div>
          )}
        </div>
      ) : (
        <PanelAnalyticsSection
          readings={readings}
          savingsData={savingsData}
          timeframe={timeframe}
          hasElectricitySensor={hasElectricitySensor}
          hasWaterSensor={hasWaterSensor}
        />
      )}
    </div>
  );
}
