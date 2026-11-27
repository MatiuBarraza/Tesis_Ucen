import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import './Toast.css';

const TOAST_ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

export default function Toast() {
  const { toasts, dismissToast } = useToast();

  return (
    <div className="toast-container" aria-live="polite" aria-atomic="true">
      {toasts.map((t) => {
        const type = TOAST_ICONS[t.type] ? t.type : 'info';
        const IconCmp = TOAST_ICONS[type];
        return (
          <div key={t.id} className={`toast toast--${type}`} role="status">
            <div className="toast-icon" aria-hidden="true">
              <IconCmp size={18} strokeWidth={2} />
            </div>
            <div className="toast-message">{t.message}</div>
            <button
              type="button"
              className="toast-close"
              onClick={() => dismissToast(t.id)}
              aria-label="Cerrar notificación"
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
            <div className="toast-progress" />
          </div>
        );
      })}
    </div>
  );
}
