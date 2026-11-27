import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getReports, getBenchmark } from '../../services/reports.api';
import { BRANDING } from '../../config/branding';
import { useToast } from '../../context/ToastContext';
import { EcoViewShell } from '../../components/ui/eco';
import { Button, Input, Select } from '../../components/ui';
import { Icon } from '../../components/ui/Icon';
import GrafanaPanel from '../../components/analytics/GrafanaPanel';
import ReportComparisonKpis from '../../components/analytics/ReportComparisonKpis';
import ReportsChartLab from '../../components/analytics/ReportsChartLab';
import ElectricHeatmap from '../../components/analytics/ElectricHeatmap';
import LocationBenchmarkBlock from '../../components/analytics/LocationBenchmarkBlock';
import CompositionRing from '../../components/analytics/CompositionRing';
import FeatureKpiGrid from '../shared/FeatureKpiGrid';
import ListPagination from '../shared/ListPagination';
import { buildReportSeries, mergeReportSeriesForCompare, getDateRangePresets } from '../../utils/reportSeries';
import '../eco-feature-view.css';
import '../gestion/legacy-admin.css';

function compareReadingNumericDesc(a, b, field) {
  const av = parseFloat(a[field]);
  const bv = parseFloat(b[field]);
  if (Number.isFinite(av) && Number.isFinite(bv)) return bv - av;
  if (Number.isFinite(av)) return -1;
  if (Number.isFinite(bv)) return 1;
  return 0;
}

function compareReadingByDateDesc(a, b) {
  const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
  const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
  return tb - ta;
}

export default function ReportsView({ onBack, onLogout, isAdmin }) {
  const { pushToast } = useToast();

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [period, setPeriod] = useState('monthly');

  const [reportBStart, setReportBStart] = useState('');
  const [reportBEnd, setReportBEnd] = useState('');
  const [dataB, setDataB] = useState(null);
  const [loadingB, setLoadingB] = useState(false);

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);

  const [benchmarkData, setBenchmarkData] = useState(null);
  const [benchmarkLoading, setBenchmarkLoading] = useState(false);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const reportData = await getReports({ startDate, endDate, period });
      setData(reportData);
      setError(null);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        onLogout?.();
        setError('Sesión expirada. Por favor, inicia sesión nuevamente.');
      } else {
        setError(err.response?.data?.message || err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, period, onLogout]);

  const fetchBenchmark = useCallback(async () => {
    if (!isAdmin) return;
    setBenchmarkLoading(true);
    try {
      const benchmark = await getBenchmark({ days: 30 });
      setBenchmarkData(benchmark);
    } catch (err) {
      setBenchmarkData(null);
      pushToast('error', err.response?.data?.message || 'No se pudo cargar la comparativa por zona');
    } finally {
      setBenchmarkLoading(false);
    }
  }, [isAdmin, pushToast]);

  useEffect(() => {
    fetchReports();
    fetchBenchmark();
  }, [fetchReports, fetchBenchmark]);

  const applyFilters = () => {
    setDataB(null);
    fetchReports();
  };

  const fetchPeriodB = async () => {
    if (!reportBStart || !reportBEnd) {
      pushToast('error', 'Indica inicio y fin del período de comparación');
      return;
    }
    setLoadingB(true);
    try {
      const reportB = await getReports({
        startDate: reportBStart,
        endDate: reportBEnd,
        period,
      });
      setDataB(reportB);
      const aLen = (data?.electricityWeekly || []).length;
      const bLen = (reportB?.electricityWeekly || []).length;
      if (aLen > 0 && bLen > 0 && aLen !== bLen) {
        pushToast('success', 'Período B cargado. Ajusta fechas o agrupación para alinear las series.');
      } else {
        pushToast('success', 'Período de comparación cargado');
      }
    } catch (err) {
      setDataB(null);
      pushToast('error', err.response?.data?.message || 'Error al cargar período B');
    } finally {
      setLoadingB(false);
    }
  };

  const readingsRaw = data?.detailedReadings || [];
  const filteredReadings = useMemo(() => {
    const q = search.toLowerCase();
    const list = readingsRaw.filter(
      (r) =>
        !q ||
        [r.date, r.time, String(r.electricity), String(r.water)].some(
          (v) => v && String(v).toLowerCase().includes(q)
        )
    );
    return [...list].sort((a, b) => {
      if (sortBy === 'electricity') return compareReadingNumericDesc(a, b, 'electricity');
      if (sortBy === 'water') return compareReadingNumericDesc(a, b, 'water');
      return compareReadingByDateDesc(a, b);
    });
  }, [readingsRaw, search, sortBy]);

  const paginatedReadings = useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredReadings.slice(start, start + perPage);
  }, [filteredReadings, page, perPage]);

  const totalPages = Math.max(1, Math.ceil(filteredReadings.length / perPage));

  const reportChartSeriesA = useMemo(
    () =>
      buildReportSeries({
        startDateStr: startDate,
        endDateStr: endDate,
        period,
        electricityWeekly: data?.electricityWeekly,
        waterWeekly: data?.waterWeekly,
      }),
    [data, startDate, endDate, period]
  );

  const { reportChartData, reportChartHasB } = useMemo(() => {
    if (!dataB || !reportBStart || !reportBEnd) {
      return { reportChartData: reportChartSeriesA, reportChartHasB: false };
    }
    const b = buildReportSeries({
      startDateStr: reportBStart,
      endDateStr: reportBEnd,
      period,
      electricityWeekly: dataB.electricityWeekly,
      waterWeekly: dataB.waterWeekly,
    });
    if (b.length > 0 && reportChartSeriesA.length > 0 && b.length === reportChartSeriesA.length) {
      return {
        reportChartData: mergeReportSeriesForCompare(reportChartSeriesA, b),
        reportChartHasB: true,
      };
    }
    return { reportChartData: reportChartSeriesA, reportChartHasB: false };
  }, [reportChartSeriesA, dataB, reportBStart, reportBEnd, period]);

  const handleExportCSV = () => {
    if (!readingsRaw.length) return;
    const csv = [
      ['FECHA', 'HORA', 'ELECTRICIDAD KWH', 'AGUA L'],
      ...readingsRaw.map((r) => [r.date, r.time, r.electricity ?? '', r.water ?? '']),
    ]
      .map((row) => row.join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `informe-${startDate}_${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPDF = () => {
    if (!readingsRaw.length) return;
    const win = window.open('', '_blank');
    win.document.write(`
      <html><head><title>${BRANDING.productName} — ${startDate} a ${endDate}</title>
      <style>body{font-family:Arial,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;margin-top:16px}
      th,td{border:1px solid #ddd;padding:8px;text-align:left}th{background:#f5f5f5}</style></head><body>
      <h1>${BRANDING.productName}</h1>
      <p><strong>Período:</strong> ${startDate} a ${endDate}</p>
      <p><strong>Electricidad:</strong> ${data?.totalElectricity ?? 0} kWh</p>
      <p><strong>Agua:</strong> ${data?.totalWater ?? 0} L</p>
      <table><thead><tr><th>Fecha</th><th>Hora</th><th>kWh</th><th>L</th></tr></thead><tbody>
      ${readingsRaw.map((r) => `<tr><td>${r.date}</td><td>${r.time}</td><td>${r.electricity ?? ''}</td><td>${r.water ?? ''}</td></tr>`).join('')}
      </tbody></table></body></html>`);
    win.document.close();
    win.print();
  };

  const kpiItems = data
    ? [
        {
          label: 'Electricidad del período',
          value: data.totalElectricity ?? '—',
          unit: 'kWh',
          iconName: 'zap',
          variant: 'focal',
          resource: 'electric',
        },
        {
          label: 'Agua del período',
          value: data.totalWater ?? '—',
          unit: 'L',
          iconName: 'droplets',
          resource: 'water',
        },
        {
          label: 'Lecturas registradas',
          value: readingsRaw.length,
          unit: '',
          iconName: 'clipboardList',
        },
        {
          label: 'Agrupación',
          value: period === 'monthly' ? 'Mensual' : period === 'weekly' ? 'Semanal' : 'Diaria',
          unit: '',
          iconName: 'calendar',
        },
      ]
    : [];

  return (
    <div className="exec-admin-page" data-tour="informes">
      <EcoViewShell
        onBack={onBack}
        className="eco-feature-view"
        dataTour="informes"
        headerActions={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={fetchReports}
            loading={loading}
            leftIcon={<Icon name="refresh" size={16} />}
          >
            Actualizar
          </Button>
        }
        focal={<FeatureKpiGrid dataTour="informes-kpis" loading={loading && !data} items={kpiItems} />}
        meta={`${startDate} → ${endDate}`}
      >
        {error && (
          <div className="error-message" role="alert">
            {error}
            <Button type="button" variant="ghost" size="sm" onClick={fetchReports} style={{ marginLeft: '0.5rem' }}>
              Reintentar
            </Button>
          </div>
        )}

        {loading && !data ? (
          <div className="loading">Cargando informe…</div>
        ) : data ? (
          <>
            <div className="date-presets-bar" role="group" aria-label="Atajos de fechas" data-tour="informes-fechas">
              {getDateRangePresets().map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className="date-preset-btn"
                  onClick={() => {
                    setStartDate(p.start);
                    setEndDate(p.end);
                    setDataB(null);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="exec-filter-bar">
              <Input label="Desde" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <Input label="Hasta" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              <Select label="Agrupación" value={period} onChange={(e) => setPeriod(e.target.value)}>
                <option value="monthly">Mensual</option>
                <option value="weekly">Semanal</option>
                <option value="daily">Diario</option>
              </Select>
              <Button type="button" variant="primary" size="sm" onClick={applyFilters} leftIcon={<Icon name="filter" size={16} />}>
                Aplicar
              </Button>
            </div>

            <GrafanaPanel
              title="Comparar con otro período"
              subtitle="Opcional — carga un segundo rango para contrastar en los gráficos"
            >
              <div className="exec-filter-bar" style={{ marginBottom: 0 }}>
                <Input label="Desde (B)" type="date" value={reportBStart} onChange={(e) => setReportBStart(e.target.value)} />
                <Input label="Hasta (B)" type="date" value={reportBEnd} onChange={(e) => setReportBEnd(e.target.value)} />
                <Button type="button" variant="secondary" size="sm" onClick={fetchPeriodB} loading={loadingB}>
                  Cargar comparación
                </Button>
                {dataB && (
                  <Button type="button" variant="ghost" size="sm" onClick={() => { setDataB(null); setReportBStart(''); setReportBEnd(''); }}>
                    Quitar
                  </Button>
                )}
              </div>
            </GrafanaPanel>

            <ReportComparisonKpis comparison={data.comparison} insights={data.insights} />
            <div className="reports-charts-block" data-tour="informes-charts">
            <ReportsChartLab data={reportChartData} hasPeriodB={reportChartHasB} onToast={pushToast} />
            </div>
            <CompositionRing totalElectricity={data.totalElectricity} totalWater={data.totalWater} />
            <ElectricHeatmap heatmap={data.heatmap} />
            {isAdmin && (
              <LocationBenchmarkBlock benchmarkData={benchmarkData} loading={benchmarkLoading} />
            )}

            <GrafanaPanel
              title="Detalle de lecturas"
              subtitle="Exporta o filtra el desglose diario del período"
              actions={
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Button type="button" variant="secondary" size="sm" onClick={handleExportPDF} leftIcon={<Icon name="download" size={16} />} aria-label="Exportar PDF">
                    Exportar PDF
                  </Button>
                  <Button type="button" variant="secondary" size="sm" onClick={handleExportCSV} leftIcon={<Icon name="download" size={16} />} aria-label="Exportar CSV">
                    Exportar CSV
                  </Button>
                </div>
              }
            >
              <div className="exec-filter-bar" style={{ marginBottom: '1rem' }}>
                <Input
                  type="search"
                  label="Buscar"
                  placeholder="Fecha, hora o valor…"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  prefix={<Icon name="search" size={16} />}
                />
                <Select label="Ordenar" value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1); }}>
                  <option value="date">Fecha</option>
                  <option value="electricity">Electricidad</option>
                  <option value="water">Agua</option>
                </Select>
              </div>
              <div className="table-container">
                <table className="readings-table">
                  <thead>
                    <tr>
                      <th scope="col">Fecha</th>
                      <th scope="col">Hora</th>
                      <th scope="col">Electricidad (kWh)</th>
                      <th scope="col">Agua (m³)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedReadings.map((reading, index) => (
                      <tr key={`${reading.date}-${reading.time}-${index}`}>
                        <td>{reading.date}</td>
                        <td>{reading.time}</td>
                        <td>{reading.electricity}</td>
                        <td>{reading.water}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ListPagination
                page={page}
                setPage={setPage}
                totalPages={totalPages}
                perPage={perPage}
                setPerPage={setPerPage}
                totalItems={filteredReadings.length}
              />
            </GrafanaPanel>
          </>
        ) : null}
      </EcoViewShell>
    </div>
  );
}
