import React from 'react';
import UsersView from '../../features/users/UsersView';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { useOutletContext } from 'react-router-dom';

export default function UsersPage() {
  const { goBack } = useAppNavigation();
  const { user, onLogout, isAdmin } = useOutletContext();
  return <UsersView user={user} onBack={goBack} onLogout={onLogout} isAdmin={isAdmin} />;
}
