import React from 'react';
import { useOutletContext } from 'react-router-dom';
import PanelRoute from '../../features/panel/PanelRoute';

export default function PanelPage() {
  const { getUserDisplayName, onLogout } = useOutletContext();
  return <PanelRoute displayName={getUserDisplayName()} onLogout={onLogout} />;
}
