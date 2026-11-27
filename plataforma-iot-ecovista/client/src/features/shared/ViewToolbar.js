import React from 'react';
import { Button } from '../../components/ui';
import { Icon } from '../../components/ui/Icon';

/** Barra de acciones estándar en vistas ejecutivas */
export default function ViewToolbar({
  lastUpdated,
  onRefresh,
  loading = false,
  refreshLabel = 'Actualizar',
  children,
}) {
  return (
    <div className="exec-view-toolbar">
      {lastUpdated && (
        <span className="exec-view-meta" role="status">
          Actualizado {lastUpdated.toLocaleTimeString('es-CL')}
        </span>
      )}
      {children}
      {onRefresh && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onRefresh}
          loading={loading}
          leftIcon={<Icon name="refresh" size={16} strokeWidth={1.75} />}
        >
          {loading ? 'Actualizando…' : refreshLabel}
        </Button>
      )}
    </div>
  );
}
