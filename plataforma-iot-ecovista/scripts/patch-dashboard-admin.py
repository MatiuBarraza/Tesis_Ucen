from pathlib import Path

p = Path(__file__).resolve().parents[1] / "client" / "src" / "Dashboard.js"
text = p.read_text(encoding="utf-8")
start_marker = '                {isAdmin ? (\n                  <>\n                    <motionSafe className="dashboard-header">'
start_marker = '                {isAdmin ? (\n                  <>\n                    <motionSafe className="dashboard-header">'
start_marker = '                {isAdmin ? (\n                  <>\n                    <div className="dashboard-header">'
start = text.find(start_marker)
end_marker = '                  </>\n                ) : (\n                  <>\n                    {/* Vista de Residente */}'
end = text.find(end_marker, start)
if start == -1 or end == -1:
    raise SystemExit(f"markers not found start={start} end={end}")

new = """                {isAdmin ? (
                  <AdminPanelView
                    displayName={getUserDisplayName()}
                    consumption={panelConsumption}
                    readings={dashboardData.readings}
                    thresholds={alertSummary?.thresholds || []}
                    panelHasElectricitySensor={panelHasElectricitySensor}
                    panelHasWaterSensor={panelHasWaterSensor}
                    panelElecChange={panelElecChange}
                    panelWaterChange={panelWaterChange}
                    savingsData={savingsData}
                    savingsLoading={savingsLoading}
                    insights={panelInsights}
                    alertSummary={alertSummary}
                    comparison={professionalComparison}
                    benchmarkData={benchmarkData}
                    benchmarkLoading={benchmarkLoading}
                    sustainabilitySnapshot={sustainabilitySnapshot}
                    timeframe={timeframe}
                    setTimeframe={setTimeframe}
                    trendDataFromReadings={trendDataFromReadings}
                    thresholdReference={
                      alertSummary?.meters?.find((m) => m.sensorType === 'electricity')?.limitValue
                    }
                    readingsTableProps={{
                      readings: dashboardData.readings,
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
                    onOpenAlertConfig={() => {
                      setActiveMenu('configuracion');
                      setConfigSubView('alertas');
                    }}
                    pushToast={pushToast}
                  />
"""

text = text[:start] + new + text[end:]
text = text.replace('<div className="loading">Cargando...</div>', '<DashboardSkeleton />', 1)
p.write_text(text, encoding="utf-8")
print("patched")
