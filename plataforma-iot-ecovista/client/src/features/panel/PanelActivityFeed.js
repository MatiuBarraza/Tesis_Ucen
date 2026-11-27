import React, { useEffect, useState } from 'react';
import apiClient from '../../services/apiClient';
import Timeline from '../../components/ui/Timeline';
import { Card, CardHeader, CardTitle } from '../../components/ui';
import ViewSkeleton from '../../components/ui/ViewSkeleton';

export default function PanelActivityFeed({ alertSummary }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await apiClient.get('/api/notifications', { params: { limit: 8 } });
        if (!cancelled) setNotifications(r.data?.notifications || []);
      } catch {
        if (!cancelled) setNotifications([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const alertItems = (alertSummary?.recentAlerts || alertSummary?.alerts || []).slice(0, 4).map((a) => ({
    id: `alert-${a.id}`,
    title: a.sensor_name || 'Alerta',
    description: a.message || `Umbral superado`,
    time: a.triggered_at ? new Date(a.triggered_at).toLocaleString('es-CL') : '',
    variant: 'warning',
  }));

  const notifItems = notifications.slice(0, 4).map((n) => ({
    id: `n-${n.id}`,
    title: n.title || n.type || 'Notificación',
    description: n.message || n.body || '',
    time: n.created_at ? new Date(n.created_at).toLocaleString('es-CL') : '',
    variant: n.severity === 'critical' ? 'danger' : 'default',
  }));

  const items = [...alertItems, ...notifItems].slice(0, 6);

  if (loading && items.length === 0) {
    return <ViewSkeleton label="Actividad reciente" />;
  }

  return (
    <Card className="panel-activity-feed">
      <CardHeader>
        <CardTitle>Actividad reciente</CardTitle>
      </CardHeader>
      {items.length === 0 ? (
        <p className="panel-activity-empty">Sin actividad reciente en el sistema.</p>
      ) : (
        <Timeline items={items} />
      )}
    </Card>
  );
}
