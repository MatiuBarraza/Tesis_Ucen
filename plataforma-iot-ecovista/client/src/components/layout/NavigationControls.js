import React from 'react';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import { Icon } from '../ui/Icon';
import Tooltip from '../ui/Tooltip';
import './NavigationControls.css';

export default function NavigationControls() {
  const { goBack, goHome, goDashboard, canGoBack } = useAppNavigation();

  return (
    <div className="nav-controls" role="toolbar" aria-label="Navegación">
      <Tooltip content="Atrás" placement="bottom">
        <button
          type="button"
          className="nav-controls-btn"
          onClick={goBack}
          disabled={!canGoBack}
          aria-label="Ir atrás"
        >
          <Icon name="arrowLeft" size={18} strokeWidth={1.75} />
        </button>
      </Tooltip>
      <Tooltip content="Inicio" placement="bottom">
        <button
          type="button"
          className="nav-controls-btn"
          onClick={goHome}
          aria-label="Ir al inicio"
        >
          <Icon name="home" size={18} strokeWidth={1.75} />
        </button>
      </Tooltip>
      <Tooltip content="Panel ejecutivo" placement="bottom">
        <button
          type="button"
          className="nav-controls-btn nav-controls-btn--dashboard"
          onClick={goDashboard}
          aria-label="Ir al panel ejecutivo"
        >
          <Icon name="layoutDashboard" size={18} strokeWidth={1.75} />
        </button>
      </Tooltip>
    </div>
  );
}
