import React from 'react';
import SustainabilityLoraView from '../../components/sustainability/SustainabilityLoraView';
import { useAppNavigation } from '../../hooks/useAppNavigation';

export default function SustainabilityPage() {
  const { goBack } = useAppNavigation();
  return <SustainabilityLoraView onBack={goBack} />;
}
