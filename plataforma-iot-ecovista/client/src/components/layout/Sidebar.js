import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useRealtime } from '../../context/RealtimeContext';
import { getUplinkAgeState } from '../../utils/formatUplinkAge';
import { BRANDING } from '../../config/branding';
import { getVisibleNavGroups, canShowNavItem } from '../../config/navigation';
import { NAV_GROUP_ICONS, getNavItemIcon } from '../../config/iconRegistry';
import { Icon } from '../ui/Icon';
import Avatar from '../ui/Avatar';
import './Sidebar.css';

const SIDEBAR_OPEN_SESSION_KEY = 'ecovista_sidebar_open_session';
const FRESH_UPLINK_GROUPS = new Set(['monitor', 'innovacion']);

function NavItemLink({ item, badge, sidebarCollapsed }) {
  const b = badge ?? 0;
  const iconName = getNavItemIcon(item.key, item.icon);

  return (
    <NavLink
      to={item.to}
      className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
      title={sidebarCollapsed ? item.label : undefined}
    >
      <span className="nav-item-icon-wrap" aria-hidden="true">
        <Icon name={iconName} size={18} strokeWidth={1.75} />
      </span>
      {!sidebarCollapsed && <span className="nav-item-label">{item.label}</span>}
      {b > 0 && (
        <span className="nav-item-badge" aria-label={`${b} pendientes`}>
          {sidebarCollapsed ? '' : b > 99 ? '99+' : b}
        </span>
      )}
    </NavLink>
  );
}

export default function Sidebar({
  user,
  onLogout,
  sidebarCollapsed,
  setSidebarCollapsed,
  avatarUrl,
  onOpenAvatarModal,
  recommendations = [],
  waterAlertsCount = 0,
  showNav,
  getUserDisplayName,
  getUserDisplayRole,
}) {
  const { lastLoraUplinkAt } = useRealtime();
  const location = useLocation();
  const unreadRecs = recommendations?.filter((r) => !r.is_read).length || 0;

  const navShow = (menuKey) => (showNav ? showNav(menuKey) : canShowNavItem(menuKey, user));

  const getBadge = (badgeKey) => {
    if (badgeKey === 'recs') return unreadRecs;
    if (badgeKey === 'water') return waterAlertsCount;
    return 0;
  };

  const visibleGroups = useMemo(
    () => getVisibleNavGroups(user, navShow),
    [user, showNav]
  );

  const activeGroupId = useMemo(() => {
    const match = visibleGroups.find((g) =>
      g.items.some((item) => navShow(item.key) && location.pathname.startsWith(item.to))
    );
    return match?.id ?? null;
  }, [visibleGroups, location.pathname, navShow]);

  const [openGroups, setOpenGroups] = useState(() => {
    try {
      const saved = sessionStorage.getItem(SIDEBAR_OPEN_SESSION_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      /* ignore */
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.removeItem('ecovista_sidebar_open_groups_v2');
      localStorage.removeItem('ecovista_sidebar_open_groups_v3');
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(SIDEBAR_OPEN_SESSION_KEY, JSON.stringify(openGroups));
    } catch {
      /* ignore */
    }
  }, [openGroups]);

  useEffect(() => {
    if (activeGroupId) {
      setOpenGroups((prev) => ({ ...prev, [activeGroupId]: true }));
    }
  }, [activeGroupId]);

  const isGroupOpen = (groupId) => openGroups[groupId] === true;

  const toggleGroup = (groupId) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !isGroupOpen(groupId) }));
  };

  const getGroupBadgeTotal = (group) =>
    group.items.reduce((sum, item) => {
      if (!navShow(item.key)) return sum;
      return sum + getBadge(item.badgeKey);
    }, 0);

  const hasFreshUplink = (groupId) => {
    if (!FRESH_UPLINK_GROUPS.has(groupId) || !lastLoraUplinkAt) return false;
    return getUplinkAgeState(lastLoraUplinkAt).tone === 'fresh';
  };

  const flatNavItems = useMemo(
    () =>
      visibleGroups.flatMap((g) =>
        g.items.filter((item) => navShow(item.key)).map((item) => ({ ...item, groupId: g.id }))
      ),
    [visibleGroups, showNav, user]
  );

  const displayName = getUserDisplayName?.() || 'Administrador';

  return (
    <aside className="dashboard-sidebar sidebar-shell-v3" data-tour="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <img
            src="/logo-ecovista-inmobiliaria.png"
            alt="EcoVista"
            className={`sidebar-logo-img ${sidebarCollapsed ? 'collapsed' : ''}`}
          />
        </div>
        <button
          type="button"
          className="sidebar-toggle"
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          aria-label={sidebarCollapsed ? 'Expandir menú' : 'Colapsar menú'}
          aria-expanded={!sidebarCollapsed}
        >
          <Icon name={sidebarCollapsed ? 'chevronsRight' : 'chevronsLeft'} size={18} strokeWidth={2} />
        </button>
      </div>

      <div className="sidebar-profile">
        <button
          type="button"
          className="sidebar-profile-avatar-btn"
          onClick={onOpenAvatarModal}
          aria-label="Cambiar foto de perfil"
        >
          <Avatar src={avatarUrl} name={displayName} size={sidebarCollapsed ? 'md' : 'lg'} status="online" />
        </button>
        {!sidebarCollapsed && (
          <div className="sidebar-profile-meta">
            <span className="sidebar-profile-name">{displayName}</span>
            <span className="sidebar-profile-role">{getUserDisplayRole?.()}</span>
          </div>
        )}
        {!sidebarCollapsed ? (
          <button
            type="button"
            className="sidebar-profile-logout"
            onClick={onLogout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <Icon name="logout" size={16} strokeWidth={1.75} />
          </button>
        ) : (
          <button
            type="button"
            className="sidebar-profile-logout sidebar-profile-logout--collapsed"
            onClick={onLogout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <Icon name="logout" size={16} strokeWidth={1.75} />
          </button>
        )}
      </div>

      <nav className="sidebar-nav" aria-label="Navegación principal">
        {sidebarCollapsed ? (
          flatNavItems.map((item) => (
            <NavItemLink
              key={`${item.groupId}-${item.key}`}
              item={item}
              badge={getBadge(item.badgeKey)}
              sidebarCollapsed={sidebarCollapsed}
            />
          ))
        ) : (
          visibleGroups.map((group) => {
            const open = isGroupOpen(group.id);
            const groupBadge = getGroupBadgeTotal(group);
            const visibleItems = group.items.filter((item) => navShow(item.key));
            if (visibleItems.length === 0) return null;
            const isActiveGroup = group.id === activeGroupId;
            const groupIcon = NAV_GROUP_ICONS[group.id] || 'grid';

            return (
              <div
                key={group.id}
                className={`sidebar-nav-group ${open ? 'is-open' : ''} ${isActiveGroup ? 'has-active' : ''}`}
              >
                <button
                  type="button"
                  className="sidebar-nav-group-toggle"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={open}
                  aria-controls={`sidebar-group-${group.id}`}
                >
                  <span className="sidebar-nav-group-icon" aria-hidden="true">
                    <Icon name={groupIcon} size={15} strokeWidth={1.75} />
                  </span>
                  <span className="sidebar-nav-group-toggle-label">{group.label}</span>
                  {hasFreshUplink(group.id) && (
                    <span className="sidebar-nav-group-fresh-dot" title="Telemetría reciente" />
                  )}
                  {groupBadge > 0 && (
                    <span className="sidebar-nav-group-badge">{groupBadge > 99 ? '99+' : groupBadge}</span>
                  )}
                  <Icon
                    name="chevronDown"
                    size={14}
                    strokeWidth={2}
                    className={`sidebar-nav-group-chevron ${open ? 'is-open' : ''}`}
                    aria-hidden
                  />
                </button>
                <div id={`sidebar-group-${group.id}`} className="sidebar-nav-group-items">
                  <div className="sidebar-nav-group-items-inner">
                    {visibleItems.map((item) => (
                      <NavItemLink
                        key={item.key}
                        item={item}
                        badge={getBadge(item.badgeKey)}
                        sidebarCollapsed={false}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </nav>

      <div className="sidebar-footer">
        {!sidebarCollapsed && (
          <div className="sidebar-brand-footer">
            <span className="sidebar-brand-name">{BRANDING.productName}</span>
            <span className="sidebar-brand-version">v1.2 · Plataforma ejecutiva</span>
          </div>
        )}
      </div>
    </aside>
  );
}
