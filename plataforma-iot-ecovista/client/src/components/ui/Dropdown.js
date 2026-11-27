import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useId,
  useCallback,
} from 'react';

const DropdownCtx = createContext(null);

/**
 * Dropdown — menú contextual sin Radix.
 * Uso:
 *   <Dropdown>
 *     <Dropdown.Trigger asChild>...</Dropdown.Trigger>
 *     <Dropdown.Menu placement="right">
 *       <Dropdown.Item onSelect={...}>Editar</Dropdown.Item>
 *       <Dropdown.Divider />
 *       <Dropdown.Item danger onSelect={...}>Eliminar</Dropdown.Item>
 *     </Dropdown.Menu>
 *   </Dropdown>
 */
export default function Dropdown({ children }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const id = useId();

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((v) => !v), []);

  useEffect(() => {
    if (!open) return undefined;
    const onClickOutside = (e) => {
      if (!rootRef.current?.contains(e.target)) close();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  const value = { open, close, toggle, id };

  return (
    <DropdownCtx.Provider value={value}>
      <div className="ev-dropdown" ref={rootRef}>
        {children}
      </div>
    </DropdownCtx.Provider>
  );
}

function Trigger({ children, asChild = false, ...rest }) {
  const ctx = useContext(DropdownCtx);
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      onClick: (e) => {
        children.props.onClick?.(e);
        ctx.toggle();
      },
      'aria-haspopup': 'menu',
      'aria-expanded': ctx.open,
      'aria-controls': ctx.id,
    });
  }
  return (
    <button
      type="button"
      onClick={ctx.toggle}
      aria-haspopup="menu"
      aria-expanded={ctx.open}
      aria-controls={ctx.id}
      {...rest}
    >
      {children}
    </button>
  );
}

function Menu({ children, placement = 'right', className = '' }) {
  const ctx = useContext(DropdownCtx);
  return (
    <div
      id={ctx.id}
      role="menu"
      data-open={ctx.open}
      className={`ev-dropdown-menu ${placement === 'left' ? 'ev-dropdown-menu--left' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

function Item({ children, onSelect, danger = false, disabled = false, icon, ...rest }) {
  const ctx = useContext(DropdownCtx);
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={(e) => {
        if (disabled) return;
        onSelect?.(e);
        ctx.close();
      }}
      className={`ev-dropdown-item ${danger ? 'ev-dropdown-item--danger' : ''}`}
      {...rest}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      {children}
    </button>
  );
}

function Label({ children }) {
  return <div className="ev-dropdown-label">{children}</div>;
}

function Divider() {
  return <hr className="ev-dropdown-divider" role="separator" />;
}

Dropdown.Trigger = Trigger;
Dropdown.Menu = Menu;
Dropdown.Item = Item;
Dropdown.Label = Label;
Dropdown.Divider = Divider;
