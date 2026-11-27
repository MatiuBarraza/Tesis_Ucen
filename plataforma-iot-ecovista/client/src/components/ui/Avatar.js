import React from 'react';
import { User } from 'lucide-react';

const SIZES = { xs: 'ev-avatar--xs', sm: 'ev-avatar--sm', md: 'ev-avatar--md', lg: 'ev-avatar--lg', xl: 'ev-avatar--xl', '2xl': 'ev-avatar--2xl' };

function initialsFrom(name) {
  if (!name) return null;
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('');
}

/**
 * Avatar — circular con fallback a iniciales y dot de status opcional.
 * @param {string} [src]
 * @param {string} [alt]
 * @param {string} [name] — usado para iniciales si no hay src
 * @param {'xs'|'sm'|'md'|'lg'|'xl'|'2xl'} [size]
 * @param {'online'|'away'|'offline'|'dnd'} [status]
 */
export default function Avatar({
  src,
  alt,
  name,
  size = 'md',
  status,
  className = '',
  ...rest
}) {
  const cls = ['ev-avatar', SIZES[size] || SIZES.md, className].filter(Boolean).join(' ');
  const inits = initialsFrom(name);
  const ariaLabel = alt || name || 'Avatar';

  return (
    <span className={cls} aria-label={ariaLabel} role="img" {...rest}>
      {src ? (
        <img src={src} alt="" />
      ) : inits ? (
        <span aria-hidden="true">{inits}</span>
      ) : (
        <User size={Math.round(parseInt(SIZES[size] === 'ev-avatar--xs' ? 12 : SIZES[size] === 'ev-avatar--sm' ? 14 : 18))} aria-hidden="true" />
      )}
      {status && (
        <span className={`ev-avatar-status ev-avatar-status--${status}`} aria-hidden="true" />
      )}
    </span>
  );
}
