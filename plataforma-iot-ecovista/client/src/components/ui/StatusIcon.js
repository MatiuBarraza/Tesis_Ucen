import React from 'react';
import { Icon } from './Icon';
import { STATUS_ICONS } from '../../config/iconRegistry';

const VARIANT_MAP = {
  success: 'success',
  ok: 'success',
  active: 'success',
  online: 'success',
  warning: 'warning',
  warn: 'warning',
  error: 'danger',
  critical: 'danger',
  danger: 'danger',
  info: 'info',
  offline: 'neutral',
  disconnected: 'neutral',
  syncing: 'info',
  loading: 'info',
  inactive: 'neutral',
  idle: 'neutral',
  stale: 'neutral',
  fresh: 'warning',
};

/**
 * StatusIcon — icono semántico por estado operativo.
 *
 * @param {string} status — clave en STATUS_ICONS (success, warning, offline, …)
 * @param {'sm'|'md'|'lg'} [size='md']
 * @param {boolean} [withBackground] — círculo de fondo suave
 * @param {string} [label] — aria-label (default: status)
 */
export default function StatusIcon({
  status = 'info',
  size = 'md',
  withBackground = true,
  label,
  className = '',
  ...rest
}) {
  const key = String(status).toLowerCase();
  const iconName = STATUS_ICONS[key] || 'info';
  const variant = VARIANT_MAP[key] || 'neutral';
  const px = size === 'sm' ? 14 : size === 'lg' ? 20 : 16;

  return (
    <span
      className={[
        'ev-status-icon',
        `ev-status-icon--${variant}`,
        withBackground ? 'ev-status-icon--bg' : '',
        `ev-status-icon--${size}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="img"
      aria-label={label || status}
      {...rest}
    >
      <Icon name={iconName} size={px} strokeWidth={2} />
    </span>
  );
}
