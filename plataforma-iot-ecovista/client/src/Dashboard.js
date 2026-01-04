import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Dashboard.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

function Dashboard({ user, onLogout }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeMenu, setActiveMenu] = useState('panel');
  const [timeframe, setTimeframe] = useState('30');
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [error, setError] = useState(null);
  
  // Reports states
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsData, setReportsData] = useState(null);
  const [reportsError, setReportsError] = useState(null);
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(1); // First day of current month
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() + 1);
    date.setDate(0); // Last day of current month
    return date.toISOString().split('T')[0];
  });
  const [period, setPeriod] = useState('monthly');

  useEffect(() => {
    if (activeMenu === 'panel') {
      fetchDashboardData();
    } else if (activeMenu === 'informes') {
      fetchReportsData();
    }
  }, [timeframe, activeMenu]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/dashboard`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        params: {
          timeframe: timeframe
        }
      });
      setDashboardData(response.data);
      setError(null);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        onLogout();
        setError('Sesión expirada. Por favor, inicia sesión nuevamente.');
      } else {
        setError(err.message);
      }
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchReportsData = async () => {
    try {
      setReportsLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/reports`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        params: {
          startDate: startDate,
          endDate: endDate,
          period: period
        }
      });
      setReportsData(response.data);
      setReportsError(null);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        onLogout();
        setReportsError('Sesión expirada. Por favor, inicia sesión nuevamente.');
      } else {
        setReportsError(err.message);
      }
      console.error('Error fetching reports data:', err);
    } finally {
      setReportsLoading(false);
    }
  };

  const handleApplyFilters = () => {
    fetchReportsData();
  };

  const formatDateRange = () => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return `${start.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })} - ${end.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}`;
  };

  const handleExportCSV = () => {
    const dataToExport = activeMenu === 'informes' 
      ? reportsData?.detailedReadings 
      : dashboardData?.readings;
    
    if (!dataToExport) return;
    
    const csvContent = [
      ['FECHA', 'HORA', 'LECTURA DE ELECTRICIDAD KWH', 'LECTURA DE AGUA (LITROS)'],
      ...dataToExport.map(reading => [
        reading.date,
        reading.time,
        reading.electricity,
        reading.water
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `informe_${startDate}_${endDate}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    const dataToExport = activeMenu === 'informes' 
      ? reportsData?.detailedReadings 
      : dashboardData?.readings;
    
    if (!dataToExport) return;
    
    // Simple PDF export using window.print or create a printable version
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Informe de Consumo - ${startDate} a ${endDate}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            h1 { color: #2c3e50; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f8f9fa; }
          </style>
        </head>
        <body>
          <h1>Informe de Consumo</h1>
          <p><strong>Período:</strong> ${startDate} a ${endDate}</p>
          <p><strong>Consumo Total Electricidad:</strong> ${reportsData?.totalElectricity || 0} kWh</p>
          <p><strong>Consumo Total Agua:</strong> ${reportsData?.totalWater || 0} Litros</p>
          <table>
            <thead>
              <tr>
                <th>FECHA</th>
                <th>HORA</th>
                <th>LECTURA DE ELECTRICIDAD KWH</th>
                <th>LECTURA DE AGUA (LITROS)</th>
              </tr>
            </thead>
            <tbody>
              ${dataToExport.map(reading => `
                <tr>
                  <td>${reading.date}</td>
                  <td>${reading.time}</td>
                  <td>${reading.electricity}</td>
                  <td>${reading.water}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const getWeekData = () => {
    if (!dashboardData?.trends) return [];
    return dashboardData.trends.map((week, index) => ({
      week: `semana ${index + 1}`,
      current: week.current,
      previous: week.previous
    }));
  };

  // Configuración y constantes
  const maxValue = 250;
  
  // Detectar rol de usuario
  const isAdmin = user?.username === 'admin';
  
  // Obtener nombre para mostrar según el usuario
  const getUserDisplayName = () => {
    if (isAdmin) return 'Rafael';
    if (user?.username === 'usuario') return 'Ana Vivian';
    return user?.username || 'Usuario';
  };

  return (
    <div className={`dashboard-container ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 2C9 2 6 5 6 8c0 3 3 6 3 6s3-3 3-6c0-3-3-6-3-6z" fill="#2ecc71"/>
                <path d="M15 4c0 0-2 3-2 5 0 2 2 4 2 4s2-2 2-4c0-2-2-5-2-5z" fill="#27ae60"/>
              </svg>
            </div>
            {!sidebarCollapsed && <span className="logo-text">Eco Vista</span>}
          </div>
          <button className="sidebar-toggle" onClick={toggleSidebar}>
            {sidebarCollapsed ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6"/>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6"/>
              </svg>
            )}
          </button>
        </div>

        <div className="sidebar-user">
          <div className={`user-avatar ${!isAdmin ? 'resident-avatar' : ''}`}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          {!sidebarCollapsed && (
            <div className="user-info">
              <div className="user-name-container">
                <div>
                  <div className="user-name">{getUserDisplayName()}</div>
                  <div className="user-role">{isAdmin ? 'Administrador' : 'Residente'}</div>
                </div>
                {isAdmin && (
                  <button 
                    className="logout-button-inline" 
                    onClick={onLogout}
                    title="Cerrar Sesión"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                      <polyline points="16 17 21 12 16 7"/>
                      <line x1="21" y1="12" x2="9" y2="12"/>
                    </svg>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeMenu === 'panel' ? 'active' : ''}`}
            onClick={() => setActiveMenu('panel')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7"/>
              <rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/>
              <rect x="3" y="14" width="7" height="7"/>
            </svg>
            {!sidebarCollapsed && <span>Panel</span>}
          </button>
          {isAdmin && (
            <button 
              className={`nav-item ${activeMenu === 'informes' ? 'active' : ''}`}
              onClick={() => setActiveMenu('informes')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
              {!sidebarCollapsed && <span>Informes</span>}
            </button>
          )}
          {!isAdmin && (
            <button 
              className={`nav-item ${activeMenu === 'perfil' ? 'active' : ''}`}
              onClick={() => setActiveMenu('perfil')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
              {!sidebarCollapsed && <span>Perfil</span>}
            </button>
          )}
          {isAdmin && (
            <button 
              className={`nav-item ${activeMenu === 'configuracion' ? 'active' : ''}`}
              onClick={() => setActiveMenu('configuracion')}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 1v6m0 6v6M5.64 5.64l4.24 4.24m4.24 4.24l4.24 4.24M1 12h6m6 0h6M5.64 18.36l4.24-4.24m4.24-4.24l4.24-4.24"/>
              </svg>
              {!sidebarCollapsed && <span>Configuración</span>}
            </button>
          )}
        </nav>

        {/* Logout Button - Always visible, adapts to sidebar state */}
        <div className="sidebar-footer">
          <button 
            className={`nav-item logout-nav-item ${sidebarCollapsed ? 'collapsed' : ''}`}
            onClick={onLogout}
            title="Cerrar Sesión"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            {!sidebarCollapsed && <span>Cerrar Sesión</span>}
          </button>
        </div>

      </aside>

      {/* Main Content */}
      <main className="dashboard-main">
        {activeMenu === 'panel' ? (
          <>
            {loading ? (
              <div className="loading">Cargando...</div>
            ) : error ? (
              <div className="error">
                <p>Error: {error}</p>
                <button onClick={fetchDashboardData}>Reintentar</button>
              </div>
            ) : dashboardData ? (
              <>
                {isAdmin ? (
                  <>
                    <div className="dashboard-header">
                      <div>
                        <h1>Panel</h1>
                        <p>Resúmenes de consumo</p>
                      </div>
                    </div>

                    {/* Current Consumption Cards */}
                    <div className="consumption-cards">
                      <div className="consumption-card electricity">
                        <div className="card-header">
                          <h3>Consumo electrico actual</h3>
                          <div className="card-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2ecc71" strokeWidth="2">
                              <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z"/>
                            </svg>
                          </div>
                        </div>
                        <div className="card-value">
                          {dashboardData.currentConsumption.electricity} kWh
                        </div>
                        <div className={`card-change ${dashboardData.currentConsumption.electricityChange >= 0 ? 'positive' : 'negative'}`}>
                          {dashboardData.currentConsumption.electricityChange >= 0 ? '↑' : '↓'} {Math.abs(dashboardData.currentConsumption.electricityChange)}% desde ayer
                        </div>
                      </div>

                      <div className="consumption-card water">
                        <div className="card-header">
                          <h3>Consumo de agua actual</h3>
                          <div className="card-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3498db" strokeWidth="2">
                              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
                            </svg>
                          </div>
                        </div>
                        <div className="card-value">
                          {dashboardData.currentConsumption.water} Litros
                        </div>
                        <div className={`card-change ${dashboardData.currentConsumption.waterChange >= 0 ? 'positive' : 'negative'}`}>
                          {dashboardData.currentConsumption.waterChange >= 0 ? '↑' : '↓'} {Math.abs(dashboardData.currentConsumption.waterChange)}% desde ayer
                        </div>
                      </div>
                    </div>

                    {/* Consumption Trends */}
                    <div className="trends-section">
                      <div className="section-header">
                        <h2>Tendencias de consumo</h2>
                        <div className="timeframe-selector">
                          <button 
                            className={timeframe === '30' ? 'active' : ''}
                            onClick={() => setTimeframe('30')}
                          >
                            Últimos 30 días
                          </button>
                          <button 
                            className={timeframe === '7' ? 'active' : ''}
                            onClick={() => setTimeframe('7')}
                          >
                            Últimos 7 días
                          </button>
                          <button 
                            className={timeframe === '1' ? 'active' : ''}
                            onClick={() => setTimeframe('1')}
                          >
                            Hoy
                          </button>
                        </div>
                      </div>
                      <div className="chart-container">
                        <div className="bar-chart">
                          {getWeekData().map((week, index) => (
                            <div key={index} className="chart-bar-group">
                              <div className="bar-label">{week.week}</div>
                              <div className="bars">
                                <div 
                                  className="bar bar-blue" 
                                  style={{ height: `${(week.current / maxValue) * 100}%` }}
                                  title={`Actual: ${week.current}`}
                                />
                                <div 
                                  className="bar bar-teal" 
                                  style={{ height: `${(week.previous / maxValue) * 100}%` }}
                                  title={`Anterior: ${week.previous}`}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="chart-legend">
                          <div className="legend-item">
                            <div className="legend-color blue"></div>
                            <span>Actual</span>
                          </div>
                          <div className="legend-item">
                            <div className="legend-color teal"></div>
                            <span>Anterior</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Latest Readings Table - Solo para administradores */}
                    <div className="readings-section">
                      <div className="section-header">
                        <h2>Últimas lecturas detalladas</h2>
                        <button className="export-button" onClick={handleExportCSV}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                            <polyline points="7 10 12 15 17 10"/>
                            <line x1="12" y1="15" x2="12" y2="3"/>
                          </svg>
                          Exportar CSV
                        </button>
                      </div>
                      <div className="table-container">
                        <table className="readings-table">
                          <thead>
                            <tr>
                              <th>FECHA</th>
                              <th>HORA</th>
                              <th>LECTURA DE ELECTRICIDAD KWH</th>
                              <th>LECTURA DE AGUA (LITROS)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {dashboardData.readings.map((reading, index) => (
                              <tr key={index}>
                                <td>{reading.date}</td>
                                <td>{reading.time}</td>
                                <td>{reading.electricity}</td>
                                <td>{reading.water}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Vista de Residente */}
                    <div className="resident-dashboard-header">
                      <div>
                        <h1>Bienvenida, {getUserDisplayName().split(' ')[0]}</h1>
                        <p>Aqui puedes ver el detalle del consumo de tu departamento</p>
                      </div>
                    </div>

                    {/* Resúmenes de consumo actual */}
                    <div className="consumption-cards">
                      <div className="consumption-card electricity resident-card">
                        <div className="card-header">
                          <h3>Consumo de electricidad</h3>
                          <div className="card-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2ecc71" strokeWidth="2">
                              <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z"/>
                            </svg>
                          </div>
                        </div>
                        <div className="card-value">
                          {dashboardData.currentConsumption.electricity} kWh
                        </div>
                        <div className={`card-change ${dashboardData.currentConsumption.electricityChange >= 0 ? 'positive' : 'negative'}`}>
                          {dashboardData.currentConsumption.electricityChange >= 0 ? '↑' : '↓'}{dashboardData.currentConsumption.electricityChange >= 0 ? '+' : ''}{Math.abs(dashboardData.currentConsumption.electricityChange)}% desde ayer
                        </div>
                      </div>

                      <div className="consumption-card water resident-card">
                        <div className="card-header">
                          <h3>Consumo de agua</h3>
                          <div className="card-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3498db" strokeWidth="2">
                              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
                            </svg>
                          </div>
                        </div>
                        <div className="card-value">
                          {dashboardData.currentConsumption.water} Litros
                        </div>
                        <div className={`card-change ${dashboardData.currentConsumption.waterChange >= 0 ? 'positive' : 'negative'}`}>
                          {dashboardData.currentConsumption.waterChange >= 0 ? '↑' : '↓'}{dashboardData.currentConsumption.waterChange >= 0 ? '+' : ''}{Math.abs(dashboardData.currentConsumption.waterChange)}% desde ayer
                        </div>
                      </div>
                    </div>

                    {/* Tendencias de consumo */}
                    <div className="trends-section">
                      <div className="section-header">
                        <h2>Tendencias de consumo.</h2>
                        <div className="timeframe-selector">
                          <button 
                            className={timeframe === '30' ? 'active' : ''}
                            onClick={() => setTimeframe('30')}
                          >
                            Últimos 30 días
                          </button>
                          <button 
                            className={timeframe === '7' ? 'active' : ''}
                            onClick={() => setTimeframe('7')}
                          >
                            Semana actual
                          </button>
                        </div>
                      </div>
                      <div className="chart-container">
                        <div className="bar-chart">
                          {getWeekData().slice(0, 5).map((week, index) => (
                            <div key={index} className="chart-bar-group">
                              <div className="bar-label">Semana {index + 1}</div>
                              <div className="bars">
                                <div 
                                  className="bar bar-blue" 
                                  style={{ height: `${(week.current / maxValue) * 100}%` }}
                                  title={`Actual: ${week.current}`}
                                />
                                <div 
                                  className="bar bar-teal" 
                                  style={{ height: `${(week.previous / maxValue) * 100}%` }}
                                  title={`Anterior: ${week.previous}`}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Consejos de ahorro */}
                    <div className="saving-tips-section">
                      <h2>Consejos de ahorro</h2>
                      <div className="saving-tips-grid">
                        <div className="saving-tip-card">
                          <div className="tip-icon tip-icon-yellow">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#f39c12" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/>
                              <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                              <line x1="12" y1="19" x2="12" y2="22"/>
                              <line x1="8" y1="22" x2="16" y2="22"/>
                              <line x1="9" y1="10" x2="15" y2="10"/>
                              <line x1="10" y1="13" x2="14" y2="13"/>
                            </svg>
                          </div>
                          <h3>Bombillas LED</h3>
                          <p>Consumen hasta un 85% menos de energía</p>
                        </div>
                        <div className="saving-tip-card">
                          <div className="tip-icon tip-icon-blue">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3498db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10"/>
                              <line x1="12" y1="6" x2="12" y2="12"/>
                              <line x1="12" y1="12" x2="16" y2="12"/>
                              <path d="M7 12h2a2 2 0 0 1 2 2v1a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-1a2 2 0 0 1 2-2h1"/>
                            </svg>
                          </div>
                          <h3>Duchas mas cortas</h3>
                          <p>Reduce tu tiempo en la ducha a 5 minutos</p>
                        </div>
                        <div className="saving-tip-card">
                          <div className="tip-icon tip-icon-red">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#e74c3c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                              <line x1="9" y1="3" x2="9" y2="21"/>
                              <path d="M8 7h8M8 11h8M8 15h8"/>
                              <line x1="3" y1="9" x2="9" y2="9" strokeDasharray="2 2"/>
                            </svg>
                          </div>
                          <h3>Desconecta aparatos</h3>
                          <p>Evita el "Consumo fantasma" al no usarlos</p>
                        </div>
                        <div className="saving-tip-card">
                          <div className="tip-icon tip-icon-blue">
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3498db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M9 2v6m0 6v6"/>
                              <path d="M9 8h12a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H9"/>
                              <circle cx="9" cy="14" r="1" fill="currentColor"/>
                              <circle cx="9" cy="8" r="1" fill="currentColor"/>
                              <path d="M9 14h4M9 8h4"/>
                            </svg>
                          </div>
                          <h3>Evitar llaves mal cerradas</h3>
                          <p>Verificar que no queden las llaves goteando</p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </>
            ) : null}
          </>
        ) : activeMenu === 'informes' ? (
          <>
            {reportsLoading ? (
              <div className="loading">Cargando informes...</div>
            ) : reportsError ? (
              <div className="error">
                <p>Error: {reportsError}</p>
                <button onClick={fetchReportsData}>Reintentar</button>
              </div>
            ) : reportsData ? (
              <>
                <div className="reports-header">
                  <div>
                    <h1>Informes de consumo</h1>
                  </div>
                  <div className="header-icons">
                    <div className="header-icon electricity-icon">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2ecc71" strokeWidth="2">
                        <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z"/>
                      </svg>
                    </div>
                    <div className="header-icon water-icon">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3498db" strokeWidth="2">
                        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Filters Section */}
                <div className="filters-section">
                  <label className="filters-label">Filtros:</label>
                  <div className="filters-container">
                    <div className="date-range-container">
                      <input 
                        type="date" 
                        value={startDate} 
                        onChange={(e) => setStartDate(e.target.value)}
                        className="date-input"
                      />
                      <span className="date-separator">-</span>
                      <input 
                        type="date" 
                        value={endDate} 
                        onChange={(e) => setEndDate(e.target.value)}
                        className="date-input"
                      />
                    </div>
                    <select 
                      value={period} 
                      onChange={(e) => setPeriod(e.target.value)}
                      className="period-select"
                    >
                      <option value="monthly">Mensual</option>
                      <option value="weekly">Semanal</option>
                      <option value="daily">Diario</option>
                    </select>
                    <button className="filter-button apply-filters" onClick={handleApplyFilters}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
                      </svg>
                      Aplicar filtros
                    </button>
                  </div>
                </div>

                {/* Consumption Summary Cards with Charts */}
                <div className="reports-cards">
                  <div className="report-card electricity-report">
                    <h3>Electricidad: consumo total</h3>
                    <div className="report-chart">
                      <div className="report-bar-chart">
                        {reportsData.electricityWeekly && reportsData.electricityWeekly.length > 0 ? (
                          reportsData.electricityWeekly.map((value, index) => {
                            const maxChartValue = Math.max(...reportsData.electricityWeekly, 250);
                            return (
                              <div key={index} className="report-bar-group">
                                <div className="report-bar-label">Semana {index + 1}</div>
                                <div className="report-bar" style={{ height: `${Math.max((value / maxChartValue) * 100, 2)}%` }}></div>
                              </div>
                            );
                          })
                        ) : (
                          <div style={{ padding: '2rem', textAlign: 'center', color: '#6c757d' }}>No hay datos disponibles</div>
                        )}
                      </div>
                      <div className="chart-y-axis">
                        <span>0</span>
                        <span>{reportsData.electricityWeekly && reportsData.electricityWeekly.length > 0 ? Math.max(...reportsData.electricityWeekly, 250) : 250}</span>
                      </div>
                    </div>
                    <div className="report-total">
                      <div className="report-total-value">{reportsData.totalElectricity} kWh</div>
                      <div className="report-total-label">Consumo total del mes</div>
                    </div>
                  </div>

                  <div className="report-card water-report">
                    <h3>Agua: consumo total</h3>
                    <div className="report-chart">
                      <div className="report-bar-chart">
                        {reportsData.waterWeekly && reportsData.waterWeekly.length > 0 ? (
                          reportsData.waterWeekly.map((value, index) => {
                            const maxChartValue = Math.max(...reportsData.waterWeekly, 200);
                            return (
                              <div key={index} className="report-bar-group">
                                <div className="report-bar-label">Semana {index + 1}</div>
                                <div className="report-bar water-bar" style={{ height: `${Math.max((value / maxChartValue) * 100, 2)}%` }}></div>
                              </div>
                            );
                          })
                        ) : (
                          <div style={{ padding: '2rem', textAlign: 'center', color: '#6c757d' }}>No hay datos disponibles</div>
                        )}
                      </div>
                      <div className="chart-y-axis">
                        <span>0</span>
                        <span>{reportsData.waterWeekly && reportsData.waterWeekly.length > 0 ? Math.max(...reportsData.waterWeekly, 200) : 200}</span>
                      </div>
                    </div>
                    <div className="report-total">
                      <div className="report-total-value">{reportsData.totalWater} Litros</div>
                      <div className="report-total-label">Consumo total del mes</div>
                    </div>
                  </div>
                </div>

                {/* Detailed Data Table */}
                <div className="readings-section">
                  <div className="section-header">
                    <h2>Datos detallados por día</h2>
                    <div className="export-buttons">
                      <button className="export-button" onClick={handleExportPDF}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                          <polyline points="7 10 12 15 17 10"/>
                          <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                        Exportar a PDF
                      </button>
                      <button className="export-button" onClick={handleExportCSV}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                          <polyline points="7 10 12 15 17 10"/>
                          <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                        Exportar a CSV
                      </button>
                    </div>
                  </div>
                  <div className="table-container">
                    <table className="readings-table">
                      <thead>
                        <tr>
                          <th>FECHA</th>
                          <th>HORA</th>
                          <th>LECTURA DE ELECTRICIDAD KWH</th>
                          <th>LECTURA DE AGUA (LITROS)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportsData.detailedReadings.map((reading, index) => (
                          <tr key={index}>
                            <td>{reading.date}</td>
                            <td>{reading.time}</td>
                            <td>{reading.electricity}</td>
                            <td>{reading.water}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : null}
          </>
        ) : null}
      </main>
    </div>
  );
}

export default Dashboard;

