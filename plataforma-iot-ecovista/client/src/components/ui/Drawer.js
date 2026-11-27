import React, { useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Drawer — panel lateral (right/left).
 *
 * @param {boolean} open
 * @param {() => void} onClose
 * @param {string} [title]
 * @param {'right'|'left'} [side='right']
 * @param {'md'|'lg'|'xl'} [size='md']
 * @param {React.ReactNode} [footer]
 */
export default function Drawer({
  open,
  onClose,
  title,
  side = 'right',
  size = 'md',
  footer,
  closeOnBackdrop = true,
  closeOnEsc = true,
  ariaLabel,
  children,
}) {
  const ref = useRef(null);
  const previouslyFocused = useRef(null);

  const handleClose = useCallback(() => onClose?.(), [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    previouslyFocused.current = document.activeElement;
    const onKey = (e) => {
      if (closeOnEsc && e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector('button, [href], input, select, textarea')?.focus?.();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previouslyFocused.current?.focus?.();
    };
  }, [open, closeOnEsc, handleClose]);

  if (!open) return null;

  const sideCls = side === 'left' ? 'ev-drawer--left' : 'ev-drawer--right';
  const sizeCls = size === 'lg' ? 'ev-drawer--lg' : size === 'xl' ? 'ev-drawer--xl' : '';

  return createPortal(
    <>
      <div
        className="ev-drawer-backdrop"
        onClick={closeOnBackdrop ? handleClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={ref}
        className={`ev-drawer ${sideCls} ${sizeCls}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'ev-drawer-title' : undefined}
        aria-label={!title ? ariaLabel : undefined}
      >
        {title && (
          <div className="ev-drawer-header">
            <h2 id="ev-drawer-title" className="ev-modal-title">{title}</h2>
            <button
              type="button"
              className="ev-modal-close"
              onClick={handleClose}
              aria-label="Cerrar"
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="ev-drawer-body">{children}</div>
        {footer && <div className="ev-drawer-footer">{footer}</div>}
      </div>
    </>,
    document.body,
  );
}
