import React, { useState, useMemo, useEffect, useCallback } from 'react';
import ListPagination from '../features/shared/ListPagination';

/**
 * Renders pagination controls compatible with legacy table call sites.
 */
export function renderListPagination(
  page,
  setPage,
  totalPages,
  perPage,
  setPerPage,
  totalItems,
  perPageOptions = [5, 10, 25, 50]
) {
  return (
    <ListPagination
      page={page}
      setPage={setPage}
      totalPages={totalPages}
      perPage={perPage}
      setPerPage={setPerPage}
      totalItems={totalItems}
      perPageOptions={perPageOptions}
    />
  );
}

/**
 * Generic sort + filter + pagination for in-memory lists.
 */
export default function usePaginatedList({
  items = [],
  filterFn,
  sortFn,
  initialSortBy = 'date',
  initialPerPage = 5,
  perPageOptions = [5, 10, 25, 50],
}) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState(initialSortBy);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(initialPerPage);

  const filteredItems = useMemo(() => {
    let list = items;
    if (filterFn) {
      const q = search.toLowerCase();
      list = list.filter((item) => filterFn(item, q));
    }
    if (sortFn) {
      list = [...list].sort((a, b) => sortFn(a, b, sortBy));
    }
    return list;
  }, [items, search, sortBy, filterFn, sortFn]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / perPage));

  const paginatedItems = useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredItems.slice(start, start + perPage);
  }, [filteredItems, page, perPage]);

  useEffect(() => {
    if (page > totalPages) setPage(Math.max(1, totalPages));
  }, [totalPages, page]);

  const renderPagination = useCallback(
    (
      paginationPage = page,
      paginationSetPage = setPage,
      paginationTotalPages = totalPages,
      paginationPerPage = perPage,
      paginationSetPerPage = setPerPage,
      totalItems = filteredItems.length,
      options = perPageOptions
    ) =>
      renderListPagination(
        paginationPage,
        paginationSetPage,
        paginationTotalPages,
        paginationPerPage,
        paginationSetPerPage,
        totalItems,
        options
      ),
    [page, setPage, totalPages, perPage, setPerPage, filteredItems.length, perPageOptions]
  );

  return {
    search,
    setSearch,
    sortBy,
    setSortBy,
    page,
    setPage,
    perPage,
    setPerPage,
    filteredItems,
    paginatedItems,
    totalPages,
    totalItems: filteredItems.length,
    perPageOptions,
    renderPagination,
  };
}
