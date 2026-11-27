import React, { useEffect, useRef, useState, useId } from 'react';

const DEFAULT_DELAY = 400;

/**
 * Tooltip ligero, sin Radix. Hover/focus dispara con delay.
 *
 * @param {string|React.ReactNode} content
 * @param {'top'|'right'|'bottom'|'left'} [placement='top']
 * @param {number} [delay=400] — ms
 * @param {boolean} [disabled]
 */
export default function Tooltip({
  content,
  placement = 'top',
  delay = DEFAULT_DELAY,
  disabled = false,
  children,
}) {
  const [visible, setVisible] = useState(false);
  const timerRef = useRef(null);
  const id = useId();

  const show = () => {
    if (disabled || !content) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setVisible(true), delay);
  };

  const hide = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setVisible(false);
  };

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  if (disabled || !content) return children;

  const child = React.Children.only(children);
  const trigger = React.cloneElement(child, {
    onMouseEnter: (e) => { child.props.onMouseEnter?.(e); show(); },
    onMouseLeave: (e) => { child.props.onMouseLeave?.(e); hide(); },
    onFocus:      (e) => { child.props.onFocus?.(e); show(); },
    onBlur:       (e) => { child.props.onBlur?.(e); hide(); },
    'aria-describedby': visible ? id : child.props['aria-describedby'],
  });

  return (
    <span className="ev-tooltip-wrap">
      {trigger}
      <span
        id={id}
        role="tooltip"
        data-visible={visible}
        className={`ev-tooltip ev-tooltip--${placement}`}
      >
        {content}
      </span>
    </span>
  );
}
