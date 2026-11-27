import React from 'react';
import { useOnboarding } from '../../hooks/useOnboarding';
import { Icon } from './Icon';
import './OnboardingButton.css';

export default function OnboardingButton({ sectionKey, isAdmin = false }) {
  const { startTour, hasCompletedTour, tourLabel } = useOnboarding({ sectionKey, isAdmin });
  const completed = hasCompletedTour();

  return (
    <button
      type="button"
      className={`onboarding-fab${completed ? ' is-completed' : ''}`}
      onClick={startTour}
      aria-label={`Tour guiado: ${tourLabel}`}
      title={`Tour: ${tourLabel}`}
    >
      <span className="onboarding-fab-icon" aria-hidden="true">
        <Icon name="sparkles" size={16} strokeWidth={2} />
      </span>
      <span className="onboarding-fab-label">
        {completed ? `Repetir tour · ${tourLabel}` : `Tour · ${tourLabel}`}
      </span>
    </button>
  );
}
