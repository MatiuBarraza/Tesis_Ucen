import React from 'react';
import InsightsView from '../../features/sustainability/InsightsView';
import { useAppNavigation } from '../../hooks/useAppNavigation';

export default function InsightsPage() {
  const { goBack } = useAppNavigation();
  return <InsightsView onBack={goBack} />;
}
