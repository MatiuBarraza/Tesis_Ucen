/**
 * Series alineadas para informes: etiquetas alineadas a electricityWeekly / waterWeekly.
 */
export function buildReportSeries({ startDateStr, endDateStr, period, electricityWeekly, waterWeekly }) {
  const n = Array.isArray(electricityWeekly) ? electricityWeekly.length : 0;
  if (n === 0) return [];
  const start = new Date(startDateStr + 'T00:00:00');
  const end = new Date(endDateStr + 'T23:59:59');
  const list = [];
  for (let index = 0; index < n; index++) {
    const label = labelForIndex({ start, end, period, index });
    list.push({
      label,
      electricity: Number(electricityWeekly[index]) || 0,
      water: Number(waterWeekly?.[index]) || 0,
    });
  }
  return list;
}

function labelForIndex({ start, end, period, index }) {
  if (period === 'monthly') {
    const startCopy = new Date(start);
    startCopy.setDate(1);
    const currentDate = new Date(startCopy);
    for (let i = 0; i < index; i++) {
      currentDate.setMonth(currentDate.getMonth() + 1);
    }
    if (currentDate > end) {
      currentDate.setTime(end.getTime());
    }
    const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    return monthStart.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' });
  }
  if (period === 'weekly') {
    const weekStart = new Date(start);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(start.getDate() + index * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);
    if (weekEnd > end) {
      weekEnd.setTime(end.getTime());
    }
    const a = weekStart.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    const b = weekEnd.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    return `${a} - ${b}`;
  }
  const dayDate = new Date(start);
  dayDate.setDate(start.getDate() + index);
  if (dayDate > end) {
    dayDate.setTime(end.getTime());
  }
  return dayDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

/**
 * Alinea dos respuestas de /api/reports por índice mínimo (comparar periodo A y B con mismo agrupamiento).
 */
export function mergeReportSeriesForCompare(seriesA, seriesB) {
  const len = Math.min(seriesA.length, seriesB.length);
  return Array.from({ length: len }, (_, i) => ({
    label: seriesA[i].label,
    electricity: seriesA[i].electricity,
    water: seriesA[i].water,
    electricityB: seriesB[i]?.electricity ?? 0,
    waterB: seriesB[i]?.water ?? 0,
  }));
}

export function getDateRangePresets() {
  const now = new Date();
  const iso = (d) => d.toISOString().split('T')[0];
  const startOfMonth = (y, m) => new Date(y, m, 1);
  const endOfMonth = (y, m) => new Date(y, m + 1, 0, 23, 59, 59, 999);
  const y = now.getFullYear();
  const m = now.getMonth();
  const thisMonthStart = startOfMonth(y, m);
  const thisMonthEnd = endOfMonth(y, m);
  const prevMonthStart = startOfMonth(y, m - 1);
  const prevMonthEnd = endOfMonth(y, m - 1);
  const d7 = new Date(now);
  d7.setDate(d7.getDate() - 6);
  d7.setHours(0, 0, 0, 0);
  const d30 = new Date(now);
  d30.setDate(d30.getDate() - 29);
  d30.setHours(0, 0, 0, 0);
  const d90 = new Date(now);
  d90.setDate(d90.getDate() - 89);
  d90.setHours(0, 0, 0, 0);
  const ytd = new Date(y, 0, 1);
  return [
    { id: 'this_month', label: 'Este mes', start: iso(thisMonthStart), end: iso(thisMonthEnd) },
    { id: 'prev_month', label: 'Mes anterior', start: iso(prevMonthStart), end: iso(prevMonthEnd) },
    { id: 'last7', label: 'Últimos 7 días', start: iso(d7), end: iso(now) },
    { id: 'last30', label: 'Últimos 30 días', start: iso(d30), end: iso(now) },
    { id: 'last90', label: 'Últimos 90 días', start: iso(d90), end: iso(now) },
    { id: 'ytd', label: 'Año a la fecha', start: iso(ytd), end: iso(now) },
  ];
}
