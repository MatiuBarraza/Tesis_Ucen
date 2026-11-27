import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import './styles/ecovista-theme.css';
import './styles/ecovista-primitives.css';
import './styles/ecovista-2026.css';
import './styles/animations.css';
import './styles/mobile.css';
import './components/ui/ui-v2.css';
import './styles/legacy/index.css';
import './styles/ecovista-phase-f.css';
import './features/shared/executive-view.css';
import './features/gestion/legacy-admin.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
