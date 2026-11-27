import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Chatbot from '../Chatbot';
import SetupWizard from '../onboarding/SetupWizard';
import { Icon } from '../ui/Icon';
import { useTheme } from '../../context/ThemeContext';
import './MainLayout.css';

export default function MainLayout({
  children,
  user,
  onLogout,
  sidebarCollapsed,
  setSidebarCollapsed,
  avatarUrl,
  onOpenAvatarModal,
  onScreenshot,
  recommendations,
  waterAlertsCount = 0,
  activeMenu = 'panel',
  configSubView,
  showNav,
  getUserDisplayName,
  getUserDisplayRole,
  isAdmin = true,
  onNotificationUnreadChange,
}) {
  const { darkMode } = useTheme();
  const [showWizard, setShowWizard] = useState(() => !localStorage.getItem('ecovista_onboarding_done'));

  const closeMobileSidebar = () => setSidebarCollapsed(true);

  const handleBackdropKeyDown = (e) => {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      closeMobileSidebar();
    }
  };

  return (
    <div
      className={`dashboard-container ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${darkMode ? 'dark-mode' : ''}`}
    >
      <a href="#main-content" className="skip-link">
        Saltar al contenido principal
      </a>
      <Sidebar
        user={user}
        onLogout={onLogout}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        avatarUrl={avatarUrl}
        onOpenAvatarModal={onOpenAvatarModal}
        recommendations={recommendations}
        waterAlertsCount={waterAlertsCount}
        showNav={showNav}
        getUserDisplayName={getUserDisplayName}
        getUserDisplayRole={getUserDisplayRole}
        isAdmin={isAdmin}
      />

      {!sidebarCollapsed && (
        <div
          className="sidebar-backdrop"
          onClick={closeMobileSidebar}
          onKeyDown={handleBackdropKeyDown}
          role="button"
          tabIndex={0}
          aria-label="Cerrar menú"
        />
      )}

      <main className="dashboard-main">
        <button
          type="button"
          className="sidebar-open-mobile"
          onClick={() => setSidebarCollapsed(false)}
          aria-label="Abrir menú"
          title="Abrir menú"
        >
          <Icon name="menu" size={22} strokeWidth={1.75} />
        </button>

        <Topbar
          activeMenu={activeMenu}
          configSubView={configSubView}
          onUnreadChange={onNotificationUnreadChange}
          onScreenshot={onScreenshot}
          user={user}
          onLogout={onLogout}
          getUserDisplayName={getUserDisplayName}
          avatarUrl={avatarUrl}
        />

        <div id="main-content" className="dashboard-content" tabIndex={-1}>
          {children}
        </div>
      </main>

      {showWizard && <SetupWizard onComplete={() => setShowWizard(false)} />}
      <Chatbot isAdmin={isAdmin} />
    </div>
  );
}
