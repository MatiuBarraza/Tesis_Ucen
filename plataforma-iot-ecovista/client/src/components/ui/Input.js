import React, { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * EcoVista Input
 *
 * @param {string} [label]
 * @param {string} [helperText]
 * @param {string} [error]
 * @param {React.ReactNode} [prefix] — icono/elemento dentro del input a la izquierda
 * @param {React.ReactNode} [suffix] — icono/elemento dentro del input a la derecha
 * @param {boolean} [required]
 * @param {string} [hint] — alias para helperText
 */
const Input = forwardRef(function Input(
  {
    label,
    helperText,
    hint,
    error,
    prefix,
    suffix,
    required = false,
    id,
    className = '',
    name,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id || (name ? `field-${name}` : `field-${generatedId}`);
  const helpId = `${inputId}-help`;
  const errId = `${inputId}-err`;
  const helper = helperText || hint;

  const inputCls = [
    'ev-input',
    error ? 'ev-input--error' : '',
    prefix ? 'ev-input--with-prefix' : '',
    suffix ? 'ev-input--with-suffix' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="ev-field">
      {label && (
        <label
          htmlFor={inputId}
          className={`ev-field-label ${required ? 'ev-field-required' : ''}`}
        >
          {label}
        </label>
      )}
      <div className="ev-input-wrap">
        {prefix && <span className="ev-input-prefix">{prefix}</span>}
        <input
          ref={ref}
          id={inputId}
          name={name}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={
            [error ? errId : null, helper ? helpId : null].filter(Boolean).join(' ') || undefined
          }
          className={inputCls}
          {...rest}
        />
        {suffix && <span className="ev-input-suffix">{suffix}</span>}
      </div>
      {error ? (
        <p id={errId} className="ev-field-error" role="alert">
          <AlertCircle size={12} aria-hidden="true" />
          {error}
        </p>
      ) : helper ? (
        <p id={helpId} className="ev-field-helper">
          {helper}
        </p>
      ) : null}
    </div>
  );
});

export default Input;
