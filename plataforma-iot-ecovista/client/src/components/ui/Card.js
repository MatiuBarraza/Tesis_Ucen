import React, { forwardRef } from 'react';

const PADDING_CLS = {
  none: 'ev-card--none',
  compact: 'ev-card--compact',
  default: '',
  spacious: 'ev-card--spacious',
};

/**
 * EcoVista Card
 * @param {'none'|'compact'|'default'|'spacious'} padding
 * @param {'default'|'interactive'|'flat'} variant
 */
const Card = forwardRef(function Card(
  {
    children,
    padding = 'default',
    variant = 'default',
    className = '',
    as: Tag = 'div',
    ...rest
  },
  ref,
) {
  const cls = [
    'ev-card',
    variant === 'flat' ? 'ev-card--flat' : '',
    variant === 'interactive' ? 'ev-card--interactive' : '',
    PADDING_CLS[padding] ?? '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag ref={ref} className={cls} {...rest}>
      {children}
    </Tag>
  );
});

export function CardHeader({ children, actions, className = '' }) {
  return (
    <div className={`ev-card-header ${className}`}>
      <div style={{ minWidth: 0, flex: 1 }}>{children}</div>
      {actions && <div style={{ display: 'inline-flex', gap: 6 }}>{actions}</div>}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return <h3 className={`ev-card-title ${className}`}>{children}</h3>;
}

export function CardSubtitle({ children, className = '' }) {
  return <p className={`ev-card-subtitle ${className}`}>{children}</p>;
}

export function CardFooter({ children, className = '' }) {
  return <div className={`ev-card-footer ${className}`}>{children}</div>;
}

export default Card;
