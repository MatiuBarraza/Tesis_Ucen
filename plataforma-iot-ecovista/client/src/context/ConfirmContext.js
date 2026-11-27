import React, { createContext, useContext, useState, useRef, useCallback } from 'react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [confirmDialog, setConfirmDialog] = useState({
    open: false,
    title: '',
    message: '',
    confirmText: 'Confirmar',
    cancelText: 'Cancelar',
    variant: 'danger',
  });
  const confirmActionRef = useRef(null);

  const openConfirm = useCallback(
    ({
      title,
      message,
      confirmText = 'Confirmar',
      cancelText = 'Cancelar',
      variant = 'danger',
      onConfirm,
    }) => {
      confirmActionRef.current = onConfirm || null;
      setConfirmDialog({
        open: true,
        title,
        message,
        confirmText,
        cancelText,
        variant,
      });
    },
    []
  );

  const closeConfirm = useCallback(() => {
    confirmActionRef.current = null;
    setConfirmDialog((prev) => ({ ...prev, open: false }));
  }, []);

  const handleConfirm = useCallback(async () => {
    const fn = confirmActionRef.current;
    if (typeof fn === 'function') {
      await fn();
    }
    confirmActionRef.current = null;
    setConfirmDialog((prev) => ({ ...prev, open: false }));
  }, []);

  return (
    <ConfirmContext.Provider
      value={{ confirmDialog, openConfirm, closeConfirm, handleConfirm }}
    >
      {children}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within ConfirmProvider');
  }
  return ctx;
}
