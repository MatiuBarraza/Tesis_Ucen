import { useCallback, useMemo } from 'react';
import { createEcoVistaDriver } from '../utils/createEcoVistaDriver';
import {
  getTourDefinition,
  resolveTourKey,
  tourStorageKey,
} from '../config/platformTours';

export function useOnboarding({ sectionKey, isAdmin = false } = {}) {
  const tourKey = useMemo(() => sectionKey || 'panel', [sectionKey]);

  const tourDefinition = useMemo(() => getTourDefinition(tourKey), [tourKey]);

  const hasCompletedTour = useCallback(() => {
    return localStorage.getItem(tourStorageKey(tourKey)) === 'true';
  }, [tourKey]);

  const startTour = useCallback(() => {
    const storageKey = tourStorageKey(tourKey);
    const driverObj = createEcoVistaDriver({
      steps: tourDefinition.steps,
      onDestroyed: () => {
        localStorage.setItem(storageKey, 'true');
      },
    });
    driverObj.drive();
  }, [tourDefinition.steps, tourKey]);

  const resetTour = useCallback(() => {
    Object.keys(localStorage)
      .filter((key) => key.startsWith('ecovista_tour_completed_'))
      .forEach((key) => localStorage.removeItem(key));
    localStorage.removeItem('ecovista_onboarding_completed');
    localStorage.removeItem('ecovista_admin_onboarding_completed');
  }, []);

  return {
    startTour,
    hasCompletedTour,
    resetTour,
    tourKey,
    tourLabel: tourDefinition.label,
    resolveTourKey,
    isAdmin,
  };
}
