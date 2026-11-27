import React, { useState } from 'react';
import { Calendar } from 'lucide-react';
import Button from './Button';
import Modal from './Modal';
import Input from './Input';

const DEFAULT_PRESETS = [
  { id: '24h', label: '24 h', hours: 24 },
  { id: '7d', label: '7 días', hours: 24 * 7 },
  { id: '30d', label: '30 días', hours: 24 * 30 },
  { id: '90d', label: '90 días', hours: 24 * 90 },
];

/**
 * DateRangePicker — segmented control con presets + custom.
 *
 * @param {string} value — id del preset activo o 'custom'
 * @param {(value: string, range?: {from: Date, to: Date}) => void} onChange
 * @param {Array} [presets]
 */
export default function DateRangePicker({
  value = '30d',
  onChange,
  presets = DEFAULT_PRESETS,
  customLabel = 'Personalizado',
  className = '',
}) {
  const [customOpen, setCustomOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const handlePreset = (id) => {
    const preset = presets.find((p) => p.id === id);
    if (!preset) return;
    const to = new Date();
    const from = new Date(to.getTime() - preset.hours * 3600 * 1000);
    onChange?.(id, { from, to });
  };

  const handleCustomApply = () => {
    if (!customFrom || !customTo) return;
    onChange?.('custom', { from: new Date(customFrom), to: new Date(customTo) });
    setCustomOpen(false);
  };

  return (
    <div className={`ev-date-range ${className}`}>
      <div className="ev-date-range-segments" role="group" aria-label="Rango de fechas">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            className="ev-date-range-segment"
            aria-pressed={value === p.id}
            onClick={() => handlePreset(p.id)}
          >
            {p.label}
          </button>
        ))}
        <button
          type="button"
          className="ev-date-range-segment"
          aria-pressed={value === 'custom'}
          onClick={() => setCustomOpen(true)}
        >
          <Calendar size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: 4 }} />
          {customLabel}
        </button>
      </div>

      <Modal
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        title="Rango personalizado"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCustomOpen(false)}>Cancelar</Button>
            <Button variant="primary" onClick={handleCustomApply} disabled={!customFrom || !customTo}>
              Aplicar
            </Button>
          </>
        }
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Input
            label="Desde"
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
          />
          <Input
            label="Hasta"
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
