import React from 'react';
import ReportsView from '../../features/reports/ReportsView';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { useOutletContext } from 'react-router-dom';

export default function ReportsPage() {
  const { goBack } = useAppNavigation();
  const { onLogout, isAdmin } = useOutletContext();
  return <ReportsView onBack={goBack} onLogout={onLogout} isAdmin={isAdmin} />;
}
