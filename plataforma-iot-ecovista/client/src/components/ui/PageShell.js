import React from 'react';

/**
 * Envoltorio de vista: eyebrow + cobre-rule + título + subtítulo + focal + support + meta.
 * @see .interface-design/system.md
 */
export default function PageShell({
  eyebrow,
  title,
  subtitle,
  focal,
  support,
  meta,
  children,
  className = '',
  headerActions,
}) {
  const showHeader = eyebrow || title || subtitle || headerActions;
  const body = children ?? (
    <>
      {focal ? <div className="eco-page-shell-focal">{focal}</div> : null}
      {support ? <div className="eco-page-shell-support">{support}</div> : null}
    </>
  );

  return (
    <article className={`eco-page-shell ${className}`.trim()}>
      {showHeader && (
        <header className="eco-page-shell-header">
          {eyebrow ? (
            <p className="eco-page-shell-eyebrow">{eyebrow}</p>
          ) : null}
          {(eyebrow || title) ? <hr className="eco-page-shell-cobre-rule" aria-hidden="true" /> : null}
          {headerActions ? (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                {title ? <h1 className="eco-page-shell-title">{title}</h1> : null}
                {subtitle ? <p className="eco-page-shell-subtitle">{subtitle}</p> : null}
              </div>
              {headerActions}
            </div>
          ) : (
            <>
              {title ? <h1 className="eco-page-shell-title">{title}</h1> : null}
              {subtitle ? <p className="eco-page-shell-subtitle">{subtitle}</p> : null}
            </>
          )}
        </header>
      )}
      {body}
      {meta ? <footer className="eco-page-shell-meta">{meta}</footer> : null}
    </article>
  );
}
