import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight } from 'lucide-react';
import Skeleton, { SkeletonRow } from './Skeleton';
import EmptyState from './EmptyState';

/**
 * Tabla con sticky header, sorting opcional, density y paginación.
 *
 * @param {Array} data — filas (objetos)
 * @param {Array<{key, label, render?, sortable?, align?, mono?, width?}>} columns
 * @param {boolean} [loading]
 * @param {string} [getRowKey] — función para extraer key de fila (default: index)
 * @param {React.ReactNode} [toolbar] — barra de búsqueda/filtros encima de la tabla
 * @param {React.ReactNode} [empty] — contenido si no hay filas
 * @param {'compact'|'comfortable'|'spacious'} [density='comfortable']
 * @param {number} [pageSize] — si está definido, activa paginación local
 * @param {(row, idx) => void} [onRowClick]
 */
export default function Table({
  data = [],
  columns = [],
  loading = false,
  getRowKey = (_, idx) => idx,
  toolbar,
  empty,
  density = 'comfortable',
  pageSize,
  onRowClick,
  className = '',
  caption,
}) {
  const [sort, setSort] = useState({ key: null, dir: null });
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!sort.key || !sort.dir) return data;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortable) return data;
    const cmp = (a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return av - bv;
      return String(av).localeCompare(String(bv), 'es-CL', { numeric: true });
    };
    const arr = [...data].sort(cmp);
    return sort.dir === 'desc' ? arr.reverse() : arr;
  }, [data, sort, columns]);

  const totalPages = pageSize ? Math.max(1, Math.ceil(sorted.length / pageSize)) : 1;
  const pageData = useMemo(() => {
    if (!pageSize) return sorted;
    const start = page * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, page, pageSize]);

  const handleSort = (col) => {
    if (!col.sortable) return;
    setSort((prev) => {
      if (prev.key !== col.key) return { key: col.key, dir: 'asc' };
      if (prev.dir === 'asc') return { key: col.key, dir: 'desc' };
      return { key: null, dir: null };
    });
  };

  const densityCls = density === 'compact' ? 'ev-table--compact' : density === 'spacious' ? 'ev-table--spacious' : '';

  return (
    <div className={`ev-table-wrap ${className}`}>
      {toolbar && <div className="ev-table-toolbar">{toolbar}</div>}
      <div className="ev-table-scroll">
        <table className={`ev-table ${densityCls}`}>
          {caption && <caption style={{ position: 'absolute', left: -9999 }}>{caption}</caption>}
          <thead>
            <tr>
              {columns.map((col) => {
                const isSorted = sort.key === col.key;
                const ariaSort = !col.sortable
                  ? undefined
                  : isSorted
                    ? sort.dir === 'asc' ? 'ascending' : 'descending'
                    : 'none';
                return (
                  <th
                    key={col.key}
                    aria-sort={ariaSort}
                    onClick={col.sortable ? () => handleSort(col) : undefined}
                    style={{ textAlign: col.align || 'left', width: col.width }}
                  >
                    {col.label}
                    {col.sortable && (
                      <span className="ev-table-sort-icon" aria-hidden="true">
                        {isSorted ? (
                          sort.dir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
                        ) : (
                          <ChevronDown size={12} />
                        )}
                      </span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading
              ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} cols={columns.length} />)
              : pageData.length === 0
                ? (
                  <tr>
                    <td colSpan={columns.length} className="ev-table-empty-row">
                      {empty || <EmptyState title="Sin resultados" description="Ajusta los filtros o intenta una búsqueda diferente." variant="compact" />}
                    </td>
                  </tr>
                )
                : pageData.map((row, idx) => (
                  <tr
                    key={getRowKey(row, idx)}
                    onClick={onRowClick ? () => onRowClick(row, idx) : undefined}
                    style={onRowClick ? { cursor: 'pointer' } : undefined}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={col.mono ? 'ev-table-mono' : ''}
                        style={{ textAlign: col.align || 'left' }}
                      >
                        {col.render ? col.render(row[col.key], row, idx) : row[col.key]}
                      </td>
                    ))}
                  </tr>
                ))
            }
          </tbody>
        </table>
      </div>
      {pageSize && sorted.length > pageSize && (
        <div className="ev-table-footer">
          <span>
            {sorted.length === 0 ? '0' : `${page * pageSize + 1}–${Math.min((page + 1) * pageSize, sorted.length)}`} de {sorted.length}
          </span>
          <div className="ev-table-pagination">
            <button type="button" className="ev-btn ev-btn--ghost ev-btn--sm ev-btn--icon" onClick={() => setPage(0)} disabled={page === 0} aria-label="Primera página">
              <ChevronsLeft size={14} />
            </button>
            <button type="button" className="ev-btn ev-btn--ghost ev-btn--sm ev-btn--icon" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} aria-label="Página anterior">
              <ChevronLeft size={14} />
            </button>
            <span style={{ padding: '0 0.5rem', fontVariantNumeric: 'tabular-nums' }}>
              {page + 1} / {totalPages}
            </span>
            <button type="button" className="ev-btn ev-btn--ghost ev-btn--sm ev-btn--icon" onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} aria-label="Página siguiente">
              <ChevronRight size={14} />
            </button>
            <button type="button" className="ev-btn ev-btn--ghost ev-btn--sm ev-btn--icon" onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1} aria-label="Última página">
              <ChevronsRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
