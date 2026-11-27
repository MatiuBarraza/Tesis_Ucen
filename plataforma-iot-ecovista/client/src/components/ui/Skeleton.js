import React from 'react';

/**
 * Skeleton — shimmer plano sobre superficie sunken.
 * Mantiene API anterior (className) y agrega variantes.
 *
 * @param {'text'|'title'|'circle'|'block'} [variant='block']
 * @param {string|number} [width]
 * @param {string|number} [height]
 */
export default function Skeleton({
  variant = 'block',
  width,
  height,
  className = '',
  style,
  ...rest
}) {
  const cls = [
    'ev-skel',
    variant === 'text' ? 'ev-skel--text' : '',
    variant === 'title' ? 'ev-skel--title' : '',
    variant === 'circle' ? 'ev-skel--circle' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const inline = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
    ...style,
  };

  return <div className={cls} aria-hidden="true" style={inline} {...rest} />;
}

export function SkeletonCard() {
  return (
    <div
      className="ev-card"
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      aria-hidden="true"
    >
      <Skeleton variant="title" />
      <Skeleton height={32} />
      <Skeleton variant="text" width="80%" />
      <Skeleton variant="text" width="60%" />
    </div>
  );
}

export function SkeletonKPI() {
  return (
    <div
      className="ev-kpi"
      aria-hidden="true"
      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      <Skeleton variant="text" width="40%" />
      <Skeleton height={32} width="55%" />
      <Skeleton variant="text" width="30%" />
    </div>
  );
}

export function SkeletonRow({ cols = 5 }) {
  return (
    <tr aria-hidden="true">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} style={{ padding: '0.75rem 0.875rem' }}>
          <Skeleton variant="text" />
        </td>
      ))}
    </tr>
  );
}
