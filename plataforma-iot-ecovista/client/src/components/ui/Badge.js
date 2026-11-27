import React from 'react';

const VARIANTS = ['neutral', 'brand', 'success', 'warning', 'danger', 'info'];

/**
 * EcoVista Badge
 * @param {'neutral'|'brand'|'success'|'warning'|'danger'|'info'} variant
 * @param {boolean} [dot]
 * @param {boolean} [mono] — usa fuente mono (para datos)
 */
export default function Badge({
  children,
  variant = 'neutral',
  dot = false,
  mono = false,
  className = '',
  ...rest
}) {
  const v = VARIANTS.includes(variant) ? variant : 'neutral';
  const cls = [
    'ev-badge',
    `ev-badge--${v}`,
    mono ? 'ev-badge--mono' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <span className={cls} {...rest}>
      {dot && <span className="ev-badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}
