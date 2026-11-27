import React from 'react';
import RecommendationsView from '../../features/recommendations/RecommendationsView';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { useOutletContext } from 'react-router-dom';

export default function RecommendationsPage() {
  const { goBack } = useAppNavigation();
  const { handleNotificationUnreadChange } = useOutletContext();
  return (
    <RecommendationsView
      onBack={goBack}
      onRecommendationsChange={handleNotificationUnreadChange}
    />
  );
}
