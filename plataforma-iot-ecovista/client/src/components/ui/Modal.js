import React, { useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Modal — diálogo centrado con backdrop + focus trap básico.
 *
 * @param {boolean} open
 * @param {() => void} onClose
 * @param {string} [title]
 * @param {React.ReactNode} [footer]
 * @param {'sm'|'md'|'lg'|'xl'} [size='md']
 * @param {boolean} [closeOnBackdrop=true]
 * @param {boolean} [closeOnEsc=true]
 * @param {string} [ariaLabel] — si no hay title, requerido
 */
export default function Modal({
  open,
  onClose,
  title,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEsc = true,
  ariaLabel,
  children,
}) {
  const modalRef = useRef(null);
  const previouslyFocused = useRef(null);

  const handleClose = useCallback(() => {
    if (onClose) onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;
    previouslyFocused.current = document.activeElement;
    const onKey = (e) => {
      if (closeOnEsc && e.key === 'Escape') handleClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';

    const focusable = modalRef.current?.querySelector(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    focusable?.focus?.();

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previouslyFocused.current?.focus?.();
    };
  }, [open, closeOnEsc, handleClose]);

  if (!open) return null;

  const sizeCls = size === 'sm' ? 'ev-modal--sm' : size === 'lg' ? 'ev-modal--lg' : size === 'xl' ? 'ev-modal--xl' : '';

  return createPortal(
    <>
      <div
        className="ev-modal-backdrop"
        onClick={closeOnBackdrop ? handleClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={modalRef}
        className={`ev-modal ${sizeCls}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'ev-modal-title' : undefined}
        aria-label={!title ? ariaLabel : undefined}
      >
        {title && (
          <div className="ev-modal-header">
            <h2 id="ev-modal-title" className="ev-modal-title">{title}</h2>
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
        <div className="ev-modal-body">{children}</div>
        {footer && <div className="ev-modal-footer">{footer}</div>}
      </div>
    </>,
    document.body,
  );
}
