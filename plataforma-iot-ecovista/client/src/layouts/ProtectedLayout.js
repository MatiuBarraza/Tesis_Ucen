import React, { Suspense } from 'react';
import { Outlet, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AppShellProvider, useAppShell } from '../context/AppShellContext';
import MainLayout from '../components/layout/MainLayout';
import ViewSkeleton from '../components/ui/ViewSkeleton';
import OnboardingButton from '../components/ui/OnboardingButton';
import PageTransition from '../components/ui/PageTransition';
import { resolveTourKey } from '../config/platformTours';
import { parseConfigSubView, isInvalidConfigSegment } from '../config/configRoutes';

function ProtectedLayoutInner() {
  const location = useLocation();
  const shell = useAppShell();
  const pathSegments = location.pathname.replace(/^\//, '').split('/').filter(Boolean);
  const activeMenu = pathSegments[0] || 'panel';
  const rawConfigSegment = activeMenu === 'configuracion' ? pathSegments[1] : undefined;
  const configSubView = activeMenu === 'configuracion'
    ? parseConfigSubView(rawConfigSegment)
    : 'sistema';

  if (activeMenu === 'configuracion' && isInvalidConfigSegment(rawConfigSegment)) {
    return <Navigate to="/configuracion" replace />;
  }

  return (
    <>
      <OnboardingButton sectionKey={resolveTourKey(activeMenu, configSubView)} isAdmin={shell.isAdmin} />
      <MainLayout
        user={shell.user}
        onLogout={shell.onLogout}
        sidebarCollapsed={shell.sidebarCollapsed}
        setSidebarCollapsed={shell.setSidebarCollapsed}
        avatarUrl={shell.avatarUrl}
        onOpenAvatarModal={shell.openAvatarModal}
        onScreenshot={shell.handleScreenshot}
        recommendations={shell.recommendations}
        waterAlertsCount={shell.waterAlertsCount}
        activeMenu={activeMenu}
        configSubView={configSubView}
        showNav={shell.showNav}
        getUserDisplayName={shell.getUserDisplayName}
        getUserDisplayRole={shell.getUserDisplayRole}
        isAdmin={shell.isAdmin}
        onNotificationUnreadChange={shell.handleNotificationUnreadChange}
      >
        <Suspense fallback={<ViewSkeleton />}>
          <AnimatePresence mode="wait">
            <PageTransition key={location.pathname} className="page-transition-root">
              <Outlet context={shell} />
            </PageTransition>
          </AnimatePresence>
        </Suspense>
      </MainLayout>
    </>
  );
}

export default function ProtectedLayout({ user, onLogout, refreshUser }) {
  return (
    <AppShellProvider user={user} onLogout={onLogout} refreshUser={refreshUser}>
      <ProtectedLayoutInner />
    </AppShellProvider>
  );
}

export function useOutletShell() {
  return useAppShell();
}
