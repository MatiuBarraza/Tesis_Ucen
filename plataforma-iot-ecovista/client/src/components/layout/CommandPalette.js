import React, { useState, useEffect, useCallback } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
import { NAV_GROUPS } from '../../config/navigation';
import { Icon } from '../ui/Icon';
import './CommandPalette.css';

const QUICK_ACTIONS = [
  { label: 'Panel ejecutivo', to: '/panel', icon: 'layoutDashboard' },
  { label: 'Inventario IoT', to: '/inventario-iot', icon: 'cpu' },
  { label: 'Alertas de agua', to: '/alertas-agua', icon: 'droplets' },
  { label: 'Centro de alertas', to: '/notificaciones', icon: 'bellRing' },
  { label: 'Configuración', to: '/configuracion', icon: 'settings' },
];

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const toggle = useCallback(() => setOpen((v) => !v), []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        toggle();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [toggle]);

  const go = (to) => {
    navigate(to);
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className="command-palette-trigger"
        onClick={() => setOpen(true)}
        aria-label="Búsqueda global"
      >
        <Icon name="search" size={16} strokeWidth={1.75} />
        <span className="command-palette-trigger-text">Buscar…</span>
        <kbd className="command-palette-kbd">Ctrl K</kbd>
      </button>

      {open && (
        <div className="command-palette-overlay" onClick={() => setOpen(false)}>
          <div className="command-palette-dialog" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Búsqueda global">
            <Command label="Búsqueda global">
              <div className="command-palette-input-wrap">
                <Icon name="search" size={18} strokeWidth={1.75} />
                <Command.Input placeholder="Buscar módulos, acciones…" />
              </div>
              <Command.List>
                <Command.Empty>Sin resultados.</Command.Empty>
                <Command.Group heading="Accesos rápidos">
                  {QUICK_ACTIONS.map((item) => (
                    <Command.Item key={item.to} onSelect={() => go(item.to)}>
                      <Icon name={item.icon} size={16} strokeWidth={1.75} />
                      {item.label}
                    </Command.Item>
                  ))}
                </Command.Group>
                {NAV_GROUPS.map((group) => (
                  <Command.Group key={group.id} heading={group.label}>
                    {group.items.map((item) => (
                      <Command.Item key={item.to} onSelect={() => go(item.to)}>
                        <Icon name={item.icon || 'circle'} size={16} strokeWidth={1.75} />
                        {item.label}
                      </Command.Item>
                    ))}
                  </Command.Group>
                ))}
              </Command.List>
            </Command>
          </div>
        </div>
      )}
    </>
  );
}
