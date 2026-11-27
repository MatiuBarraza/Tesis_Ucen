import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const SEVERITY_VARS = {
  critical: 'var(--signal-critical)',
  warning: 'var(--signal-warn)',
  info: 'var(--signal-info)',
};

export default function AlertTimeline({ events = [], onSelect }) {
  const reduceMotion = useReducedMotion();

  if (!events.length) {
    return (
      <div className="alert-timeline empty" role="status">
        Sin eventos recientes
      </div>
    );
  }

  return (
    <div className="alert-timeline" role="list" aria-label="Línea de tiempo de alertas">
      {events.map((ev, i) => {
        const severityColor = SEVERITY_VARS[ev.severity] || 'var(--brand-500, #7BC043)';
        const motionProps = reduceMotion
          ? {}
          : {
              initial: { opacity: 0, x: -8 },
              animate: { opacity: 1, x: 0 },
              transition: { delay: i * 0.04 },
            };

        return (
          <motion.button
            key={ev.id || i}
            type="button"
            className="alert-timeline-item"
            role="listitem"
            {...motionProps}
            onClick={() => onSelect?.(ev)}
            style={{ '--severity-color': severityColor }}
          >
            <span className="alert-timeline-dot" aria-hidden />
            <div className="alert-timeline-body">
              <strong>{ev.title}</strong>
              <p>{ev.message}</p>
              <time dateTime={ev.created_at}>
                {new Date(ev.created_at).toLocaleString('es-CL')}
              </time>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
