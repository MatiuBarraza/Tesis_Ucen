import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import '../styles/driver-ecovista.css';

export const ECOVISTA_DRIVER_DEFAULTS = {
  showProgress: true,
  progressText: '{{current}} de {{total}}',
  nextBtnText: 'Siguiente',
  prevBtnText: 'Anterior',
  doneBtnText: 'Finalizar',
  popoverClass: 'ecovista-driver-popover',
  overlayColor: 'rgba(2, 6, 23, 0.62)',
  stagePadding: 10,
  stageRadius: 14,
  animate: true,
  allowClose: true,
};

export function createEcoVistaDriver(options = {}) {
  return driver({
    ...ECOVISTA_DRIVER_DEFAULTS,
    ...options,
  });
}
