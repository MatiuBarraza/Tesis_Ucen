import React from 'react';
import { BackButton } from '../../components/ui/eco';
import { Button } from '../../components/ui';
import { Icon } from '../../components/ui/Icon';
import '../../features/gestion/legacy-admin.css';

const CONFIG_LINKS = [
  { key: 'empresa', label: 'Gestión de empresa', icon: 'building2' },
  { key: 'alertas', label: 'Alertas', icon: 'bell' },
  { key: 'benchmark', label: 'Benchmark', icon: 'barChart3' },
  { key: 'auditoria', label: 'Registro de auditoría', icon: 'shield' },
];

export default function ConfigSystemView({ onBack, onNavigateSubView }) {
  return (
    <div className="system-section" data-tour="configuracion">
      <BackButton onBack={onBack} />

      <div className="config-quick-nav" data-tour="configuracion-nav">
        {CONFIG_LINKS.map((link) => (
          <Button
            key={link.key}
            type="button"
            variant="secondary"
            className="btn-gestion-empresa"
            onClick={() => onNavigateSubView(link.key)}
            leftIcon={<Icon name={link.icon} size={20} strokeWidth={2} />}
          >
            {link.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
