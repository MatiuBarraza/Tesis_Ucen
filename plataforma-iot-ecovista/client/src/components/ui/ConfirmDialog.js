import React, { useState } from 'react';
import Modal from './Modal';
import Button from './Button';
import { Icon } from './Icon';
import { useConfirm } from '../../context/ConfirmContext';
import './ConfirmDialog.css';

export default function ConfirmDialog() {
  const { confirmDialog, closeConfirm, handleConfirm } = useConfirm();
  const [loading, setLoading] = useState(false);

  if (!confirmDialog.open) return null;

  const onConfirmClick = async () => {
    setLoading(true);
    try {
      await handleConfirm();
    } finally {
      setLoading(false);
    }
  };

  const variant = confirmDialog.variant || 'primary';
  const iconName = variant === 'danger' ? 'trash' : variant === 'warning' ? 'warn' : 'info';

  return (
    <Modal
      open
      onClose={closeConfirm}
      title={confirmDialog.title}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={closeConfirm} disabled={loading}>
            {confirmDialog.cancelText}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirmClick}
            loading={loading}
          >
            {confirmDialog.confirmText}
          </Button>
        </>
      }
    >
      <div className="confirm-modal-body">
        <span className={`confirm-icon confirm-icon--${variant}`} aria-hidden>
          <Icon name={iconName} size={22} strokeWidth={1.75} />
        </span>
        <p className="confirm-message">{confirmDialog.message}</p>
      </div>
    </Modal>
  );
}
