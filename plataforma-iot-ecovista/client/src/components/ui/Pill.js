import React from 'react';

/**
 * Pill — un toggle/filtro píldora, usable solo o en `<PillGroup>`.
 */
export default function Pill({
  children,
  active = false,
  onClick,
  className = '',
  as: Tag = 'button',
  ...rest
}) {
  const cls = ['ev-pill', active ? 'ev-pill--active' : '', className].filter(Boolean).join(' ');
  return (
    <Tag
      className={cls}
      onClick={onClick}
      aria-pressed={active}
      type={Tag === 'button' ? 'button' : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Contenedor segmentado de pills (radio group).
 * @param {Array<{id, label, icon?}>} options
 * @param {string} value
 * @param {(id: string) => void} onChange
 */
export function PillGroup({ options = [], value, onChange, ariaLabel, className = '' }) {
  return (
    <div className={`ev-pill-group ${className}`} role="radiogroup" aria-label={ariaLabel}>
      {options.map((opt) => (
        <Pill
          key={opt.id}
          active={opt.id === value}
          onClick={() => onChange?.(opt.id)}
          role="radio"
          aria-checked={opt.id === value}
        >
          {opt.icon}
          {opt.label}
        </Pill>
      ))}
    </div>
  );
}
