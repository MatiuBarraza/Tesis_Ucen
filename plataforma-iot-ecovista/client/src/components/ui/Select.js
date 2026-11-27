import React, { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * Select nativo con look del DS. Para searchable/multi/combobox crear un
 * componente custom encima (lo dejamos fuera del primer corte).
 *
 * @param {Array<{value, label, disabled?}>} options
 * @param {string} [placeholder]
 */
const Select = forwardRef(function Select(
  {
    label,
    helperText,
    hint,
    error,
    options = [],
    placeholder,
    required = false,
    id,
    name,
    className = '',
    children,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const fieldId = id || (name ? `field-${name}` : `field-${generatedId}`);
  const helpId = `${fieldId}-help`;
  const errId = `${fieldId}-err`;
  const helper = helperText || hint;

  const cls = ['ev-select', error ? 'ev-select--error' : '', className].filter(Boolean).join(' ');

  return (
    <div className="ev-field">
      {label && (
        <label
          htmlFor={fieldId}
          className={`ev-field-label ${required ? 'ev-field-required' : ''}`}
        >
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={fieldId}
        name={name}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={
          [error ? errId : null, helper ? helpId : null].filter(Boolean).join(' ') || undefined
        }
        className={cls}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        )}
        {children
          ? children
          : options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
      </select>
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

export default Select;
