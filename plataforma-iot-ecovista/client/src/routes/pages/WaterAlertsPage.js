import React from 'react';
import WaterAlertsView from '../../components/sustainability/WaterAlertsView';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { useOutletContext } from 'react-router-dom';

export default function WaterAlertsPage() {
  const { goBack } = useAppNavigation();
  const { isAdmin, handleNotificationUnreadChange } = useOutletContext();
  return (
    <WaterAlertsView
      onBack={goBack}
      isAdmin={isAdmin}
      onAlertsChange={handleNotificationUnreadChange}
    />
  );
}
