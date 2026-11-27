import React, { useState } from 'react';
import { formatTableReading } from '../../utils/meterDisplay';

export default function ReadingsTable({
  readings,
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
  onExportCsv,
  renderPagination,
  defaultCollapsed = true,
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  return (
    <div className="readings-section">
      <div className="section-header">
        <h2>Registros detallados</h2>
        <div className="table-toolbar">
          <button type="button" className="date-preset-btn" onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? 'Ver detalle' : 'Ocultar detalle'}
          </button>
          {!collapsed ? (
            <>
              <input
                type="text"
                placeholder="Buscar en registros..."
                value={readingsSearch}
                onChange={(e) => {
                  setReadingsSearch(e.target.value);
                  setReadingsPage(1);
                }}
                className="table-search-input"
              />
              <select
                value={readingsSortBy}
                onChange={(e) => {
                  setReadingsSortBy(e.target.value);
                  setReadingsPage(1);
                }}
                className="table-filter-select"
              >
                <option value="date">Ordenar: Fecha</option>
                <option value="electricity">Ordenar: Electricidad</option>
                <option value="water">Ordenar: Agua</option>
              </select>
              <button type="button" className="export-button" onClick={onExportCsv}>
                Exportar CSV
              </button>
            </>
          ) : null}
        </div>
      </div>
      {!collapsed ? (
        <>
          <div className="table-container">
            <table className="readings-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Hora</th>
                  <th>Electricidad (kWh)</th>
                  <th>Agua (m³)</th>
                </tr>
              </thead>
              <tbody>
                {paginatedReadings.map((reading, index) => (
                  <tr key={index}>
                    <td>{reading.date}</td>
                    <td>{reading.time}</td>
                    <td>{formatTableReading(reading.electricity, panelHasElectricitySensor)}</td>
                    <td>{formatTableReading(reading.water, panelHasWaterSensor)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {renderPagination(
            readingsPage,
            setReadingsPage,
            readingsTotalPages,
            readingsPerPage,
            setReadingsPerPage,
            filteredReadings.length
          )}
        </>
      ) : (
        <p className="readings-collapsed-hint">{readings.length} registros disponibles — expande para ver la tabla o exportar.</p>
      )}
    </div>
  );
}
