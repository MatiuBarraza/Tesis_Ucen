import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Avatar from '../ui/Avatar';
import { Icon } from '../ui/Icon';
import './UserMenu.css';

export default function UserMenu({ user, onLogout, displayName, avatarUrl }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [open]);

  const name = displayName || user?.display_name || user?.username || 'Usuario';

  return (
    <div className="user-menu" ref={ref}>
      <button
        type="button"
        className="user-menu-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Menú de usuario"
      >
        <Avatar src={avatarUrl} name={name} size="sm" />
        <span className="user-menu-name">{name}</span>
        <Icon name="chevronDown" size={14} strokeWidth={2} />
      </button>

      {open && (
        <div className="user-menu-dropdown" role="menu">
          <div className="user-menu-header">
            <strong>{name}</strong>
            <span>{user?.email}</span>
          </div>
          <button type="button" role="menuitem" onClick={() => { navigate('/perfil'); setOpen(false); }}>
            <Icon name="userCircle" size={16} strokeWidth={1.75} />
            Mi perfil
          </button>
          <button type="button" role="menuitem" onClick={() => { navigate('/recomendaciones'); setOpen(false); }}>
            <Icon name="lightbulb" size={16} strokeWidth={1.75} />
            Recomendaciones
          </button>
          <button type="button" role="menuitem" onClick={() => { navigate('/configuracion'); setOpen(false); }}>
            <Icon name="settings" size={16} strokeWidth={1.75} />
            Configuración
          </button>
          <hr />
          <button type="button" role="menuitem" className="user-menu-logout" onClick={() => { onLogout?.(); setOpen(false); }}>
            <Icon name="logout" size={16} strokeWidth={1.75} />
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
