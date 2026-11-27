import React from 'react';

/** Paginación reutilizable para tablas legacy / ejecutivas */
export default function ListPagination({
  page,
  setPage,
  totalPages,
  perPage,
  setPerPage,
  totalItems,
  perPageOptions = [5, 10, 25, 50],
}) {
  if (!totalItems) return null;
  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, totalItems);

  return (
    <div className="table-pagination exec-table-pagination">
      <div className="table-pagination-info">
        Mostrando {start}–{end} de {totalItems}
      </div>
      <div className="table-pagination-controls">
        {perPageOptions.length > 0 && (
          <select
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setPage(1);
            }}
            className="table-per-page-select ev-select"
            aria-label="Filas por página"
          >
            {perPageOptions.map((n) => (
              <option key={n} value={n}>
                {n} por página
              </option>
            ))}
          </select>
        )}
        <div className="table-page-tabs">
          <button
            type="button"
            className="table-page-btn"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            title="Anterior"
          >
            ‹
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => (totalPages <= 7 ? true : p === 1 || p === totalPages || Math.abs(p - page) <= 1))
            .map((p, idx, arr) => (
              <React.Fragment key={p}>
                {idx > 0 && arr[idx - 1] !== p - 1 && (
                  <span className="table-page-ellipsis">…</span>
                )}
                <button
                  type="button"
                  className={`table-page-btn table-page-tab${page === p ? ' active' : ''}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              </React.Fragment>
            ))}
          <button
            type="button"
            className="table-page-btn"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            title="Siguiente"
          >
            ›
          </button>
        </div>
      </div>
    </div>
  );
}
