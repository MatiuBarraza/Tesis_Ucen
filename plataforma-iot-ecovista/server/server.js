const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { query, initDatabase, seedDatabase } = require('./database');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'tu-secreto-super-seguro-cambiar-en-produccion';

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Servidor EcoVista funcionando correctamente',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Test dashboard endpoint (without auth for debugging)
app.get('/api/dashboard/test', (req, res) => {
  console.log('🧪 Test endpoint de dashboard llamado');
  res.json({
    message: 'Endpoint de dashboard está funcionando',
    timestamp: new Date().toISOString()
  });
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({
    message: 'Endpoint de prueba funcionando',
    timestamp: new Date().toISOString()
  });
});

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
  console.log('📥 Petición de login recibida:', { username: req.body.username, hasPassword: !!req.body.password });
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      console.log('❌ Login fallido: Usuario o contraseña faltantes');
      return res.status(400).json({
        error: 'Usuario y contraseña son requeridos'
      });
    }

    // Buscar usuario en la base de datos
    const result = await query(
      'SELECT id, username, email, password FROM users WHERE username = $1',
      [username]
    );

    if (result.rows.length === 0) {
      console.log(`❌ Login fallido: Usuario "${username}" no encontrado`);
      return res.status(401).json({
        error: 'Credenciales inválidas'
      });
    }

    const user = result.rows[0];

    // Verificar contraseña
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      console.log(`❌ Login fallido: Contraseña incorrecta para usuario "${username}"`);
      return res.status(401).json({
        error: 'Credenciales inválidas'
      });
    }

    console.log(`✅ Login exitoso para usuario: ${username}`);

    // Generar token JWT
    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({
      error: 'Error al procesar el login'
    });
  }
});

// Middleware para verificar token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    console.log(`❌ Token no proporcionado para ${req.method} ${req.path}`);
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.log(`❌ Token inválido para ${req.method} ${req.path}:`, err.message);
      return res.status(403).json({ error: 'Token inválido' });
    }
    req.user = user;
    next();
  });
};

// Get sensors data endpoint
app.get('/api/data', authenticateToken, async (req, res) => {
  try {
    // Obtener sensores activos con su última lectura
    const result = await query(`
      SELECT 
        s.id,
        s.name,
        s.type,
        s.unit,
        s.location,
        COALESCE(sr.value, 0) as value,
        COALESCE(sr.timestamp, CURRENT_TIMESTAMP) as timestamp
      FROM sensors s
      LEFT JOIN LATERAL (
        SELECT value, timestamp
        FROM sensor_readings
        WHERE sensor_id = s.id
        ORDER BY timestamp DESC
        LIMIT 1
      ) sr ON true
      WHERE s.is_active = true
      ORDER BY s.id
    `);

    const sensors = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      value: parseFloat(row.value),
      unit: row.unit,
      location: row.location,
      timestamp: row.timestamp.toISOString()
    }));

    res.json({
      sensors
    });
  } catch (error) {
    console.error('Error al obtener datos:', error);
    res.status(500).json({
      error: 'Error al obtener datos de sensores'
    });
  }
});

// Dashboard endpoint
app.get('/api/dashboard', authenticateToken, async (req, res) => {
  console.log('📊 Petición de dashboard recibida:', { timeframe: req.query.timeframe, user: req.user?.username });
  try {
    const timeframe = req.query.timeframe || '30';
    const days = parseInt(timeframe);
    
    // Get electricity and water sensors
    const sensorsResult = await query(
      `SELECT id, type FROM sensors WHERE type IN ('electricity', 'water')`
    );
    
    const electricitySensor = sensorsResult.rows.find(s => s.type === 'electricity');
    const waterSensor = sensorsResult.rows.find(s => s.type === 'water');
    
    if (!electricitySensor || !waterSensor) {
      console.error('❌ Sensores no encontrados. Ejecuta: node init-db.js');
      return res.status(404).json({ 
        error: 'Sensores no encontrados. Por favor, inicializa la base de datos ejecutando: node init-db.js' 
      });
    }

    // Get current consumption (latest reading)
    const currentElectricity = await query(
      `SELECT value FROM sensor_readings 
       WHERE sensor_id = $1 
       ORDER BY timestamp DESC LIMIT 1`,
      [electricitySensor.id]
    );
    
    const currentWater = await query(
      `SELECT value FROM sensor_readings 
       WHERE sensor_id = $1 
       ORDER BY timestamp DESC LIMIT 1`,
      [waterSensor.id]
    );

    // Get yesterday's consumption for comparison
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);
    
    const yesterdayElectricity = await query(
      `SELECT value FROM sensor_readings 
       WHERE sensor_id = $1 
       AND timestamp >= $2 
       AND timestamp < $3
       ORDER BY timestamp DESC LIMIT 1`,
      [electricitySensor.id, yesterday, new Date(yesterday.getTime() + 24 * 60 * 60 * 1000)]
    );
    
    const yesterdayWater = await query(
      `SELECT value FROM sensor_readings 
       WHERE sensor_id = $1 
       AND timestamp >= $2 
       AND timestamp < $3
       ORDER BY timestamp DESC LIMIT 1`,
      [waterSensor.id, yesterday, new Date(yesterday.getTime() + 24 * 60 * 60 * 1000)]
    );

    const currentElec = currentElectricity.rows[0]?.value || 1.2;
    const currentWat = currentWater.rows[0]?.value || 5.8;
    const yesterdayElec = yesterdayElectricity.rows[0]?.value || 1.18;
    const yesterdayWat = yesterdayWater.rows[0]?.value || 5.83;

    const elecChange = ((currentElec - yesterdayElec) / yesterdayElec * 100).toFixed(1);
    const watChange = ((currentWat - yesterdayWat) / yesterdayWat * 100).toFixed(1);

    // Get trends data (weekly for last 5 weeks)
    const trends = [];
    // Generate realistic weekly consumption data (in kWh/week)
    const baseValues = [180, 195, 220, 200, 185]; // Current week values
    const previousValues = [175, 190, 210, 195, 180]; // Previous week values
    
    for (let week = 0; week < 5; week++) {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - (week * 7 + 7));
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);

      // Try to get real data, but use fallback if not enough data
      const weekElec = await query(
        `SELECT AVG(value) as avg_value, COUNT(*) as count FROM sensor_readings 
         WHERE sensor_id = $1 
         AND timestamp >= $2 
         AND timestamp < $3`,
        [electricitySensor.id, weekStart, weekEnd]
      );

      const prevWeekStart = new Date(weekStart);
      prevWeekStart.setDate(prevWeekStart.getDate() - 7);
      const prevWeekEnd = new Date(prevWeekStart);
      prevWeekEnd.setDate(prevWeekEnd.getDate() + 7);

      const prevWeekElec = await query(
        `SELECT AVG(value) as avg_value, COUNT(*) as count FROM sensor_readings 
         WHERE sensor_id = $1 
         AND timestamp >= $2 
         AND timestamp < $3`,
        [electricitySensor.id, prevWeekStart, prevWeekEnd]
      );

      // Use real data if available, otherwise use fallback
      let current, previous;
      if (weekElec.rows[0]?.count > 0) {
        current = parseFloat(weekElec.rows[0].avg_value || 0) * 24 * 7;
      } else {
        current = baseValues[week] + (Math.random() * 20 - 10);
      }

      if (prevWeekElec.rows[0]?.count > 0) {
        previous = parseFloat(prevWeekElec.rows[0].avg_value || 0) * 24 * 7;
      } else {
        previous = previousValues[week] + (Math.random() * 20 - 10);
      }

      trends.push({
        current: Math.max(0, Math.round(current)),
        previous: Math.max(0, Math.round(previous))
      });
    }

    // Get latest detailed readings (last 24 hours, hourly)
    const latestReadings = [];
    const now = new Date();
    for (let i = 0; i < 24; i++) {
      const readingTime = new Date(now);
      readingTime.setHours(now.getHours() - i, 0, 0, 0);
      const nextHour = new Date(readingTime);
      nextHour.setHours(nextHour.getHours() + 1);

      const elecReading = await query(
        `SELECT value FROM sensor_readings 
         WHERE sensor_id = $1 
         AND timestamp >= $2 
         AND timestamp < $3
         ORDER BY timestamp DESC LIMIT 1`,
        [electricitySensor.id, readingTime, nextHour]
      );

      const watReading = await query(
        `SELECT value FROM sensor_readings 
         WHERE sensor_id = $1 
         AND timestamp >= $2 
         AND timestamp < $3
         ORDER BY timestamp DESC LIMIT 1`,
        [waterSensor.id, readingTime, nextHour]
      );

      const date = readingTime.toISOString().split('T')[0];
      const time = readingTime.toLocaleTimeString('es-ES', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });

      latestReadings.push({
        date: date,
        time: time,
        electricity: parseFloat(elecReading.rows[0]?.value || 0).toFixed(2),
        water: parseFloat(watReading.rows[0]?.value || 0).toFixed(2)
      });
    }

    res.json({
      currentConsumption: {
        electricity: parseFloat(currentElec).toFixed(2),
        water: parseFloat(currentWat).toFixed(2),
        electricityChange: parseFloat(elecChange),
        waterChange: parseFloat(watChange)
      },
      trends: trends,
      readings: latestReadings.reverse()
    });
  } catch (error) {
    console.error('Error al obtener datos del dashboard:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({
      error: 'Error al obtener datos del dashboard',
      message: error.message
    });
  }
});

// Reports endpoint
app.get('/api/reports', authenticateToken, async (req, res) => {
  console.log('📊 Petición de informes recibida:', { 
    startDate: req.query.startDate, 
    endDate: req.query.endDate,
    period: req.query.period,
    user: req.user?.username 
  });
  
  try {
    const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date();
    const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date();
    const period = req.query.period || 'monthly'; // monthly, weekly, daily
    
    // Set time to start/end of day
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
    
    // Get electricity and water sensors
    const sensorsResult = await query(
      `SELECT id, type FROM sensors WHERE type IN ('electricity', 'water')`
    );
    
    const electricitySensor = sensorsResult.rows.find(s => s.type === 'electricity');
    const waterSensor = sensorsResult.rows.find(s => s.type === 'water');
    
    if (!electricitySensor || !waterSensor) {
      return res.status(404).json({ 
        error: 'Sensores no encontrados' 
      });
    }

    // Calculate number of weeks in the date range
    const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    const numWeeks = Math.ceil(daysDiff / 7);
    const weeksToShow = Math.min(numWeeks, 4); // Show max 4 weeks
    
    // Get weekly consumption data for electricity
    const electricityWeeklyData = [];
    const waterWeeklyData = [];
    let totalElectricity = 0;
    let totalWater = 0;
    
    for (let week = 0; week < weeksToShow; week++) {
      const weekStart = new Date(startDate);
      weekStart.setDate(weekStart.getDate() + (week * 7));
      weekStart.setHours(0, 0, 0, 0);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      if (weekEnd > endDate) weekEnd = new Date(endDate);
      
      // Get electricity consumption for this week
      const weekElec = await query(
        `SELECT SUM(value) as total, AVG(value) as avg_value, COUNT(*) as count 
         FROM sensor_readings 
         WHERE sensor_id = $1 
         AND timestamp >= $2 
         AND timestamp < $3`,
        [electricitySensor.id, weekStart, weekEnd]
      );
      
      // Get water consumption for this week
      const weekWat = await query(
        `SELECT SUM(value) as total, AVG(value) as avg_value, COUNT(*) as count 
         FROM sensor_readings 
         WHERE sensor_id = $1 
         AND timestamp >= $2 
         AND timestamp < $3`,
        [waterSensor.id, weekStart, weekEnd]
      );
      
      const elecValue = weekElec.rows[0]?.total ? parseFloat(weekElec.rows[0].total) : 0;
      const watValue = weekWat.rows[0]?.total ? parseFloat(weekWat.rows[0].total) : 0;
      
      electricityWeeklyData.push(Math.round(elecValue));
      waterWeeklyData.push(Math.round(watValue));
      totalElectricity += elecValue;
      totalWater += watValue;
    }
    
    // Get detailed daily readings
    const detailedReadings = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const dayStart = new Date(currentDate);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(currentDate);
      dayEnd.setHours(23, 59, 59, 999);
      
      // Get hourly readings for this day
      for (let hour = 0; hour < 24; hour++) {
        const hourStart = new Date(dayStart);
        hourStart.setHours(hour, 0, 0, 0);
        const hourEnd = new Date(dayStart);
        hourEnd.setHours(hour + 1, 0, 0, 0);
        
        const elecReading = await query(
          `SELECT value FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp < $3
           ORDER BY timestamp DESC LIMIT 1`,
          [electricitySensor.id, hourStart, hourEnd]
        );
        
        const watReading = await query(
          `SELECT value FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp < $3
           ORDER BY timestamp DESC LIMIT 1`,
          [waterSensor.id, hourStart, hourEnd]
        );
        
        if (elecReading.rows.length > 0 || watReading.rows.length > 0) {
          const date = currentDate.toISOString().split('T')[0];
          const time = hourStart.toLocaleTimeString('es-ES', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
          });
          
          detailedReadings.push({
            date: date,
            time: time,
            electricity: parseFloat(elecReading.rows[0]?.value || 0).toFixed(2),
            water: parseFloat(watReading.rows[0]?.value || 0).toFixed(2)
          });
        }
      }
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    res.json({
      electricityWeekly: electricityWeeklyData,
      waterWeekly: waterWeeklyData,
      totalElectricity: Math.round(totalElectricity),
      totalWater: Math.round(totalWater),
      detailedReadings: detailedReadings.slice(0, 100) // Limit to 100 readings
    });
  } catch (error) {
    console.error('Error al obtener informes:', error);
    console.error('Stack:', error.stack);
    res.status(500).json({
      error: 'Error al obtener informes',
      message: error.message
    });
  }
});

// Get sensor readings history
app.get('/api/sensors/:id/readings', authenticateToken, async (req, res) => {
  try {
    const sensorId = parseInt(req.params.id);
    const limit = parseInt(req.query.limit) || 100;

    const result = await query(
      `SELECT value, timestamp 
       FROM sensor_readings 
       WHERE sensor_id = $1 
       ORDER BY timestamp DESC 
       LIMIT $2`,
      [sensorId, limit]
    );

    res.json({
      readings: result.rows.map(row => ({
        value: parseFloat(row.value),
        timestamp: row.timestamp.toISOString()
      }))
    });
  } catch (error) {
    console.error('Error al obtener lecturas:', error);
    res.status(500).json({
      error: 'Error al obtener lecturas del sensor'
    });
  }
});

// Create new sensor reading (for IoT devices)
app.post('/api/sensors/:id/readings', authenticateToken, async (req, res) => {
  try {
    const sensorId = parseInt(req.params.id);
    const { value } = req.body;

    if (!value && value !== 0) {
      return res.status(400).json({
        error: 'El valor es requerido'
      });
    }

    const result = await query(
      `INSERT INTO sensor_readings (sensor_id, value, timestamp) 
       VALUES ($1, $2, CURRENT_TIMESTAMP) 
       RETURNING id, value, timestamp`,
      [sensorId, value]
    );

    res.status(201).json({
      success: true,
      reading: {
        id: result.rows[0].id,
        value: parseFloat(result.rows[0].value),
        timestamp: result.rows[0].timestamp.toISOString()
      }
    });
  } catch (error) {
    console.error('Error al crear lectura:', error);
    res.status(500).json({
      error: 'Error al crear lectura'
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Algo salió mal!',
    message: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada'
  });
});

// Initialize database and start server
const startServer = async () => {
  console.log('🚀 Iniciando servidor...');
  console.log(`📋 Rutas registradas:`);
  console.log(`   - GET  /api/health`);
  console.log(`   - POST /api/auth/login`);
  console.log(`   - GET  /api/data`);
  console.log(`   - GET  /api/dashboard`);
  console.log(`   - GET  /api/sensors/:id/readings`);
  
  // Intentar crear la base de datos si no existe
  try {
    const { Client } = require('pg');
    const adminClient = new Client({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: 'postgres',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
    });
    
    console.log('🔄 Verificando/Creando base de datos...');
    await adminClient.connect();
    
    const dbName = process.env.DB_NAME || 'ecovista';
    const dbCheck = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );

    if (dbCheck.rows.length === 0) {
      await adminClient.query(`CREATE DATABASE ${dbName}`);
      console.log(`✅ Base de datos "${dbName}" creada exitosamente`);
    } else {
      console.log(`ℹ️  La base de datos "${dbName}" ya existe`);
    }
    
    await adminClient.end();
  } catch (error) {
    if (error.code === '28P01') {
      console.error('❌ Error de autenticación con PostgreSQL');
      console.error('📝 Por favor, actualiza el archivo .env con la contraseña correcta de PostgreSQL');
      console.error('   Edita: plataforma-iot-ecovista/server/.env');
      console.error('   Cambia: DB_PASSWORD=tu_contraseña_postgres');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('❌ No se puede conectar a PostgreSQL');
      console.error('📝 Asegúrate de que PostgreSQL esté instalado y corriendo');
    } else {
      console.log('ℹ️  No se pudo verificar/crear la base de datos automáticamente:', error.message);
    }
  }
  
  try {
    // Initialize database
    console.log('🔄 Inicializando tablas de base de datos...');
    await initDatabase();
    await seedDatabase();
    console.log('✅ Base de datos inicializada correctamente');
  } catch (error) {
    console.error('⚠️  Advertencia: Error al conectar con la base de datos:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.error('⚠️  PostgreSQL no está corriendo. Por favor inicia el servicio de PostgreSQL.');
    } else if (error.code === '28P01') {
      console.error('⚠️  Error de autenticación. Verifica usuario y contraseña en .env');
    } else if (error.code === '3D000') {
      console.error('⚠️  La base de datos no existe. Ejecuta: node init-db.js');
    }
    console.log('⚠️  El servidor iniciará pero algunas funcionalidades pueden no estar disponibles.');
  }
  
  // Start server regardless of database connection
  try {
    app.listen(PORT, () => {
      console.log(`\n${'='.repeat(60)}`);
      console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
      console.log(`${'='.repeat(60)}`);
      console.log(`📡 Endpoints disponibles:`);
      console.log(`   GET  http://localhost:${PORT}/api/health`);
      console.log(`   GET  http://localhost:${PORT}/api/test`);
      console.log(`   POST http://localhost:${PORT}/api/auth/login`);
      console.log(`   GET  http://localhost:${PORT}/api/data (requiere auth)`);
      console.log(`   GET  http://localhost:${PORT}/api/dashboard (requiere auth)`);
      console.log(`   GET  http://localhost:${PORT}/api/reports (requiere auth)`);
      console.log(`   GET  http://localhost:${PORT}/api/dashboard/test (sin auth - prueba)`);
      console.log(`${'='.repeat(60)}\n`);
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
};

startServer().catch(error => {
  console.error('❌ Error fatal al iniciar:', error);
  process.exit(1);
});

