import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useRealtime } from '../../context/RealtimeContext';
import NotificationCenter from '../notifications/NotificationCenter';
import UplinkAgeChip from '../ui/UplinkAgeChip';
import Breadcrumb from '../ui/Breadcrumb';
import Tooltip from '../ui/Tooltip';
import { Icon } from '../ui/Icon';
import NavigationControls from './NavigationControls';
import CommandPalette from './CommandPalette';
import UserMenu from './UserMenu';
import { getPageMeta } from '../../config/pageMeta';
import { buildNavBreadcrumbs } from '../../config/navBreadcrumbs';
import { parseConfigSubView } from '../../config/configRoutes';
import './Topbar.css';

export default function Topbar({
  activeMenu,
  configSubView,
  onUnreadChange,
  onScreenshot,
  user,
  onLogout,
  getUserDisplayName,
  avatarUrl,
}) {
  const location = useLocation();
  const { darkMode, toggleDarkMode } = useTheme();
  const { connected, lastLoraUplinkAt } = useRealtime();
  const meta = getPageMeta(activeMenu);
  const subView = configSubView ?? parseConfigSubView(
    activeMenu === 'configuracion' ? location.pathname.split('/')[2] : undefined
  );
  const breadcrumbItems = buildNavBreadcrumbs(location.pathname, subView);

  useEffect(() => {
    const h1 = document.querySelector('.app-topbar-title');
    if (h1) h1.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <header className="app-topbar app-topbar-v3">
      <div className="app-topbar-left">
        <NavigationControls />
        <Breadcrumb items={breadcrumbItems} className="app-topbar-breadcrumb" />
        <div className="app-topbar-heading">
          <h1 className="app-topbar-title" tabIndex={-1}>{meta.title}</h1>
          <p className="app-topbar-subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="app-topbar-actions">
        <CommandPalette />

        <div className="app-topbar-quick" role="toolbar" aria-label="Acciones rápidas">
          {onScreenshot && (
            <Tooltip content="Capturar pantalla" placement="bottom">
              <button
                type="button"
                className="topbar-icon-btn"
                onClick={onScreenshot}
                aria-label="Capturar pantalla"
              >
                <Icon name="camera" size={18} strokeWidth={1.75} />
              </button>
            </Tooltip>
          )}
        </div>

        <div className="app-topbar-status" aria-label="Estado del sistema">
          {!connected ? (
            <span className="eco-uplink-age-chip eco-uplink-age-chip--none" role="status" aria-live="polite">
              <Icon name="wifiOff" size={14} strokeWidth={1.75} aria-hidden />
              sin conexión en vivo
            </span>
          ) : (
            <UplinkAgeChip lastUplinkAt={lastLoraUplinkAt} />
          )}
        </div>

        <NotificationCenter onUnreadChange={onUnreadChange} />

        <Tooltip content={darkMode ? 'Modo claro' : 'Modo oscuro'} placement="bottom">
          <button
            type="button"
            className="topbar-icon-btn"
            onClick={toggleDarkMode}
            aria-label={darkMode ? 'Activar modo claro' : 'Activar modo oscuro'}
            aria-pressed={darkMode}
          >
            <Icon name={darkMode ? 'sun' : 'moon'} size={18} strokeWidth={1.75} />
          </button>
        </Tooltip>

        <UserMenu
          user={user}
          onLogout={onLogout}
          displayName={getUserDisplayName?.()}
          avatarUrl={avatarUrl}
        />
      </div>
    </header>
  );
}
