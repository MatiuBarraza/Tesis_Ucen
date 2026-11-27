import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../context/ToastContext';
import { useRealtime } from '../../context/RealtimeContext';
import { getEnvNumber } from '../../config/env';
import ViewSkeleton from '../../components/ui/ViewSkeleton';
import ErrorBoundary from '../../components/ui/ErrorBoundary';
import ErrorState from '../../components/ui/ErrorState';
import { Button } from '../../components/ui';
import { formatMeterChange } from '../../utils/meterDisplay';
import { getProfessionalDashboard, getSavings } from '../../services/dashboard.api';
import { queryKeys } from '../../services/queryKeys';
import { useAppNavigation } from '../../hooks/useAppNavigation';
import usePaginatedList from '../../hooks/usePaginatedList';
import AdminPanelView from './AdminPanelView';

function compareReadingNumericDesc(a, b, field) {
  const na = a[field] != null && a[field] !== '' ? parseFloat(a[field]) : NaN;
  const nb = b[field] != null && b[field] !== '' ? parseFloat(b[field]) : NaN;
  const va = Number.isFinite(na) ? na : Number.NEGATIVE_INFINITY;
  const vb = Number.isFinite(nb) ? nb : Number.NEGATIVE_INFINITY;
  return vb - va;
}

function compareReadingByDateDesc(a, b) {
  const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
  const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
  return tb - ta;
}

function filterReading(row, q) {
  if (!q) return true;
  return [row.date, row.time, String(row.electricity), String(row.water)].some(
    (v) => v && String(v).toLowerCase().includes(q)
  );
}

function sortReading(a, b, sortBy) {
  if (sortBy === 'electricity') return compareReadingNumericDesc(a, b, 'electricity');
  if (sortBy === 'water') return compareReadingNumericDesc(a, b, 'water');
  return compareReadingByDateDesc(a, b);
}

export default function PanelRoute({ displayName, onLogout }) {
  const { pushToast } = useToast();
  const { navigate } = useAppNavigation();
  const { subscribe } = useRealtime();
  const queryClient = useQueryClient();

  const [timeframe, setTimeframe] = useState('30');
  const [panelRefreshing, setPanelRefreshing] = useState(false);

  const days = parseInt(timeframe, 10) || 30;

  const dashboardQuery = useQuery({
    queryKey: queryKeys.dashboard.professional(timeframe),
    queryFn: async () => {
      const data = await getProfessionalDashboard({ timeframe });
      if (!data || typeof data !== 'object') {
        throw new Error('Respuesta inválida del panel');
      }
      return data;
    },
    refetchInterval: getEnvNumber('DASHBOARD_POLL_MS', 600000),
  });

  const savingsQuery = useQuery({
    queryKey: queryKeys.dashboard.savings(days),
    queryFn: () => getSavings({ days }),
    refetchInterval: getEnvNumber('DASHBOARD_POLL_MS', 600000),
  });

  useEffect(() => {
    if (dashboardQuery.error?.response?.status === 403) {
      onLogout?.();
    }
  }, [dashboardQuery.error, onLogout]);

  useEffect(() => {
    const unsubReading = subscribe('reading:new', () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    });
    return () => unsubReading();
  }, [subscribe, queryClient]);

  const dashboardData = dashboardQuery.data ?? null;
  const savingsData = savingsQuery.data ?? dashboardData?.savings ?? null;

  const readingsRaw = useMemo(
    () => (Array.isArray(dashboardData?.readings) ? dashboardData.readings : []),
    [dashboardData?.readings]
  );

  const {
    search: readingsSearch,
    setSearch: setReadingsSearch,
    sortBy: readingsSortBy,
    setSortBy: setReadingsSortBy,
    page: readingsPage,
    setPage: setReadingsPage,
    perPage: readingsPerPage,
    setPerPage: setReadingsPerPage,
    filteredItems: filteredReadings,
    paginatedItems: paginatedReadings,
    totalPages: readingsTotalPages,
    renderPagination,
  } = usePaginatedList({
    items: readingsRaw,
    filterFn: filterReading,
    sortFn: sortReading,
    initialSortBy: 'date',
    initialPerPage: 5,
  });

  const panelHasElectricitySensor = dashboardData?.currentConsumption?.hasElectricitySensor === true;
  const panelHasWaterSensor = dashboardData?.currentConsumption?.hasWaterSensor === true;
  const panelConsumption = dashboardData?.currentConsumption ?? null;
  const panelElecChange = formatMeterChange(panelConsumption?.electricityChange, panelHasElectricitySensor);
  const panelWaterChange = formatMeterChange(panelConsumption?.waterChange, panelHasWaterSensor);

  const trendDataFromReadings = useMemo(() => {
    if (readingsRaw.length === 0) return [];
    return readingsRaw.map((r) => {
      const e = r.electricity != null && r.electricity !== '' ? parseFloat(r.electricity) : null;
      const w = r.water != null && r.water !== '' ? parseFloat(r.water) : null;
      return {
        label: `${r.date || ''} ${r.time || ''}`.trim() || '—',
        electricity: e != null && Number.isFinite(e) ? e : null,
        water: w != null && Number.isFinite(w) ? w : null,
      };
    });
  }, [readingsRaw]);

  const handlePanelRefresh = useCallback(async () => {
    setPanelRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.professional(timeframe) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.savings(days) }),
      ]);
      await Promise.all([dashboardQuery.refetch(), savingsQuery.refetch()]);
    } finally {
      setPanelRefreshing(false);
    }
  }, [queryClient, timeframe, days, dashboardQuery, savingsQuery]);

  const handleExportCSV = useCallback(() => {
    if (readingsRaw.length === 0) return;

    const csvContent = [
      ['FECHA', 'HORA', 'LECTURA DE ELECTRICIDAD KWH', 'LECTURA DE AGUA (LITROS)'],
      ...readingsRaw.map((reading) => [
        reading.date,
        reading.time,
        reading.electricity ?? '',
        reading.water ?? '',
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    const dateSuffix = new Date().toISOString().slice(0, 10);
    link.setAttribute('download', `panel_${dateSuffix}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [readingsRaw]);

  const loading = dashboardQuery.isLoading;
  const error = dashboardQuery.error
    ? dashboardQuery.error.response?.data?.message
      || dashboardQuery.error.response?.data?.error
      || dashboardQuery.error.message
      || 'No se pudo cargar el panel'
    : null;

  if (loading && !dashboardData) {
    return <ViewSkeleton label="Cargando panel ejecutivo" />;
  }

  if (error && !dashboardData) {
    return (
      <ErrorState
        title="No se pudo cargar el panel"
        description={error}
        action={(
          <Button variant="primary" onClick={() => dashboardQuery.refetch()}>
            Reintentar
          </Button>
        )}
      />
    );
  }

  const panelInsights = Array.isArray(dashboardData?.insights) ? dashboardData.insights : [];
  const alertSummary = dashboardData?.alertSummary || null;

  return (
    <ErrorBoundary>
      <AdminPanelView
        displayName={displayName}
        consumption={panelConsumption}
        readings={readingsRaw}
        thresholds={alertSummary?.thresholds || []}
        panelHasElectricitySensor={panelHasElectricitySensor}
        panelHasWaterSensor={panelHasWaterSensor}
        panelElecChange={panelElecChange}
        panelWaterChange={panelWaterChange}
        savingsData={savingsData}
        savingsLoading={savingsQuery.isLoading || (loading && !savingsData)}
        insights={panelInsights}
        alertSummary={alertSummary}
        comparison={dashboardData?.comparison || null}
        benchmarkData={dashboardData?.benchmarkSummary || null}
        benchmarkLoading={false}
        sustainabilitySnapshot={dashboardData?.sustainabilitySnapshot || null}
        timeframe={timeframe}
        setTimeframe={setTimeframe}
        trendDataFromReadings={trendDataFromReadings}
        thresholdReference={
          alertSummary?.meters?.find((m) => m.sensorType === 'electricity')?.limitValue
        }
        readingsTableProps={{
          readings: readingsRaw,
          filteredReadings,
          paginatedReadings,
          panelHasElectricitySensor,
          panelHasWaterSensor,
          readingsSearch,
          setReadingsSearch,
          readingsSortBy,
          setReadingsSortBy,
          readingsPage,
          setReadingsPage,
          readingsPerPage,
          setReadingsPerPage,
          readingsTotalPages,
          onExportCsv: handleExportCSV,
          renderPagination,
        }}
        onOpenAlertConfig={() => navigate('/configuracion/alertas')}
        pushToast={pushToast}
        onRefresh={handlePanelRefresh}
        refreshing={panelRefreshing || dashboardQuery.isFetching}
        lastUpdated={dashboardQuery.dataUpdatedAt ? new Date(dashboardQuery.dataUpdatedAt) : null}
      />
    </ErrorBoundary>
  );
}
