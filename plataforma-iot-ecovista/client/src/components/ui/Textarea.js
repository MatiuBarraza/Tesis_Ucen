import React, { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';

const Textarea = forwardRef(function Textarea(
  { label, helperText, hint, error, required = false, id, name, className = '', rows = 4, ...rest },
  ref,
) {
  const generatedId = useId();
  const fieldId = id || (name ? `field-${name}` : `field-${generatedId}`);
  const helpId = `${fieldId}-help`;
  const errId = `${fieldId}-err`;
  const helper = helperText || hint;

  const cls = ['ev-textarea', error ? 'ev-textarea--error' : '', className].filter(Boolean).join(' ');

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
      <textarea
        ref={ref}
        id={fieldId}
        name={name}
        required={required}
        rows={rows}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={
          [error ? errId : null, helper ? helpId : null].filter(Boolean).join(' ') || undefined
        }
        className={cls}
        {...rest}
      />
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

export default Textarea;
