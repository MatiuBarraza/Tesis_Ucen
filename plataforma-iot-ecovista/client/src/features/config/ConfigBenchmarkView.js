import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { BackButton } from '../../components/ui/eco';
import usePaginatedList from '../../hooks/usePaginatedList';
import ConfigBreadcrumb from './ConfigBreadcrumb';
import '../../features/gestion/legacy-admin.css';

function filterBenchmarkLocation(loc, q) {
  return !q || (loc.location && loc.location.toLowerCase().includes(q));
}

export default function ConfigBenchmarkView({ onBackToSystem, onGoHome, isAdmin }) {
  const { pushToast } = useToast();
  const [benchmarkData, setBenchmarkData] = useState(null);
  const [benchmarkLoading, setBenchmarkLoading] = useState(false);

  const benchmarkRaw = benchmarkData?.locations || [];

  const {
    search: benchmarkSearch,
    setSearch: setBenchmarkSearch,
    page: benchmarkPage,
    setPage: setBenchmarkPage,
    perPage: benchmarkPerPage,
    setPerPage: setBenchmarkPerPage,
    filteredItems: filteredBenchmark,
    paginatedItems: paginatedBenchmark,
    totalPages: benchmarkTotalPages,
    renderPagination,
  } = usePaginatedList({
    items: benchmarkRaw,
    filterFn: filterBenchmarkLocation,
    initialPerPage: 5,
  });

  const fetchBenchmark = useCallback(async () => {
    try {
      setBenchmarkLoading(true);
      const r = await apiClient.get('/api/benchmark', { params: { days: 30 } });
      setBenchmarkData(r.data);
    } catch (err) {
      setBenchmarkData(null);
      if (isAdmin) pushToast('error', err.response?.data?.message || 'No se pudo cargar el benchmark');
    } finally {
      setBenchmarkLoading(false);
    }
  }, [isAdmin, pushToast]);

  useEffect(() => {
    if (isAdmin) fetchBenchmark();
  }, [isAdmin, fetchBenchmark]);

  if (!isAdmin) {
    return (
      <div className="general-settings-section">
        <BackButton onBack={onBackToSystem} label="Volver a ajustes" />
        <p>No tienes permisos para acceder a esta sección.</p>
      </div>
    );
  }

  return (
    <div className="general-settings-section" data-tour="configuracion-benchmark">
      <BackButton onBack={onBackToSystem} label="Volver a ajustes" />
      <ConfigBreadcrumb current="Benchmark" onGoHome={onGoHome} onGoSystem={onBackToSystem} />
      <h1 className="general-settings-title">Comparativa por zona/ubicación</h1>

      {benchmarkLoading ? (
        <div className="loading">Cargando comparativa...</div>
      ) : benchmarkData?.locations?.length > 0 ? (
        <>
          <p className="form-hint">Consumo en los últimos {benchmarkData.periodDays} días por ubicación de sensor.</p>
          <div className="table-toolbar" style={{ marginBottom: '1rem' }} data-tour="configuracion-benchmark-form">
            <input
              type="text"
              placeholder="Buscar ubicación..."
              value={benchmarkSearch}
              onChange={(e) => { setBenchmarkSearch(e.target.value); setBenchmarkPage(1); }}
              className="table-search-input"
            />
          </div>
          <div className="benchmark-table-wrap">
            <table className="projections-table">
              <thead>
                <tr>
                  <th>Ubicación</th>
                  <th>Electricidad (kWh)</th>
                  <th>Agua (L)</th>
                  <th>vs Promedio</th>
                </tr>
              </thead>
              <tbody>
                {paginatedBenchmark.map((loc, i) => (
                  <tr key={i}>
                    <td>{loc.location}</td>
                    <td>{loc.electricity.toFixed(1)}</td>
                    <td>{loc.water.toFixed(0)}</td>
                    <td>
                      {benchmarkData.averages.electricity > 0 && (
                        loc.electricity < benchmarkData.averages.electricity ? (
                          <span className="benchmark-good">Mejor que promedio</span>
                        ) : (
                          <span className="benchmark-high">Sobre promedio</span>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="benchmark-avg">
            Promedio: {benchmarkData.averages.electricity} kWh · {benchmarkData.averages.water} L agua
          </p>
          {renderPagination(
            benchmarkPage,
            setBenchmarkPage,
            benchmarkTotalPages,
            benchmarkPerPage,
            setBenchmarkPerPage,
            filteredBenchmark.length,
          )}
        </>
      ) : (
        <p>No hay datos de consumo por ubicación. Asegúrate de que los sensores tengan la ubicación configurada.</p>
      )}
    </div>
  );
}
