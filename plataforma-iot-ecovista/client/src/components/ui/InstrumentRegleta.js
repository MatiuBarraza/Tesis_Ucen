import React from 'react';
import MetricValue from './MetricValue';
import UplinkPulse from './UplinkPulse';
import { useUplinkPulseKey } from '../../hooks/useUplinkPulseKey';

/**
 * Regleta asimétrica: un KPI focal (display) + fila densa de secundarios.
 * Reemplaza grid 4-col igual (system.md Fase E).
 */
export default function InstrumentRegleta({
  focal,
  secondary = [],
  loading = false,
  pulse = false,
  pulseMeta,
  pulseSeverity = 'normal',
  className = '',
}) {
  const { pulseKey } = useUplinkPulseKey();

  const focalBlock = (
    <div className="eco-instrument-focal-inner">
      <p className="eco-instrument-focal-label">{focal?.label}</p>
      {loading ? (
        <div className="eco-instrument-skeleton" aria-hidden />
      ) : (
        <>
          <MetricValue
            value={focal?.value ?? '—'}
            unit={focal?.unit}
            size="display"
            as="div"
          />
          {focal?.delta != null && (
            <p className={`eco-instrument-delta ${focal.delta <= 0 ? 'positive' : 'negative'}`}>
              {focal.delta > 0 ? '+' : ''}
              {typeof focal.delta === 'number' ? focal.delta.toFixed(1) : focal.delta}
              % {focal.deltaLabel || 'vs periodo anterior'}
            </p>
          )}
        </>
      )}
    </div>
  );

  return (
    <section className={`eco-instrument-regleta ${className}`.trim()} data-tour="panel-kpis">
      {pulse ? (
        <UplinkPulse pulseKey={pulseKey} severity={pulseSeverity} meta={pulseMeta} className="eco-instrument-focal">
          {focalBlock}
        </UplinkPulse>
      ) : (
        <div className="eco-instrument-focal">{focalBlock}</div>
      )}

      {secondary.length > 0 && (
        <div className="eco-instrument-secondary" role="list">
          {secondary.map((item) => (
            <div key={item.label} className="eco-instrument-secondary-item" role="listitem">
              <span className="eco-instrument-secondary-label">{item.label}</span>
              {loading ? (
                <span className="eco-instrument-skeleton eco-instrument-skeleton--sm" aria-hidden />
              ) : (
                <MetricValue value={item.value ?? '—'} unit={item.unit} size="compact" as="span" />
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
