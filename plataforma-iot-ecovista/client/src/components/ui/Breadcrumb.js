import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/**
 * Breadcrumb — ruta navegable (SPA con react-router).
 *
 * @param {Array<{label: string, to?: string, href?: string, onClick?: () => void}>} items
 * @param {React.ReactNode} [separator]
 */
export default function Breadcrumb({ items = [], separator, className = '' }) {
  const Sep = separator ?? <ChevronRight size={12} strokeWidth={2} />;
  return (
    <nav className={`ev-breadcrumb ${className}`} aria-label="Ruta de navegación">
      <ol className="ev-breadcrumb-list">
        {items.map((item, idx) => {
          const last = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="ev-breadcrumb-li">
              {!last && item.to ? (
                <Link to={item.to} className="ev-breadcrumb-item">
                  {item.label}
                </Link>
              ) : !last && item.href ? (
                <a href={item.href} className="ev-breadcrumb-item" onClick={item.onClick}>
                  {item.label}
                </a>
              ) : !last && item.onClick ? (
                <button type="button" className="ev-breadcrumb-item ev-breadcrumb-btn" onClick={item.onClick}>
                  {item.label}
                </button>
              ) : (
                <span className="ev-breadcrumb-item" aria-current={last ? 'page' : undefined}>
                  {item.label}
                </span>
              )}
              {!last && (
                <span className="ev-breadcrumb-sep" aria-hidden="true">
                  {Sep}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
