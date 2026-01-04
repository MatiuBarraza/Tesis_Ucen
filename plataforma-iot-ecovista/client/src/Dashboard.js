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

  useEffect(() => {
    fetchDashboardData();
  }, [timeframe]);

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

  const handleExportCSV = () => {
    if (!dashboardData?.readings) return;
    
    const csvContent = [
      ['FECHA', 'HORA', 'LECTURA DE ELECTRICIDAD KWH', 'LECTURA DE AGUA (LITROS)'],
      ...dashboardData.readings.map(reading => [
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
    link.setAttribute('download', `lecturas_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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

  const maxValue = 250; // Fixed max value as shown in the image

  return (
    <div className={`dashboard-container ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L2 7l10 5 10-5-10-5z" fill="#2ecc71"/>
                <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#2ecc71" strokeWidth="2" fill="none"/>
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
          <div className="user-avatar">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          {!sidebarCollapsed && (
            <div className="user-info">
              <div className="user-name-container">
                <div>
                  <div className="user-name">{user?.username === 'admin' ? 'Rafael' : (user?.username || 'Usuario')}</div>
                  <div className="user-role">Administrador</div>
                </div>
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
              </div>
            </div>
          )}
          {sidebarCollapsed && (
            <button 
              className="logout-button-collapsed" 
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
        </nav>

      </aside>

      {/* Main Content */}
      <main className="dashboard-main">
        {loading ? (
          <div className="loading">Cargando...</div>
        ) : error ? (
          <div className="error">
            <p>Error: {error}</p>
            <button onClick={fetchDashboardData}>Reintentar</button>
          </div>
        ) : dashboardData ? (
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

            {/* Latest Readings Table */}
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
        ) : null}
      </main>
    </div>
  );
}

export default Dashboard;

