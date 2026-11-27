import React from 'react';
import RemindersView from '../../features/reminders/RemindersView';
import { useAppNavigation } from '../../hooks/useAppNavigation';

export default function RemindersPage() {
  const { goBack } = useAppNavigation();
  return <RemindersView onBack={goBack} />;
}
