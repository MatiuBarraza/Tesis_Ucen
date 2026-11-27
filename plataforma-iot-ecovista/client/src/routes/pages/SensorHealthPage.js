import React from 'react';
import SensorHealthView from '../../features/iot/SensorHealthView';
import { useAppNavigation } from '../../hooks/useAppNavigation';

export default function SensorHealthPage() {
  const { goBack } = useAppNavigation();
  return <SensorHealthView onBack={goBack} />;
}
