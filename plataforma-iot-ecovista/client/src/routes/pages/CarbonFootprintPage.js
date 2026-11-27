import React from 'react';
import CarbonFootprintView from '../../features/sustainability/CarbonFootprintView';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { useOutletContext } from 'react-router-dom';

export default function CarbonFootprintPage() {
  const { goBack } = useAppNavigation();
  const { isAdmin } = useOutletContext();
  return <CarbonFootprintView onBack={goBack} isAdmin={isAdmin} />;
}
