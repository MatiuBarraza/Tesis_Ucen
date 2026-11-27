import React from 'react';
import { Card, CardHeader, CardTitle, Badge } from '../../components/ui';
import { Icon } from '../../components/ui/Icon';

export default function PanelExecutiveSummary({
  savingsData,
  alertSummary,
  sustainabilitySnapshot,
  comparison,
}) {
  const electricity = savingsData?.currentPeriod?.electricity;
  const water = savingsData?.currentPeriod?.water;
  const activeAlerts = alertSummary?.activeCount ?? alertSummary?.activeAlerts ?? 0;
  const iotOnline = sustainabilitySnapshot?.iotOnline ?? sustainabilitySnapshot?.devicesOnline;
  const score = sustainabilitySnapshot?.score ?? comparison?.sustainabilityScore;

  const highlights = [
    {
      icon: 'zap',
      label: 'Consumo eléctrico',
      value: electricity != null ? `${Number(electricity).toFixed(1)} kWh` : '—',
      tone: 'focal',
    },
    {
      icon: 'droplets',
      label: 'Consumo de agua',
      value: water != null ? `${Number(water).toFixed(0)} L` : '—',
      tone: 'default',
    },
    {
      icon: 'bellRing',
      label: 'Alertas activas',
      value: String(activeAlerts),
      tone: activeAlerts > 0 ? 'critical' : 'success',
    },
    {
      icon: 'cpu',
      label: 'Dispositivos en línea',
      value: iotOnline != null ? String(iotOnline) : '—',
      tone: 'default',
    },
  ];

  return (
    <Card className="panel-executive-summary">
      <CardHeader>
        <CardTitle>Resumen ejecutivo</CardTitle>
        {score != null && (
          <Badge variant="success">Score {score}</Badge>
        )}
      </CardHeader>
      <div className="panel-exec-summary-grid">
        {highlights.map((h) => (
          <div key={h.label} className={`panel-exec-summary-item panel-exec-summary-item--${h.tone}`}>
            <span className="panel-exec-summary-icon" aria-hidden>
              <Icon name={h.icon} size={18} strokeWidth={1.75} />
            </span>
            <div>
              <span className="panel-exec-summary-label">{h.label}</span>
              <strong className="panel-exec-summary-value">{h.value}</strong>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
