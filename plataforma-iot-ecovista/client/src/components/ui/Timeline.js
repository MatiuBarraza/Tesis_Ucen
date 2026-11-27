import React from 'react';
import { Icon } from './Icon';
import { ALERT_PRIORITY_ICONS } from '../../config/iconRegistry';

const VARIANTS = ['neutral', 'brand', 'success', 'warning', 'danger', 'info'];

/**
 * Timeline — feed vertical de actividad (auditoría, alertas, eventos).
 *
 * @param {Array<{id?: string, title: string, description?: string, time?: string|Date, variant?: string, icon?: string, meta?: React.ReactNode}>} items
 * @param {function} [onItemClick]
 * @param {boolean} [compact]
 */
export default function Timeline({
  items = [],
  onItemClick,
  compact = false,
  className = '',
  emptyMessage = 'Sin actividad reciente',
  ...rest
}) {
  if (!items.length) {
    return (
      <div className={`ev-timeline ev-timeline--empty ${className}`.trim()} role="status" {...rest}>
        <p className="ev-timeline-empty-msg">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={`ev-timeline ${compact ? 'ev-timeline--compact' : ''} ${className}`.trim()} role="list" {...rest}>
      {items.map((item, i) => {
        const v = VARIANTS.includes(item.variant) ? item.variant : 'neutral';
        const iconName = item.icon || ALERT_PRIORITY_ICONS[item.severity] || 'circle';
        const timeStr = item.time
          ? typeof item.time === 'string'
            ? item.time
            : item.time.toLocaleString?.('es-CL') ?? String(item.time)
          : null;
        const interactive = Boolean(onItemClick);
        const content = (
          <>
            <span className={`ev-timeline-marker ev-timeline-marker--${v}`} aria-hidden="true">
              <Icon name={iconName} size={14} strokeWidth={2} />
            </span>
            <div className="ev-timeline-body">
              <div className="ev-timeline-head">
                <span className="ev-timeline-title">{item.title}</span>
                {timeStr && (
                  <time className="ev-timeline-time" dateTime={typeof item.time === 'string' ? item.time : undefined}>
                    {timeStr}
                  </time>
                )}
              </div>
              {item.description && <p className="ev-timeline-desc">{item.description}</p>}
              {item.meta && <div className="ev-timeline-meta">{item.meta}</div>}
            </div>
          </>
        );

        if (interactive) {
          return (
            <button
              key={item.id ?? i}
              type="button"
              role="listitem"
              className={`ev-timeline-item ev-timeline-item--${v} ev-timeline-item--interactive`}
              onClick={() => onItemClick(item)}
            >
              {content}
            </button>
          );
        }

        return (
          <div
            key={item.id ?? i}
            role="listitem"
            className={`ev-timeline-item ev-timeline-item--${v}`}
          >
            {content}
          </div>
        );
      })}
    </div>
  );
}
