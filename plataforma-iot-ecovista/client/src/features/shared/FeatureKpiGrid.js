import React from 'react';
import { KPI, KPIGrid, SkeletonKPI } from '../../components/ui';
import { Icon } from '../../components/ui/Icon';
import UplinkPulse from '../../components/ui/UplinkPulse';
import { useUplinkPulseKey } from '../../hooks/useUplinkPulseKey';

/**
 * Grid de KPIs ejecutivos para vistas feature.
 * @param {Array<object>} items — props de KPI + opcional `iconName` (string)
 */
export default function FeatureKpiGrid({
  items = [],
  loading = false,
  pulse = false,
  pulseMeta,
  focalFirst = true,
  className = '',
  skeletonCount = 4,
  dataTour,
}) {
  const { pulseKey } = useUplinkPulseKey();

  if (loading) {
    return (
      <KPIGrid focalFirst={focalFirst} className={className} data-tour={dataTour}>
        {Array.from({ length: Math.min(skeletonCount, Math.max(items.length, 4)) }, (_, i) => (
          <SkeletonKPI key={i} />
        ))}
      </KPIGrid>
    );
  }

  const renderKpi = (item, idx) => {
    const { iconName, icon: iconNode, ...kpiProps } = item;
    const icon = iconName ? <Icon name={iconName} size={16} strokeWidth={1.75} /> : iconNode;
    return <KPI key={item.label || idx} {...kpiProps} icon={icon} />;
  };

  const nodes = items.map(renderKpi);
  if (!nodes.length) return null;

  if (pulse && nodes.length > 0) {
    const [first, ...rest] = nodes;
    return (
      <KPIGrid focalFirst={focalFirst} className={className} data-tour={dataTour}>
        <UplinkPulse pulseKey={pulseKey} meta={pulseMeta} className="exec-kpi-pulse-wrap">
          {first}
        </UplinkPulse>
        {rest}
      </KPIGrid>
    );
  }

  return <KPIGrid focalFirst={focalFirst} className={className} data-tour={dataTour}>{nodes}</KPIGrid>;
}
