import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { listNotifications, markNotificationRead } from '../../services/notifications.api';
import { getEnvNumber } from '../../config/env';
import { useRealtime } from '../../context/RealtimeContext';
import EmptyState from '../../components/ui/EmptyState';
import { EcoViewShell } from '../../components/ui/eco';
import { Button } from '../../components/ui';
import FeatureKpiGrid from '../shared/FeatureKpiGrid';
import { NOTIFICATION_ROUTE_MAP } from '../../config/notificationRoutes';
import '../eco-feature-view.css';

const SEVERITY_LABELS = {
  critical: 'Crítica',
  warning: 'Advertencia',
  info: 'Informativa',
};

function fmtDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('es-CL', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export default function NotificationsPageView({ onBack }) {
  const navigate = useNavigate();
  const { subscribe } = useRealtime();
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listNotifications({ limit: 50 });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const pollMs = getEnvNumber('DASHBOARD_POLL_MS', 60000);
    const timer = setInterval(fetchNotifications, pollMs);
    const unsub = subscribe('alert:new', fetchNotifications);
    return () => {
      clearInterval(timer);
      unsub();
    };
  }, [fetchNotifications, subscribe]);

  const markRead = async (item) => {
    try {
      if (item.source !== 'alert_history') {
        await markNotificationRead({ source: item.source, sourceId: item.sourceId });
      }
      fetchNotifications();
      const route = NOTIFICATION_ROUTE_MAP[item.source];
      if (route) navigate(route);
    } catch {
      /* ignore */
    }
  };

  const markAllRead = async () => {
    const unread = notifications.filter((n) => !n.isRead);
    await Promise.all(
      unread.map((item) =>
        markNotificationRead({ source: item.source, sourceId: item.sourceId }).catch(() => {})
      )
    );
    fetchNotifications();
  };

  return (
    <EcoViewShell
      dataTour="notificaciones"
      onBack={onBack}
      headerActions={
        unreadCount > 0 ? (
          <Button type="button" variant="secondary" size="sm" onClick={markAllRead}>
            Marcar todas como leídas
          </Button>
        ) : null
      }
      focal={
        <FeatureKpiGrid
          dataTour="notificaciones-kpis"
          loading={loading && notifications.length === 0}
          items={[
            {
              label: 'Pendientes de revisión',
              value: unreadCount,
              unit: unreadCount === 1 ? 'aviso' : 'avisos',
              iconName: 'bellRing',
              variant: 'focal',
            },
            {
              label: 'Total registradas',
              value: notifications.length,
              unit: '',
              iconName: 'clipboardList',
            },
          ]}
        />
      }
    >
      {loading && notifications.length === 0 ? (
        <div className="loading">Cargando notificaciones…</div>
      ) : notifications.length === 0 ? (
        <EmptyState
          title="Sin notificaciones"
          description="Cuando haya alertas o eventos relevantes, aparecerán aquí."
        />
      ) : (
        <ul className="eco-notif-page-list section-card" data-tour="notificaciones-lista">
          {notifications.map((item) => (
            <li
              key={`${item.source}-${item.sourceId}`}
              className={`eco-notif-page-item${item.isRead ? '' : ' unread'}`}
            >
              <div>
                <span className={`eco-notif-severity ${item.severity || 'info'}`}>
                  {SEVERITY_LABELS[item.severity] || 'Info'}
                </span>
                <strong style={{ display: 'block', marginTop: '0.35rem' }}>{item.title}</strong>
                <p style={{ margin: '0.25rem 0', opacity: 0.85, fontSize: '0.9rem' }}>{item.message}</p>
                <small style={{ opacity: 0.65 }}>{fmtDate(item.createdAt)}</small>
              </div>
              <button type="button" className="eco-btn-secondary" onClick={() => markRead(item)}>
                {item.isRead ? 'Ver' : 'Leer'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </EcoViewShell>
  );
}
