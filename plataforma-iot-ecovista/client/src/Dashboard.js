import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import './Dashboard.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

/** Parámetros optimizados para gráficas ThingSpeak (tiempo real, CV) */
const THINGSPEAK_CHART = (channelId, field) => {
  const color = field === 1 ? '%232ecc71' : '%233498db';
  return `https://thingspeak.com/channels/${channelId}/charts/${field}?bgcolor=%23ffffff&color=${color}&dynamic=true&results=120&type=line&update=10`;
};

function Dashboard({ user, onLogout }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeMenu, setActiveMenu] = useState('panel');
  const [timeframe, setTimeframe] = useState('30');
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [error, setError] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? JSON.parse(saved) : false;
  });
  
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

  // Profile states
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
    created_at: ''
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [profileSuccess, setProfileSuccess] = useState(null);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordError, setPasswordError] = useState(null);
  const [passwordSuccess, setPasswordSuccess] = useState(null);

  // Configuration states
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [newUser, setNewUser] = useState({
    username: '',
    email: '',
    password: ''
  });
  const [userError, setUserError] = useState(null);
  const [userSuccess, setUserSuccess] = useState(null);
  const [userModalLoading, setUserModalLoading] = useState(false);

  // ThingSpeak configuration
  const [thingspeakConfig, setThingspeakConfig] = useState(null);

  // Detectar rol de usuario (debe estar antes de los useEffect que lo usan)
  // Usar role del usuario o verificar username como fallback
  const isAdmin = user?.role === 'admin' || user?.username === 'admin';

  useEffect(() => {
    if (activeMenu === 'panel') {
      fetchDashboardData();
      fetchThingSpeakConfig();
    } else if (activeMenu === 'informes') {
      fetchReportsData();
    } else if (activeMenu === 'perfil') {
      fetchProfileData();
    } else if (activeMenu === 'configuracion' && isAdmin) {
      fetchUsers();
    }
  }, [timeframe, activeMenu, isAdmin]);

  useEffect(() => {
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
    if (typeof document !== 'undefined' && document.documentElement) {
      if (darkMode) {
        document.documentElement.classList.add('dark-mode');
      } else {
        document.documentElement.classList.remove('dark-mode');
      }
    }
  }, [darkMode]);

  const toggleDarkMode = (e) => {
    // Add clicked class for animation
    if (e && e.currentTarget) {
      const button = e.currentTarget;
      button.classList.add('clicked');
      setTimeout(() => {
        if (button) {
          button.classList.remove('clicked');
        }
      }, 500);
    }
    setDarkMode(!darkMode);
  };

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

  const fetchThingSpeakConfig = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/api/thingspeak/config`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      setThingspeakConfig(response.data);
    } catch (err) {
      console.error('Error fetching ThingSpeak config:', err);
      setThingspeakConfig({ hasConfig: false });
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

  // Profile functions
  const fetchProfileData = async () => {
    try {
      setProfileLoading(true);
      setProfileError(null);
      setProfileSuccess(null);
      const token = localStorage.getItem('token');
      if (!token) {
        // Fallback to localStorage
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
          const user = JSON.parse(savedUser);
          setProfileData({
            username: user.username || '',
            email: user.email || '',
            created_at: user.created_at || new Date().toISOString()
          });
        }
        setProfileLoading(false);
        return;
      }
      
      try {
        const response = await axios.get(`${API_URL}/api/user/profile`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (response.data && response.data.user) {
          setProfileData(response.data.user);
        }
      } catch (apiErr) {
        // If API fails, use localStorage as fallback
        console.warn('API error, using localStorage data:', apiErr.message);
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
          const user = JSON.parse(savedUser);
          setProfileData({
            username: user.username || '',
            email: user.email || '',
            created_at: user.created_at || new Date().toISOString()
          });
        } else {
          setProfileError('No se pudo cargar el perfil');
        }
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const user = JSON.parse(savedUser);
        setProfileData({
          username: user.username || '',
          email: user.email || '',
          created_at: user.created_at || new Date().toISOString()
        });
      } else {
        setProfileError('Error al cargar el perfil');
      }
    } finally {
      setProfileLoading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      setProfileLoading(true);
      setProfileError(null);
      setProfileSuccess(null);
      const token = localStorage.getItem('token');
      const response = await axios.put(`${API_URL}/api/user/profile`, {
        email: profileData.email
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setProfileData(response.data.user);
      setProfileSuccess('Perfil actualizado correctamente');
      // Update localStorage user
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        const user = JSON.parse(savedUser);
        user.email = response.data.user.email;
        localStorage.setItem('user', JSON.stringify(user));
      }
    } catch (err) {
      setProfileError(err.response?.data?.error || 'Error al actualizar perfil');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      setPasswordError(null);
      setPasswordSuccess(null);
      
      if (passwordData.newPassword !== passwordData.confirmPassword) {
        setPasswordError('Las contraseñas no coinciden');
        return;
      }
      
      if (passwordData.newPassword.length < 6) {
        setPasswordError('La contraseña debe tener al menos 6 caracteres');
        return;
      }
      
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/api/user/password`, {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      setPasswordSuccess('Contraseña actualizada correctamente');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (err) {
      setPasswordError(err.response?.data?.error || 'Error al cambiar contraseña');
    }
  };

  // Configuration functions
  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      setUserError(null);
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.warn('⚠️ No hay token de autenticación');
        setUsers([]);
        setUsersLoading(false);
        return;
      }
      
      const response = await axios.get(`${API_URL}/api/users`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.data && response.data.users) {
        setUsers(response.data.users);
        setUserError(null);
      } else {
        setUsers([]);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      let errorMessage = 'Error al cargar usuarios';
      
      if (!err.response) {
        // No hay respuesta del servidor (red, CORS, etc.)
        if (err.code === 'ECONNREFUSED' || err.message.includes('Network Error') || err.message.includes('ERR_CONNECTION_REFUSED')) {
          errorMessage = 'No se puede conectar al servidor. Verifica que esté corriendo en http://localhost:5000';
        } else if (err.message.includes('CORS')) {
          errorMessage = 'Error de CORS. Verifica la configuración del servidor.';
        } else {
          errorMessage = `Error de conexión: ${err.message}`;
        }
        setUserError(errorMessage);
        setUsers([]);
      } else if (err.response.status === 404) {
        errorMessage = err.response.data?.error || 'Ruta no encontrada. Verifica que el servidor esté corriendo correctamente.';
        setUserError(errorMessage);
        setUsers([]);
      } else if (err.response.status === 403) {
        setUsers([]);
        setUserError(null);
      } else if (err.response.status === 401) {
        setUsers([]);
        setUserError('Sesión expirada. Por favor, inicia sesión nuevamente.');
      } else {
        errorMessage = err.response?.data?.error || err.message || 'Error al cargar usuarios';
        setUserError(errorMessage);
        setUsers([]);
      }
    } finally {
      setUsersLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      setUserModalLoading(true);
      setUserError(null);
      setUserSuccess(null);
      
      const token = localStorage.getItem('token');
      if (!token) {
        setUserError('No hay sesión activa. Por favor, inicia sesión nuevamente.');
        setUserModalLoading(false);
        return;
      }
      
      const response = await axios.post(`${API_URL}/api/users`, newUser, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.data && response.data.success) {
        setUserSuccess('Usuario creado correctamente');
        setNewUser({ username: '', email: '', password: '' });
        setEditingUser(null);
        
        // Refresh users list
        await fetchUsers();
        
        // Close modal after a short delay
        setTimeout(() => {
          setShowUserModal(false);
          setUserSuccess(null);
        }, 1500);
      }
    } catch (err) {
      console.error('Error creating user:', err);
      let errorMessage = 'Error al crear usuario';
      if (err.response?.status === 404) {
        errorMessage = 'Ruta no encontrada. Verifica la conexión con el servidor.';
      } else if (err.response?.status === 400) {
        errorMessage = err.response?.data?.error || 'Datos inválidos';
      } else if (err.response?.status === 403) {
        errorMessage = 'No tienes permisos para crear usuarios';
      } else if (err.code === 'ECONNREFUSED' || err.message.includes('Network Error')) {
        errorMessage = 'No se puede conectar al servidor. Verifica que esté corriendo.';
      } else {
        errorMessage = err.response?.data?.error || err.message || 'Error al crear usuario';
      }
      
      setUserError(errorMessage);
    } finally {
      setUserModalLoading(false);
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      setUserModalLoading(true);
      setUserError(null);
      setUserSuccess(null);
      
      const token = localStorage.getItem('token');
      if (!token) {
        setUserError('No hay sesión activa. Por favor, inicia sesión nuevamente.');
        setUserModalLoading(false);
        return;
      }
      
      const response = await axios.put(`${API_URL}/api/users/${editingUser.id}`, {
        email: editingUser.email
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.data && response.data.success) {
        setUserSuccess('Usuario actualizado correctamente');
        
        // Refresh users list
        await fetchUsers();
        
        // Close modal after a short delay
        setTimeout(() => {
          setShowUserModal(false);
          setEditingUser(null);
          setUserSuccess(null);
        }, 1500);
      }
    } catch (err) {
      console.error('Error updating user:', err);
      const errorMessage = err.response?.data?.error || err.message || 'Error al actualizar usuario';
      setUserError(errorMessage);
    } finally {
      setUserModalLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este usuario?')) {
      return;
    }
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_URL}/api/users/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchUsers();
    } catch (err) {
      alert(err.response?.data?.error || 'Error al eliminar usuario');
    }
  };

  const openUserModal = (user = null) => {
    setUserError(null);
    setUserSuccess(null);
    if (user) {
      setEditingUser({ ...user });
      setNewUser({ username: '', email: '', password: '' });
    } else {
      setEditingUser(null);
      setNewUser({ username: '', email: '', password: '' });
    }
    setShowUserModal(true);
  };
  
  // Limpiar errores cuando se cierra el modal
  const closeUserModal = () => {
    setShowUserModal(false);
    setUserError(null);
    setUserSuccess(null);
    setEditingUser(null);
    setNewUser({ username: '', email: '', password: '' });
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (u.email && u.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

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

  const getWeekData = useMemo(() => {
    if (!dashboardData?.trends || !Array.isArray(dashboardData.trends)) return [];
    return dashboardData.trends.map((trend, index) => {
      const label = trend.label || (timeframe === '1' ? `${String(index).padStart(2, '0')}:00` : timeframe === '7' ? `Día ${index + 1}` : `Sem ${index + 1}`);
      return {
        week: label,
        current: trend.current || 0,
        previous: trend.previous || 0
      };
    });
  }, [dashboardData?.trends, timeframe]);

  // Calcular maxValue dinámicamente basado en los datos actuales
  const maxValue = useMemo(() => {
    if (getWeekData.length === 0) return 250;
    const allValues = getWeekData.flatMap(d => [d.current, d.previous]);
    const max = Math.max(...allValues);
    // Redondear hacia arriba al siguiente múltiplo de 50 para mejor visualización
    return Math.max(250, Math.ceil(max / 50) * 50);
  }, [getWeekData]);
  
  // Obtener nombre para mostrar según el usuario
  const getUserDisplayName = () => {
    if (isAdmin) return 'Rafael';
    if (user?.username === 'usuario') return 'Ana Vivian';
    return user?.username || 'Usuario';
  };

  return (
    <div className={`dashboard-container ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${darkMode ? 'dark-mode' : ''}`}>
      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">
  <img
    src="/logo-ecovista.png"
    alt="Eco Vista"
    className="sidebar-logo-img"
  />
</div>
           {!sidebarCollapsed && (
  <img
    src="/logo-ecovista-text.png"
    alt="Eco Vista"
    className="sidebar-logo-text-img"
  />
)}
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
                <div className="user-actions">
                  <button 
                    className="theme-toggle-button" 
                    onClick={toggleDarkMode}
                    title={darkMode ? 'Modo Claro' : 'Modo Oscuro'}
                  >
                    {darkMode ? (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="5"/>
                        <line x1="12" y1="1" x2="12" y2="3"/>
                        <line x1="12" y1="21" x2="12" y2="23"/>
                        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                        <line x1="1" y1="12" x2="3" y2="12"/>
                        <line x1="21" y1="12" x2="23" y2="12"/>
                        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                      </svg>
                    ) : (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                      </svg>
                    )}
                  </button>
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
            </div>
          )}
          {sidebarCollapsed && (
            <button 
              className="theme-toggle-button collapsed" 
              onClick={toggleDarkMode}
              title={darkMode ? 'Modo Claro' : 'Modo Oscuro'}
            >
              {darkMode ? (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/>
                  <line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/>
                  <line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              )}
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
                        <h1>Dashboard</h1>
                      </div>
                    </div>

                    {/* Current Consumption Cards */}
                    <div className="consumption-cards">
                      <div className="consumption-card electricity">
                        <div className="card-header">
                          <h3>Electricidad</h3>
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
                          {dashboardData.currentConsumption.electricityChange >= 0 ? '↑' : '↓'} {Math.abs(dashboardData.currentConsumption.electricityChange)}% vs ayer
                        </div>
                      </div>

                      <div className="consumption-card water">
                        <div className="card-header">
                          <h3>Agua</h3>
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
                          {dashboardData.currentConsumption.waterChange >= 0 ? '↑' : '↓'} {Math.abs(dashboardData.currentConsumption.waterChange)}% vs ayer
                        </div>
                      </div>
                    </div>

                    {/* Consumption Trends */}
                    <div className="trends-section">
                      <div className="section-header">
                        <h2>Análisis Temporal</h2>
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
                          {getWeekData.length > 0 ? (
                            getWeekData.map((week, index) => (
                              <div key={`${timeframe}-${week.week}-${index}`} className="chart-bar-group">
                                <div className="bar-label">{week.week}</div>
                                <div className="bars">
                                  <div 
                                    className="bar bar-blue" 
                                    style={{ height: `${Math.max((week.current / maxValue) * 100, 2)}%` }}
                                    title={`Actual: ${week.current}`}
                                  />
                                  <div 
                                    className="bar bar-teal" 
                                    style={{ height: `${Math.max((week.previous / maxValue) * 100, 2)}%` }}
                                    title={`Anterior: ${week.previous}`}
                                  />
                                </div>
                              </div>
                            ))
                          ) : (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#6c757d' }}>
                              Cargando datos...
                            </div>
                          )}
                        </div>
                        <div className="chart-legend">
                          <div className="legend-item">
                            <div className="legend-color blue"></div>
                            <span>Agua</span>
                          </div>
                          <div className="legend-item">
                            <div className="legend-color teal"></div>
                            <span>Electricidad</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ThingSpeak Charts */}
                    {thingspeakConfig?.hasConfig && thingspeakConfig?.channelId && (
                      <div className="thingspeak-section">
                        <div className="thingspeak-charts-grid">
                          <div className="thingspeak-chart-card">
                            <iframe
                              width="100%"
                              height="300"
                              style={{ border: 'none', borderRadius: '8px' }}
                              src={THINGSPEAK_CHART(thingspeakConfig.channelId, 1)}
                            />
                          </div>
                          <div className="thingspeak-chart-card">
                            <iframe
                              width="100%"
                              height="300"
                              style={{ border: 'none', borderRadius: '8px' }}
                              src={THINGSPEAK_CHART(thingspeakConfig.channelId, 2)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Latest Readings Table - Solo para administradores */}
                    <div className="readings-section">
                      <div className="section-header">
                        <h2>Registros</h2>
                        <button className="export-button" onClick={handleExportCSV}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                            <polyline points="7 10 12 15 17 10"/>
                            <line x1="12" y1="15" x2="12" y2="3"/>
                          </svg>
                          Exportar
                        </button>
                      </div>
                      <div className="table-container">
                        <table className="readings-table">
                          <thead>
                            <tr>
                              <th>Fecha</th>
                              <th>Hora</th>
                              <th>Electricidad (kWh)</th>
                              <th>Agua (L)</th>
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
                        <h1>Dashboard</h1>
                      </div>
                    </div>

                    {/* Resúmenes de consumo actual */}
                    <div className="consumption-cards">
                      <div className="consumption-card electricity resident-card">
                        <div className="card-header">
                          <h3>Electricidad</h3>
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
                          <h3>Agua</h3>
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
                        <h2>Análisis Temporal</h2>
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
                          {getWeekData.length > 0 ? (
                            getWeekData.map((week, index) => (
                              <div key={`${timeframe}-${week.week}-${index}`} className="chart-bar-group">
                                <div className="bar-label">{week.week}</div>
                                <div className="bars">
                                  <div 
                                    className="bar bar-blue" 
                                    style={{ height: `${Math.max((week.current / maxValue) * 100, 2)}%` }}
                                    title={`Actual: ${week.current}`}
                                  />
                                  <div 
                                    className="bar bar-teal" 
                                    style={{ height: `${Math.max((week.previous / maxValue) * 100, 2)}%` }}
                                    title={`Anterior: ${week.previous}`}
                                  />
                                </div>
                              </div>
                            ))
                          ) : (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#6c757d' }}>
                              Cargando datos...
                            </div>
                          )}
                        </div>
                        <div className="chart-legend">
                          <div className="legend-item">
                            <div className="legend-color blue"></div>
                            <span>Agua</span>
                          </div>
                          <div className="legend-item">
                            <div className="legend-color teal"></div>
                            <span>Electricidad</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ThingSpeak Charts - También para residentes */}
                    {thingspeakConfig?.hasConfig && thingspeakConfig?.channelId && (
                      <div className="thingspeak-section">
                        <div className="thingspeak-charts-grid">
                          <div className="thingspeak-chart-card">
                            <iframe
                              width="100%"
                              height="300"
                              style={{ border: 'none', borderRadius: '8px' }}
                              src={THINGSPEAK_CHART(thingspeakConfig.channelId, 1)}
                            />
                          </div>
                          <div className="thingspeak-chart-card">
                            <iframe
                              width="100%"
                              height="300"
                              style={{ border: 'none', borderRadius: '8px' }}
                              src={THINGSPEAK_CHART(thingspeakConfig.channelId, 2)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Consejos de ahorro */}
                    <div className="saving-tips-section">
                      <h2>Recomendaciones</h2>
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
                    <h1>Reportes</h1>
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
                  <label className="filters-label">Período</label>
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
                      Aplicar
                    </button>
                  </div>
                </div>

                {/* Consumption Summary Cards with Charts */}
                <div className="reports-cards">
                  <div className="report-card electricity-report">
                    <h3>Electricidad</h3>
                    <div className="report-chart">
                      <div className="report-bar-chart">
                        {reportsData.electricityWeekly && reportsData.electricityWeekly.length > 0 ? (
                          reportsData.electricityWeekly.map((value, index) => {
                            const maxChartValue = Math.max(...reportsData.electricityWeekly, 250);
                            let label = '';
                            if (period === 'monthly') {
                              const date = new Date(startDate);
                              date.setMonth(date.getMonth() + index);
                              label = date.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' });
                            } else if (period === 'weekly') {
                              label = `Semana ${index + 1}`;
                            } else {
                              const date = new Date(startDate);
                              date.setDate(date.getDate() + index);
                              label = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
                            }
                            return (
                              <div key={index} className="report-bar-group">
                                <div className="report-bar-label">{label}</div>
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
                      <div className="report-total-label">
                        {period === 'monthly' ? 'Total mensual' : period === 'weekly' ? 'Total semanal' : 'Total diario'}
                      </div>
                    </div>
                  </div>

                  <div className="report-card water-report">
                    <h3>Agua</h3>
                    <div className="report-chart">
                      <div className="report-bar-chart">
                        {reportsData.waterWeekly && reportsData.waterWeekly.length > 0 ? (
                          reportsData.waterWeekly.map((value, index) => {
                            const maxChartValue = Math.max(...reportsData.waterWeekly, 200);
                            let label = '';
                            if (period === 'monthly') {
                              const date = new Date(startDate);
                              date.setMonth(date.getMonth() + index);
                              label = date.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' });
                            } else if (period === 'weekly') {
                              label = `Semana ${index + 1}`;
                            } else {
                              const date = new Date(startDate);
                              date.setDate(date.getDate() + index);
                              label = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
                            }
                            return (
                              <div key={index} className="report-bar-group">
                                <div className="report-bar-label">{label}</div>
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
                      <div className="report-total-label">
                        {period === 'monthly' ? 'Total mensual' : period === 'weekly' ? 'Total semanal' : 'Total diario'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Detailed Data Table */}
                <div className="readings-section">
                  <div className="section-header">
                    <h2>Detalle Diario</h2>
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
 ) : activeMenu === 'perfil' ? (
    <div className="profile-section">
      <h1 className="profile-title">Configuración de perfil</h1>
      <p className="profile-subtitle">
        Administra tu información personal de tu cuenta.
      </p>

      {profileLoading && !profileData.username ? (
        <div className="loading">Cargando perfil...</div>
      ) : (
        <>
          {/* INFORMACIÓN PERSONAL */}
          <div className="profile-card profile-card-main">
            <h2>Información Personal</h2>

            {profileError && (
              <div className="error-message" style={{ marginBottom: '1rem' }}>
                {profileError}
              </div>
            )}
            {profileSuccess && (
              <div className="success-message" style={{ marginBottom: '1rem', background: 'rgba(40, 167, 69, 0.1)', color: '#28a745', padding: '0.75rem', borderRadius: '8px', border: '1px solid #28a745' }}>
                {profileSuccess}
              </div>
            )}

            <form onSubmit={handleUpdateProfile}>
              <div className="form-group">
                <label>Usuario</label>
                <input 
                  type="text" 
                  value={profileData.username || ''} 
                  disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed' }}
                />
              </div>

              <div className="form-group">
                <label>Correo electrónico</label>
                <input 
                  type="email" 
                  value={profileData.email || ''}
                  onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Fecha de registro</label>
                <input 
                  type="text" 
                  value={profileData.created_at ? new Date(profileData.created_at).toLocaleDateString('es-ES') : ''}
                  disabled
                  style={{ opacity: 0.6, cursor: 'not-allowed' }}
                />
              </div>

              <div className="button-row">
                <button 
                  type="submit" 
                  className="save-button"
                  disabled={profileLoading}
                >
                  {profileLoading ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>

          {/* SEGURIDAD */}
          <div className="profile-card profile-card-security">
            <h2>Seguridad</h2>

            <p className="security-subtitle">
              Gestiona la seguridad de tu cuenta.
            </p>

            <p className="security-text">
              <strong>Contraseña</strong><br />
              Se recomienda cambiar tu contraseña periódicamente para mantener tu cuenta segura.
            </p>

            {passwordError && (
              <div className="error-message" style={{ marginBottom: '1rem' }}>
                {passwordError}
              </div>
            )}
            {passwordSuccess && (
              <div className="success-message" style={{ marginBottom: '1rem', background: 'rgba(40, 167, 69, 0.1)', color: '#28a745', padding: '0.75rem', borderRadius: '8px', border: '1px solid #28a745' }}>
                {passwordSuccess}
              </div>
            )}

            <form onSubmit={handleChangePassword}>
              <div className="form-group">
                <label>Contraseña actual</label>
                <input 
                  type="password" 
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label>Nueva contraseña</label>
                <input 
                  type="password" 
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  required
                  minLength={6}
                />
              </div>

              <div className="form-group">
                <label>Confirmar nueva contraseña</label>
                <input 
                  type="password" 
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  required
                  minLength={6}
                />
              </div>

              <button type="submit" className="save-button">
                Cambiar contraseña
              </button>
            </form>
          </div>
        </>
      )}
    </div>
) : activeMenu === 'configuracion' ? (
  <div className="system-section">
    <h1 className="system-title">Gestión del Sistema</h1>
    <p className="system-subtitle">
      Administra usuarios y configura recomendaciones de ahorro.
    </p>

    {/* Gestión de Usuarios */}
    <div className="system-card">
      <div className="card-header">
        <h2>Gestión de Usuarios</h2>
        <div className="card-actions">
          <input 
            type="text" 
            placeholder="Buscar Usuario..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button className="btn-green" onClick={() => openUserModal()}>
            Añadir Nuevo Usuario
          </button>
        </div>
      </div>

      {userError && !showUserModal && (
        <div className="modal-message error" style={{ marginBottom: '1rem' }}>
          {userError}
        </div>
      )}
      
      {usersLoading ? (
        <div className="loading">Cargando usuarios...</div>
      ) : (
        <div className="users-table">
          <div className="users-header">
            <span>USUARIO</span>
            <span>ROL</span>
            <span>EMAIL</span>
            <span>FECHA REGISTRO</span>
            <span style={{ textAlign: 'center' }}>ACCIONES</span>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="empty-state">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ margin: '0 auto 1rem', opacity: 0.5 }}>
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
              <p style={{ margin: 0, fontSize: '1rem', fontWeight: 500 }}>
                {searchTerm ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
              </p>
              {!searchTerm && (
                <p style={{ margin: '0.5rem 0 0', fontSize: '0.85rem', opacity: 0.7 }}>
                  Haz clic en "Añadir Nuevo Usuario" para crear uno
                </p>
              )}
            </div>
          ) : (
            filteredUsers.map((user) => (
              <div key={user.id} className="users-row">
                <span className="user-name">{user.username}</span>
                <span className={`role ${(user.role === 'admin' || user.username === 'admin') ? 'administrador' : 'residente'}`}>
                  {(user.role === 'admin' || user.username === 'admin') ? 'Administrador' : 'Residente'}
                </span>
                <span>{user.email}</span>
                <span>{new Date(user.created_at).toLocaleDateString('es-ES')}</span>
                <span className="user-actions-cell">
                  <button 
                    className="btn-edit" 
                    onClick={() => openUserModal(user)}
                    title="Editar"
                  >
                    ✏️
                  </button>
                  {(user.role !== 'admin' && user.username !== 'admin') && (
                    <button 
                      className="btn-delete" 
                      onClick={() => handleDeleteUser(user.id)}
                      title="Eliminar"
                    >
                      🗑️
                    </button>
                  )}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>

    {/* Recomendaciones */}
    <div className="system-card">
      <div className="card-header">
        <h2>Recomendaciones para residentes</h2>
      </div>

      <div className="recommendations">
        <div className="rec green">
          💡 Bombillas LED
          <small>Consumen hasta un 85% menos</small>
        </div>

        <div className="rec green">
          🔌 Desconecta aparatos
          <small>Evita el consumo fantasma</small>
        </div>

        <div className="rec blue">
          🚿 Duchas más cortas
          <small>Reduce tu tiempo a 5 minutos</small>
        </div>

        <div className="rec blue">
          💧 Evitar llaves mal cerradas
          <small>Verifica que no goteen</small>
        </div>
      </div>
    </div>

    {/* Modal para crear/editar usuario */}
    {showUserModal && (
      <div className="modal-overlay" onClick={closeUserModal}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>{editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
            <button className="modal-close" onClick={closeUserModal}>×</button>
          </div>
          <form onSubmit={editingUser ? handleUpdateUser : handleCreateUser}>
            {userError && (
              <div className="modal-message error">
                {userError}
              </div>
            )}
            {userSuccess && (
              <div className="modal-message success">
                {userSuccess}
              </div>
            )}
            {!editingUser && (
              <div className="form-group">
                <label>Usuario</label>
                <input 
                  type="text" 
                  value={newUser.username}
                  onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                  required
                  disabled={userModalLoading}
                />
              </div>
            )}
            <div className="form-group">
              <label>Email</label>
              <input 
                type="email" 
                value={editingUser ? editingUser.email : newUser.email}
                onChange={(e) => editingUser 
                  ? setEditingUser({ ...editingUser, email: e.target.value })
                  : setNewUser({ ...newUser, email: e.target.value })
                }
                required
                disabled={userModalLoading}
              />
            </div>
            {!editingUser && (
              <div className="form-group">
                <label>Contraseña</label>
                <input 
                  type="password" 
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  required
                  minLength={6}
                  disabled={userModalLoading}
                />
              </div>
            )}
            <div className="modal-actions">
              <button 
                type="button" 
                className="btn-cancel" 
                onClick={closeUserModal}
                disabled={userModalLoading}
              >
                Cancelar
              </button>
              <button 
                type="submit" 
                className="btn-green"
                disabled={userModalLoading}
              >
                {userModalLoading ? 'Procesando...' : (editingUser ? 'Actualizar' : 'Crear')}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}
  </div>
) : null}
</main>
</div>
);
}

export default Dashboard;
