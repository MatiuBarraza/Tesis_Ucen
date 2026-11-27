import React from 'react';
import NotificationsPageView from '../../features/notifications/NotificationsPageView';
import { useAppNavigation } from '../../hooks/useAppNavigation';

export default function NotificationsPage() {
  const { goBack } = useAppNavigation();
  return <NotificationsPageView onBack={goBack} />;
}
