import React, { useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { captureElementAsPng, downloadDataUrl } from '../../utils/captureScreenshot';

export default function PanelExecutiveExport({ children, onToast, filenamePrefix = 'ecovista-panel' }) {
  const ref = useRef(null);
  const { darkMode } = useTheme();

  const exportPng = async () => {
    if (!ref.current) return;
    try {
      const dataUrl = await captureElementAsPng(ref.current, {
        backgroundColor: darkMode ? '#1a1d24' : '#ffffff',
        scale: 2,
      });
      downloadDataUrl(dataUrl, `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.png`);
      onToast?.('success', 'Resumen ejecutivo descargado');
    } catch {
      onToast?.('error', 'No se pudo generar la imagen');
    }
  };

  return (
    <div className="panel-executive-wrap">
      <div className="panel-executive-toolbar">
        <button type="button" className="btn-export-executive" data-tour="export-png" onClick={exportPng}>
          Resumen ejecutivo (PNG)
        </button>
      </div>
      <div ref={ref} className="panel-executive-content">
        {children}
      </div>
    </div>
  );
}
