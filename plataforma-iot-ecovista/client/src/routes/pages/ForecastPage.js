import React from 'react';
import ForecastView from '../../features/analytics/ForecastView';
import { useAppNavigation } from '../../hooks/useAppNavigation';

export default function ForecastPage() {
  const { goBack } = useAppNavigation();
  return <ForecastView onBack={goBack} />;
}
