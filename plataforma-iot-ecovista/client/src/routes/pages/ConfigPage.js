import React from 'react';
import ConfigRoute from '../../features/config/ConfigRoute';
import { useOutletContext } from 'react-router-dom';

export default function ConfigPage() {
  const { isAdmin } = useOutletContext();
  return <ConfigRoute isAdmin={isAdmin} />;
}
