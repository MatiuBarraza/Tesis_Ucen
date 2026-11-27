import React from 'react';
import IotInventoryView from '../../features/iot/IotInventoryView';
import { useAppNavigation } from '../../hooks/useAppNavigation';

export default function IotInventoryPage() {
  const { goBack } = useAppNavigation();
  return <IotInventoryView onBack={goBack} />;
}
