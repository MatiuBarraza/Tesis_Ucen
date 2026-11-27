import React from 'react';
import ProfileView from '../../features/account/ProfileView';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { useOutletContext } from 'react-router-dom';

export default function ProfilePage() {
  const { goBack } = useAppNavigation();
  const { onLogout, handleProfileUserUpdated } = useOutletContext();
  return (
    <ProfileView
      onBack={goBack}
      onLogout={onLogout}
      onUserUpdated={handleProfileUserUpdated}
    />
  );
}
