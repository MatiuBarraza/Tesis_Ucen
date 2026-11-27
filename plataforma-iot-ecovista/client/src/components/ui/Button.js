import React, { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANT_CLS = {
  primary: 'ev-btn--primary',
  secondary: 'ev-btn--secondary',
  outline: 'ev-btn--outline',
  ghost: 'ev-btn--ghost',
  danger: 'ev-btn--danger',
  link: 'ev-btn--link',
};

const SIZE_CLS = {
  sm: 'ev-btn--sm',
  md: '',
  lg: 'ev-btn--lg',
};

/**
 * EcoVista Button
 * @param {'primary'|'secondary'|'outline'|'ghost'|'danger'|'link'} variant
 * @param {'sm'|'md'|'lg'} size
 * @param {boolean} loading
 * @param {boolean} fullWidth
 * @param {boolean} iconOnly — quita padding lateral, queda cuadrado
 * @param {React.ReactNode} leftIcon
 * @param {React.ReactNode} rightIcon
 */
const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    fullWidth = false,
    iconOnly = false,
    leftIcon,
    rightIcon,
    className = '',
    type = 'button',
    ...rest
  },
  ref,
) {
  const cls = [
    'ev-btn',
    VARIANT_CLS[variant] || VARIANT_CLS.primary,
    SIZE_CLS[size] || '',
    fullWidth ? 'ev-btn--full' : '',
    iconOnly ? 'ev-btn--icon' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cls}
      {...rest}
    >
      {loading ? (
        <span className="ev-btn-spinner" aria-hidden="true">
          <Loader2 size={16} strokeWidth={2} />
        </span>
      ) : (
        leftIcon && <span aria-hidden="true">{leftIcon}</span>
      )}
      {!iconOnly && children}
      {!loading && rightIcon && <span aria-hidden="true">{rightIcon}</span>}
    </button>
  );
});

export default Button;
