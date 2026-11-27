import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { listNotifications, markNotificationRead } from '../../services/notifications.api';
import { getEnvNumber } from '../../config/env';
import { useRealtime } from '../../context/RealtimeContext';
import EmptyState from '../ui/EmptyState';
import { NOTIFICATION_ROUTE_MAP } from '../../config/notificationRoutes';
import './NotificationCenter.css';

const SEVERITY_LABELS = {
  critical: 'Crítica',
  warning: 'Advertencia',
  info: 'Informativa',
};

export default function NotificationCenter({ onUnreadChange }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const panelRef = useRef(null);
  const navigate = useNavigate();

  const fetchNotifications = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;
      setLoading(true);
      const data = await listNotifications({ limit: 25 });
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
      onUnreadChange?.(data.unreadCount || 0);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [onUnreadChange]);

  const { subscribe } = useRealtime();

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

  useEffect(() => {
    const onClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const markRead = async (item, navigateTo) => {
    try {
      if (item.source !== 'alert_history') {
        await markNotificationRead({ source: item.source, sourceId: item.sourceId });
      }
      fetchNotifications();
      if (navigateTo) {
        setOpen(false);
        navigate(navigateTo);
      }
    } catch (err) {
      console.error('Error marking notification read:', err);
    }
  };

  const grouped = {
    critical: notifications.filter((n) => n.severity === 'critical' && !n.read),
    warning: notifications.filter((n) => n.severity === 'warning' && !n.read),
    info: notifications.filter((n) => n.severity === 'info' && !n.read),
    read: notifications.filter((n) => n.read),
  };

  return (
    <div className="notification-center" ref={panelRef}>
      <button
        type="button"
        className="topbar-icon-btn"
        onClick={() => setOpen(!open)}
        aria-label="Notificaciones"
        title="Centro de notificaciones"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="topbar-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notification-panel">
          <header className="notification-panel-header">
            <h3>Notificaciones</h3>
            <span className="notification-count">{unreadCount} sin leer</span>
          </header>
          <div className="notification-panel-body">
            {loading && notifications.length === 0 ? (
              <div className="notification-loading">Cargando…</div>
            ) : notifications.length === 0 ? (
              <EmptyState
                title="Sin notificaciones"
                description="Alertas ambientales, recomendaciones y eventos IoT aparecerán aquí."
              />
            ) : (
              <>
                {['critical', 'warning', 'info'].map((sev) =>
                  grouped[sev].length > 0 ? (
                    <div key={sev} className="notification-group">
                      <p className="notification-group-label">{SEVERITY_LABELS[sev]}</p>
                      {grouped[sev].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`notification-item severity-${item.severity}`}
                          onClick={() => markRead(item, NOTIFICATION_ROUTE_MAP[item.source])}
                        >
                          <strong>{item.title}</strong>
                          <span>{item.message}</span>
                          <time>{new Date(item.created_at).toLocaleString('es-CL')}</time>
                        </button>
                      ))}
                    </div>
                  ) : null
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
