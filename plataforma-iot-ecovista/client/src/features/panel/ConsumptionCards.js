import React, { useMemo } from 'react';
import AnimatedCard from '../../components/ui/AnimatedCard';
import { Icon } from '../../components/ui/Icon';
import { WaterTankGauge, BulbIntensity } from '../../components/meters';
import {
  avgDailyFromReadings,
  computeMeterLevel,
  resolveMeterReference,
  thresholdForSensor,
} from '../../utils/meterLevel';
import { formatMeterValue } from '../../utils/meterDisplay';

export default function ConsumptionCards({
  consumption,
  readings = [],
  thresholds = [],
  hasElectricitySensor = true,
  hasWaterSensor = true,
  variant = 'admin',
  elecChange,
  waterChange,
}) {
  const elecAvg = useMemo(() => avgDailyFromReadings(readings, 'electricity'), [readings]);
  const waterAvg = useMemo(() => avgDailyFromReadings(readings, 'water'), [readings]);
  const elecThreshold = thresholdForSensor(thresholds, 'electricity');
  const waterThreshold = thresholdForSensor(thresholds, 'water_gray');

  const elecRef = resolveMeterReference({ thresholdLimit: elecThreshold, readingsAvg: elecAvg });
  const waterRef = resolveMeterReference({ thresholdLimit: waterThreshold, readingsAvg: waterAvg });

  const elecLevel = computeMeterLevel(consumption?.electricity, elecRef);
  const waterLevel = computeMeterLevel(consumption?.water, waterRef);

  const bulbIntensity =
    elecRef && consumption?.electricity != null
      ? Math.min(1.2, consumption.electricity / elecRef)
      : elecLevel.level / 100;

  const residentClass = variant === 'resident' ? ' resident-card' : '';

  return (
    <div className="consumption-cards">
      <AnimatedCard
        index={0}
        className={`consumption-card electricity${residentClass}${!hasElectricitySensor ? ' meter-inactive' : ''}`}
      >
        <div className="consumption-card-body">
          <div className="consumption-card-metrics">
            <div className="card-header">
              <span className="consumption-card-icon" aria-hidden="true">
                <Icon name="zap" size={16} strokeWidth={1.75} />
              </span>
              <h3>Electricidad</h3>
            </div>
            <div className="card-value">{formatMeterValue(consumption?.electricity, hasElectricitySensor, 'kWh')}</div>
            {elecChange ? (
              <div className={`card-change ${elecChange.positive ? 'positive' : 'negative'}`}>{elecChange.text}</div>
            ) : null}
          </div>
          {hasElectricitySensor ? (
            <BulbIntensity
              intensity={bulbIntensity}
              status={elecLevel.status}
              percentOfLimit={elecLevel.percentOfLimit}
              inactive={consumption?.electricity == null}
            />
          ) : null}
        </div>
      </AnimatedCard>

      <AnimatedCard
        index={1}
        className={`consumption-card water${residentClass}${!hasWaterSensor ? ' meter-inactive' : ''}`}
      >
        <div className="consumption-card-body">
          <div className="consumption-card-metrics">
            <div className="card-header">
              <span className="consumption-card-icon" aria-hidden="true">
                <Icon name="droplets" size={16} strokeWidth={1.75} />
              </span>
              <h3>Agua</h3>
            </div>
            <div className="card-value">{formatMeterValue(consumption?.water, hasWaterSensor, 'm³')}</div>
            {waterChange ? (
              <div className={`card-change ${waterChange.positive ? 'positive' : 'negative'}`}>{waterChange.text}</div>
            ) : null}
          </div>
          {hasWaterSensor ? (
            <WaterTankGauge
              level={waterLevel.level}
              status={waterLevel.status}
              percentOfLimit={waterLevel.percentOfLimit}
              inactive={consumption?.water == null}
            />
          ) : null}
        </div>
      </AnimatedCard>
    </div>
  );
}
