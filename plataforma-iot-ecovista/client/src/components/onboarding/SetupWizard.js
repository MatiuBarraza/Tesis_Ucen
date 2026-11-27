import React, { useState } from 'react';
import { createEcoVistaDriver } from '../../utils/createEcoVistaDriver';
import { Icon } from '../ui/Icon';
import './SetupWizard.css';

const STEPS = [
  {
    title: 'Bienvenido a EcoVista',
    body: 'Configura tu plataforma de monitoreo IoT en pocos pasos y empieza a visualizar consumo y alertas.',
    icon: 'sparkles',
  },
  {
    title: 'Conecta tus sensores',
    body: 'Vincula medidores LoRaWAN en ChirpStack usando el devEUI de cada dispositivo.',
    icon: 'cpu',
  },
  {
    title: 'Define alertas',
    body: 'Establece umbrales de consumo y canales de notificación para actuar a tiempo.',
    icon: 'bell',
  },
  {
    title: 'Personaliza el panel',
    body: 'Organiza widgets y métricas para tener una vista ejecutiva clara de tu operación.',
    icon: 'grid',
  },
];

export default function SetupWizard({ onComplete }) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];

  const finish = (withTour = false) => {
    localStorage.setItem('ecovista_onboarding_done', '1');
    if (withTour) {
      const d = createEcoVistaDriver({
        steps: [
          { element: '[data-tour="panel"]', popover: { title: 'Panel', description: 'Vista principal de consumo y KPIs.', side: 'bottom' } },
          { element: '[data-tour="sidebar"]', popover: { title: 'Menú', description: 'Navega entre módulos de la plataforma.', side: 'right' } },
        ],
      });
      d.drive();
    }
    onComplete?.();
  };

  return (
    <div className="setup-wizard-overlay" role="presentation">
      <div className="setup-wizard" role="dialog" aria-modal="true" aria-labelledby="wizard-title">
        <div className="setup-wizard-progress" aria-hidden="true">
          {STEPS.map((_, index) => (
            <span
              key={STEPS[index].title}
              className={[
                'setup-wizard-dot',
                index === step ? 'is-active' : '',
                index < step ? 'is-done' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            />
          ))}
        </div>

        <div className="setup-wizard-icon" aria-hidden="true">
          <Icon name={current.icon} size={24} strokeWidth={1.75} />
        </div>

        <span className="setup-wizard-step-label">
          Paso {step + 1} de {STEPS.length}
        </span>
        <h2 id="wizard-title" className="setup-wizard-title">
          {current.title}
        </h2>
        <p className="setup-wizard-body">{current.body}</p>

        <div className="setup-wizard-actions">
          <button type="button" className="setup-wizard-skip" onClick={() => finish(false)}>
            Omitir configuración
          </button>
          <div className="setup-wizard-actions-main">
            {step > 0 && (
              <button
                type="button"
                className="setup-wizard-btn setup-wizard-btn--secondary"
                onClick={() => setStep((s) => s - 1)}
              >
                Anterior
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                className="setup-wizard-btn setup-wizard-btn--primary"
                onClick={() => setStep((s) => s + 1)}
              >
                Siguiente
                <Icon name="arrowRight" size={16} strokeWidth={2} aria-hidden />
              </button>
            ) : (
              <button
                type="button"
                className="setup-wizard-btn setup-wizard-btn--primary"
                onClick={() => finish(true)}
              >
                Finalizar y tour
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
