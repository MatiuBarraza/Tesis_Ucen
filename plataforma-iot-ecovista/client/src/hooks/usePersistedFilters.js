import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Persiste filtros en URL search params con fallback opcional en sessionStorage.
 */
export function usePersistedFilters(storageKey, defaults = {}) {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => {
    const result = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const urlVal = searchParams.get(key);
      if (urlVal !== null) {
        result[key] = urlVal;
      } else {
        try {
          const saved = sessionStorage.getItem(`${storageKey}:${key}`);
          if (saved !== null) result[key] = saved;
        } catch {
          /* ignore */
        }
      }
    }
    return result;
  }, [searchParams, storageKey, defaults]);

  const setFilter = useCallback(
    (key, value) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === '' || value === null || value === undefined) {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
          return next;
        },
        { replace: true }
      );
      try {
        if (value === '' || value === null || value === undefined) {
          sessionStorage.removeItem(`${storageKey}:${key}`);
        } else {
          sessionStorage.setItem(`${storageKey}:${key}`, String(value));
        }
      } catch {
        /* ignore */
      }
    },
    [setSearchParams, storageKey]
  );

  const setFilters = useCallback(
    (updates) => {
      Object.entries(updates).forEach(([key, value]) => setFilter(key, value));
    },
    [setFilter]
  );

  return { filters, setFilter, setFilters };
}
