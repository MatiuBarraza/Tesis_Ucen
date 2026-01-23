/**
 * Servidor principal EcoVista - Versión Integrada
 * Integra todos los nuevos módulos de seguridad, autenticación y estructura
 */
const express = require('express');
const bodyParser = require('body-parser');
const compression = require('compression');

// Nuevos módulos
const envConfig = require('./config/environment');
const { validateEnvironment } = envConfig;
const { helmetConfig, corsConfig } = require('./middleware/security.middleware');
const { apiLimiter, loginLimiter } = require('./middleware/rateLimiter.middleware');
const { authenticateToken, authorize, generateTokenPair } = require('./middleware/auth.middleware');
const { errorHandler, notFound, AppError } = require('./middleware/errorHandler.middleware');
const { validate, schemas, sanitize } = require('./middleware/validation.middleware');
const logger = require('./utils/logger');
const authService = require('./services/auth.service');
const { query, initDatabase, seedDatabase, pool } = require('./database');
const { runMigrations } = require('./migrations/run-migrations');

// Validar variables de entorno al iniciar
try {
  validateEnvironment();
} catch (error) {
  console.error('❌ Error en configuración:', error.message);
  process.exit(1);
}

const app = express();
const PORT = envConfig.port;

// Trust proxy para rate limiting correcto
app.set('trust proxy', 1);

// Middleware de seguridad
app.use(helmetConfig);
app.use(corsConfig);

// Compresión
app.use(compression());

// Body parser
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting general (excepto health check)
app.use('/api', (req, res, next) => {
  if (req.path === '/health') {
    return next();
  }
  apiLimiter(req, res, next);
});

// Logging middleware estructurado
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const responseTime = Date.now() - start;
    logger.logRequest(req, res, responseTime);
  });
  next();
});

// ============================================
// RUTAS PÚBLICAS
// ============================================

// Health check
app.get('/api/health', async (req, res) => {
  const health = {
    status: 'ok',
    message: 'Servidor EcoVista funcionando correctamente',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    uptime: process.uptime(),
    checks: {}
  };

  // Verificar base de datos
  try {
    await query('SELECT 1');
    health.checks.database = 'ok';
  } catch (error) {
    health.checks.database = 'error';
    health.status = 'degraded';
  }

  const statusCode = health.status === 'ok' ? 200 : 503;
  res.status(statusCode).json(health);
});

// ============================================
// RUTAS DE AUTENTICACIÓN (Nuevas)
// ============================================

// Login con nuevo servicio
app.post('/api/auth/login',
  loginLimiter,
  sanitize,
  validate(schemas.login),
  async (req, res, next) => {
    try {
      const { username, password } = req.body;
      const ipAddress = req.ip || req.connection.remoteAddress;

      const result = await authService.login(username, password, ipAddress);

      res.json({
        success: true,
        ...result,
        token: result.accessToken // Compatibilidad con cliente existente
      });
    } catch (error) {
      next(error);
    }
  }
);

// Refresh token
app.post('/api/auth/refresh',
  async (req, res, next) => {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return next(new AppError('Refresh token no proporcionado', 401));
      }

      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(refreshToken, envConfig.jwt.refreshSecret);

      // Obtener usuario completo
      const userResult = await query(
        `SELECT u.id, u.username, u.email, u.created_at,
                COALESCE(
                  (SELECT r.name FROM roles r 
                   JOIN user_roles ur ON r.id = ur.role_id 
                   WHERE ur.user_id = u.id LIMIT 1),
                  'resident'
                ) as role
         FROM users u 
         WHERE u.id = $1`,
        [decoded.id]
      );

      if (userResult.rows.length === 0) {
        return next(new AppError('Usuario no encontrado', 404));
      }

      const user = userResult.rows[0];
      const tokens = generateTokenPair(user);

      res.json({
        success: true,
        ...tokens
      });
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return next(new AppError('Refresh token expirado', 401));
      }
      if (error.name === 'JsonWebTokenError') {
        return next(new AppError('Refresh token inválido', 401));
      }
      next(error);
    }
  }
);

// Forgot password
app.post('/api/auth/forgot-password',
  sanitize,
  validate(schemas.passwordReset),
  async (req, res, next) => {
    try {
      const { email } = req.body;
      const result = await authService.requestPasswordReset(email);

      // En desarrollo, mostrar token (en producción se enviaría por email)
      if (envConfig.nodeEnv === 'development' && result.resetToken) {
        logger.warn('⚠️  MODO DESARROLLO: Token de reset expuesto', {
          email: result.user.email,
          token: result.resetToken
        });
        res.json({
          success: true,
          message: 'Email de recuperación enviado',
          resetToken: result.resetToken,
          warning: 'Este token solo se muestra en desarrollo'
        });
      } else {
        res.json({
          success: true,
          message: 'Si el email existe, se enviará un enlace de recuperación'
        });
      }
    } catch (error) {
      next(error);
    }
  }
);

// Reset password
app.post('/api/auth/reset-password',
  sanitize,
  validate(schemas.passwordResetConfirm),
  async (req, res, next) => {
    try {
      const { token, newPassword } = req.body;
      await authService.resetPassword(token, newPassword);

      res.json({
        success: true,
        message: 'Contraseña actualizada correctamente'
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// RUTAS PROTEGIDAS
// ============================================

// Get sensors data
app.get('/api/data', authenticateToken, async (req, res, next) => {
  try {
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

    res.json({ sensors });
  } catch (error) {
    next(error);
  }
});

// Dashboard endpoint
app.get('/api/dashboard', authenticateToken, async (req, res, next) => {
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
      return next(new AppError('Sensores no encontrados. Por favor, inicializa la base de datos.', 404));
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

    // Calculate date range based on timeframe
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    // Get trends data based on timeframe
    const trends = [];
    if (days === 1) {
      // For 1 day: show hourly data for today
      for (let hour = 0; hour < 24; hour++) {
        const hourStart = new Date(now);
        hourStart.setHours(hour, 0, 0, 0);
        const hourEnd = new Date(hourStart);
        hourEnd.setHours(hour + 1, 0, 0, 0);

        const hourElec = await query(
          `SELECT AVG(value) as avg_value, COUNT(*) as count FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp < $3`,
          [electricitySensor.id, hourStart, hourEnd]
        );

        const prevHourStart = new Date(hourStart);
        prevHourStart.setDate(prevHourStart.getDate() - 1);
        const prevHourEnd = new Date(prevHourStart);
        prevHourEnd.setHours(prevHourEnd.getHours() + 1);

        const prevHourElec = await query(
          `SELECT AVG(value) as avg_value, COUNT(*) as count FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp < $3`,
          [electricitySensor.id, prevHourStart, prevHourEnd]
        );

        const current = hourElec.rows[0]?.count > 0 
          ? parseFloat(hourElec.rows[0].avg_value || 0) 
          : 0;
        const previous = prevHourElec.rows[0]?.count > 0 
          ? parseFloat(prevHourElec.rows[0].avg_value || 0) 
          : 0;

        trends.push({
          current: Math.max(0, Math.round(current * 100) / 100),
          previous: Math.max(0, Math.round(previous * 100) / 100),
          label: `${String(hour).padStart(2, '0')}:00`
        });
      }
    } else if (days === 7) {
      // For 7 days: show daily data
      for (let day = 0; day < 7; day++) {
        const dayStart = new Date(now);
        dayStart.setDate(dayStart.getDate() - day);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dayStart);
        dayEnd.setHours(23, 59, 59, 999);

        const dayElec = await query(
          `SELECT AVG(value) as avg_value, COUNT(*) as count FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp <= $3`,
          [electricitySensor.id, dayStart, dayEnd]
        );

        const prevDayStart = new Date(dayStart);
        prevDayStart.setDate(prevDayStart.getDate() - 7);
        const prevDayEnd = new Date(prevDayStart);
        prevDayEnd.setHours(23, 59, 59, 999);

        const prevDayElec = await query(
          `SELECT AVG(value) as avg_value, COUNT(*) as count FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp <= $3`,
          [electricitySensor.id, prevDayStart, prevDayEnd]
        );

        const current = dayElec.rows[0]?.count > 0 
          ? parseFloat(dayElec.rows[0].avg_value || 0) * 24 
          : 0;
        const previous = prevDayElec.rows[0]?.count > 0 
          ? parseFloat(prevDayElec.rows[0].avg_value || 0) * 24 
          : 0;

        const dayName = dayStart.toLocaleDateString('es-ES', { 
          weekday: 'short',
          day: 'numeric',
          month: 'short'
        });
        trends.unshift({
          current: Math.max(0, Math.round(current)),
          previous: Math.max(0, Math.round(previous)),
          label: dayName
        });
      }
    } else {
      // For 30 days: show weekly data (last 5 weeks)
      for (let week = 0; week < 5; week++) {
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - (week * 7 + 7));
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);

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

        const current = weekElec.rows[0]?.count > 0 
          ? parseFloat(weekElec.rows[0].avg_value || 0) * 24 * 7 
          : 0;
        const previous = prevWeekElec.rows[0]?.count > 0 
          ? parseFloat(prevWeekElec.rows[0].avg_value || 0) * 24 * 7 
          : 0;

        const weekStartDate = new Date(weekStart);
        const weekEndDate = new Date(weekStart);
        weekEndDate.setDate(weekEndDate.getDate() + 6);
        
        const weekLabel = weekStartDate.toLocaleDateString('es-ES', { 
          day: 'numeric', 
          month: 'short' 
        }) + ' - ' + weekEndDate.toLocaleDateString('es-ES', { 
          day: 'numeric', 
          month: 'short' 
        });
        
        trends.unshift({
          current: Math.max(0, Math.round(current)),
          previous: Math.max(0, Math.round(previous)),
          label: weekLabel
        });
      }
      if (days === 1) {
        trends.reverse();
      }
    }

    // Get latest detailed readings based on timeframe
    const latestReadings = [];
    if (days === 1) {
      for (let i = 23; i >= 0; i--) {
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
    } else {
      for (let day = days - 1; day >= 0; day--) {
        const dayStart = new Date(now);
        dayStart.setDate(dayStart.getDate() - day);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dayStart);
        dayEnd.setHours(23, 59, 59, 999);

        const elecReading = await query(
          `SELECT AVG(value) as avg_value FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp <= $3`,
          [electricitySensor.id, dayStart, dayEnd]
        );

        const watReading = await query(
          `SELECT AVG(value) as avg_value FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp <= $3`,
          [waterSensor.id, dayStart, dayEnd]
        );

        const date = dayStart.toISOString().split('T')[0];
        const dayName = dayStart.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });

        latestReadings.push({
          date: date,
          time: dayName,
          electricity: parseFloat(elecReading.rows[0]?.avg_value || 0).toFixed(2),
          water: parseFloat(watReading.rows[0]?.avg_value || 0).toFixed(2)
        });
      }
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
    next(error);
  }
});

// Reports endpoint (mantener lógica original pero con nuevo manejo de errores)
app.get('/api/reports', authenticateToken, async (req, res, next) => {
  try {
    const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date();
    const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date();
    const period = req.query.period || 'monthly';
    
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(23, 59, 59, 999);
    
    const sensorsResult = await query(
      `SELECT id, type FROM sensors WHERE type IN ('electricity', 'water')`
    );
    
    const electricitySensor = sensorsResult.rows.find(s => s.type === 'electricity');
    const waterSensor = sensorsResult.rows.find(s => s.type === 'water');
    
    if (!electricitySensor || !waterSensor) {
      return next(new AppError('Sensores no encontrados', 404));
    }

    const electricityData = [];
    const waterData = [];
    let totalElectricity = 0;
    let totalWater = 0;
    
    if (period === 'monthly') {
      const currentDate = new Date(startDate);
      while (currentDate <= endDate) {
        const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59, 999);
        
        if (monthStart < startDate) monthStart.setTime(startDate.getTime());
        if (monthEnd > endDate) monthEnd.setTime(endDate.getTime());
        
        const monthElec = await query(
          `SELECT SUM(value) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
          [electricitySensor.id, monthStart, monthEnd]
        );
        
        const monthWat = await query(
          `SELECT SUM(value) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
          [waterSensor.id, monthStart, monthEnd]
        );
        
        const elecValue = monthElec.rows[0]?.total ? parseFloat(monthElec.rows[0].total) : 0;
        const watValue = monthWat.rows[0]?.total ? parseFloat(monthWat.rows[0].total) : 0;
        
        electricityData.push(Math.round(elecValue));
        waterData.push(Math.round(watValue));
        totalElectricity += elecValue;
        totalWater += watValue;
        
        currentDate.setMonth(currentDate.getMonth() + 1);
      }
    } else if (period === 'weekly') {
      const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
      const numWeeks = Math.ceil(daysDiff / 7);
      const weeksToShow = Math.min(numWeeks, 12);
      
      for (let week = 0; week < weeksToShow; week++) {
        const weekStart = new Date(startDate);
        weekStart.setDate(weekStart.getDate() + (week * 7));
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);
        if (weekEnd > endDate) weekEnd.setTime(endDate.getTime());
        
        const weekElec = await query(
          `SELECT SUM(value) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
          [electricitySensor.id, weekStart, weekEnd]
        );
        
        const weekWat = await query(
          `SELECT SUM(value) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
          [waterSensor.id, weekStart, weekEnd]
        );
        
        const elecValue = weekElec.rows[0]?.total ? parseFloat(weekElec.rows[0].total) : 0;
        const watValue = weekWat.rows[0]?.total ? parseFloat(weekWat.rows[0].total) : 0;
        
        electricityData.push(Math.round(elecValue));
        waterData.push(Math.round(watValue));
        totalElectricity += elecValue;
        totalWater += watValue;
      }
    } else {
      const currentDate = new Date(startDate);
      while (currentDate <= endDate) {
        const dayStart = new Date(currentDate);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(currentDate);
        dayEnd.setHours(23, 59, 59, 999);
        
        const dayElec = await query(
          `SELECT SUM(value) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
          [electricitySensor.id, dayStart, dayEnd]
        );
        
        const dayWat = await query(
          `SELECT SUM(value) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
          [waterSensor.id, dayStart, dayEnd]
        );
        
        const elecValue = dayElec.rows[0]?.total ? parseFloat(dayElec.rows[0].total) : 0;
        const watValue = dayWat.rows[0]?.total ? parseFloat(dayWat.rows[0].total) : 0;
        
        electricityData.push(Math.round(elecValue));
        waterData.push(Math.round(watValue));
        totalElectricity += elecValue;
        totalWater += watValue;
        
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }
    
    const detailedReadings = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const dayStart = new Date(currentDate);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(currentDate);
      dayEnd.setHours(23, 59, 59, 999);
      
      for (let hour = 0; hour < 24; hour++) {
        const hourStart = new Date(dayStart);
        hourStart.setHours(hour, 0, 0, 0);
        const hourEnd = new Date(dayStart);
        hourEnd.setHours(hour + 1, 0, 0, 0);
        
        const elecReading = await query(
          `SELECT value FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3
           ORDER BY timestamp DESC LIMIT 1`,
          [electricitySensor.id, hourStart, hourEnd]
        );
        
        const watReading = await query(
          `SELECT value FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3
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
      electricityWeekly: electricityData,
      waterWeekly: waterData,
      totalElectricity: Math.round(totalElectricity),
      totalWater: Math.round(totalWater),
      detailedReadings: detailedReadings.slice(0, 100),
      period: period
    });
  } catch (error) {
    next(error);
  }
});

// Get sensor readings history
app.get('/api/sensors/:id/readings', authenticateToken, async (req, res, next) => {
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
    next(error);
  }
});

// Get ThingSpeak configuration
app.get('/api/thingspeak/config', authenticateToken, async (req, res, next) => {
  try {
    const fs = require('fs');
    const path = require('path');
    
    const configPath = path.join(__dirname, '..', 'thingspeak_config.json');
    
    try {
      const configData = fs.readFileSync(configPath, 'utf8');
      const config = JSON.parse(configData);
      
      res.json({
        channelId: config.thingspeak?.channel_id || '',
        hasConfig: !!(config.thingspeak?.channel_id && config.thingspeak?.write_api_key),
        fieldMapping: config.thingspeak?.field_mapping || {
          electricity: 'field1',
          water: 'field2'
        },
        fieldNames: config.thingspeak?.field_names || {
          field1: 'Consumo Electricidad (kWh)',
          field2: 'Consumo Agua (Litros)'
        }
      });
    } catch (error) {
      res.json({
        channelId: '',
        hasConfig: false,
        fieldMapping: {
          electricity: 'field1',
          water: 'field2'
        },
        fieldNames: {
          field1: 'Consumo Electricidad (kWh)',
          field2: 'Consumo Agua (Litros)'
        }
      });
    }
  } catch (error) {
    next(error);
  }
});

// Create new sensor reading
app.post('/api/sensors/:id/readings', 
  authenticateToken, 
  sanitize,
  validate(schemas.sensorReading),
  async (req, res, next) => {
    try {
      const sensorId = parseInt(req.params.id);
      const { value } = req.body;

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
      next(error);
    }
  }
);

// ============================================
// RUTAS DE USUARIO
// ============================================

// Get user profile
app.get('/api/user/profile', authenticateToken, async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, username, email, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    
    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }
    
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

// Update user profile
app.put('/api/user/profile', 
  authenticateToken,
  sanitize,
  validate(schemas.updateUser),
  async (req, res, next) => {
    try {
      const { email } = req.body;
      
      const result = await query(
        'UPDATE users SET email = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, username, email',
        [email, req.user.id]
      );
      
      if (result.rows.length === 0) {
        return next(new AppError('Usuario no encontrado', 404));
      }
      
      res.json({ success: true, user: result.rows[0] });
    } catch (error) {
      if (error.code === '23505') {
        return next(new AppError('El correo electrónico ya está en uso', 400));
      }
      next(error);
    }
  }
);

// Change password
app.put('/api/user/password', 
  authenticateToken,
  sanitize,
  validate(schemas.changePassword),
  async (req, res, next) => {
    try {
      const { currentPassword, newPassword } = req.body;
      await authService.changePassword(req.user.id, currentPassword, newPassword);
      res.json({ success: true, message: 'Contraseña actualizada correctamente' });
    } catch (error) {
      next(error);
    }
  }
);

// ============================================
// RUTAS DE ADMINISTRACIÓN (Solo admin)
// ============================================

// Get all users (admin only)
app.get('/api/users', authenticateToken, authorize('admin'), async (req, res, next) => {
  try {
    const result = await query(
      `SELECT u.id, u.username, u.email, u.created_at,
              COALESCE(
                (SELECT r.name FROM roles r 
                 JOIN user_roles ur ON r.id = ur.role_id 
                 WHERE ur.user_id = u.id LIMIT 1),
                'resident'
              ) as role
       FROM users u 
       ORDER BY u.created_at DESC`
    );
    
    res.json({ users: result.rows });
  } catch (error) {
    next(error);
  }
});

// Create user (admin only)
app.post('/api/users', 
  authenticateToken, 
  authorize('admin'),
  sanitize,
  validate(schemas.createUser),
  async (req, res, next) => {
    try {
      const { username, email, password } = req.body;
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const result = await query(
        'INSERT INTO users (username, email, password) VALUES ($1, $2, $3) RETURNING id, username, email, created_at',
        [username, email, hashedPassword]
      );
      
      // Asignar rol resident por defecto
      const residentRole = await query('SELECT id FROM roles WHERE name = $1', ['resident']);
      if (residentRole.rows.length > 0) {
        await query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [result.rows[0].id, residentRole.rows[0].id]
        );
      }
      
      res.status(201).json({ success: true, user: result.rows[0] });
    } catch (error) {
      if (error.code === '23505') {
        return next(new AppError('El usuario o correo ya existe', 400));
      }
      next(error);
    }
  }
);

// Update user (admin only)
app.put('/api/users/:id', 
  authenticateToken, 
  authorize('admin'),
  sanitize,
  validate(schemas.updateUser),
  async (req, res, next) => {
    try {
      const { email } = req.body;
      const userId = parseInt(req.params.id);
      
      const result = await query(
        'UPDATE users SET email = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, username, email, created_at',
        [email, userId]
      );
      
      if (result.rows.length === 0) {
        return next(new AppError('Usuario no encontrado', 404));
      }
      
      res.json({ success: true, user: result.rows[0] });
    } catch (error) {
      if (error.code === '23505') {
        return next(new AppError('El correo electrónico ya está en uso', 400));
      }
      next(error);
    }
  }
);

// Delete user (admin only)
app.delete('/api/users/:id', authenticateToken, authorize('admin'), async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);
    
    if (userId === req.user.id) {
      return next(new AppError('No puedes eliminar tu propio usuario', 400));
    }
    
    const result = await query('DELETE FROM users WHERE id = $1 RETURNING id', [userId]);
    
    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }
    
    res.json({ success: true, message: 'Usuario eliminado correctamente' });
  } catch (error) {
    next(error);
  }
});

// ============================================
// MANEJO DE ERRORES Y 404
// ============================================

// 404 handler
app.use(notFound);

// Error handler (debe ser el último)
app.use(errorHandler);

// ============================================
// INICIALIZACIÓN DEL SERVIDOR
// ============================================

const startServer = async () => {
  logger.info('🚀 Iniciando servidor EcoVista...');
  
  // Intentar crear la base de datos si no existe
  try {
    const { Client } = require('pg');
    const adminClient = new Client({
      host: envConfig.database.host,
      port: envConfig.database.port,
      database: 'postgres',
      user: envConfig.database.user,
      password: envConfig.database.password,
    });
    
    logger.info('🔄 Verificando/Creando base de datos...');
    await adminClient.connect();
    
    const dbCheck = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [envConfig.database.name]
    );

    if (dbCheck.rows.length === 0) {
      await adminClient.query(`CREATE DATABASE ${envConfig.database.name}`);
      logger.info(`✅ Base de datos "${envConfig.database.name}" creada exitosamente`);
    } else {
      logger.info(`ℹ️  La base de datos "${envConfig.database.name}" ya existe`);
    }
    
    await adminClient.end();
  } catch (error) {
    if (error.code === '28P01') {
      logger.error('❌ Error de autenticación con PostgreSQL');
      logger.error('📝 Por favor, actualiza el archivo .env con la contraseña correcta');
    } else if (error.code === 'ECONNREFUSED') {
      logger.error('❌ No se puede conectar a PostgreSQL');
      logger.error('📝 Asegúrate de que PostgreSQL esté instalado y corriendo');
    } else {
      logger.warn('ℹ️  No se pudo verificar/crear la base de datos automáticamente:', error.message);
    }
  }
  
  try {
    // Initialize database
    logger.info('🔄 Inicializando tablas de base de datos...');
    await initDatabase();
    await seedDatabase();
    logger.info('✅ Base de datos inicializada correctamente');

    // Ejecutar migraciones
    logger.info('🔄 Ejecutando migraciones...');
    await runMigrations();
    logger.info('✅ Migraciones ejecutadas');
    
    // Asegurar que el usuario admin tenga el rol admin
    try {
      const adminUser = await query('SELECT id FROM users WHERE username = $1', ['admin']);
      const adminRole = await query('SELECT id FROM roles WHERE name = $1', ['admin']);
      
      if (adminUser.rows.length > 0 && adminRole.rows.length > 0) {
        await query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT (user_id, role_id) DO NOTHING',
          [adminUser.rows[0].id, adminRole.rows[0].id]
        );
        logger.info('✅ Rol admin verificado/asignado al usuario admin');
      }
    } catch (error) {
      logger.warn('⚠️  Advertencia al verificar rol admin:', error.message);
    }
  } catch (error) {
    logger.error('⚠️  Advertencia: Error al conectar con la base de datos:', error.message);
    if (error.code === 'ECONNREFUSED') {
      logger.error('⚠️  PostgreSQL no está corriendo. Por favor inicia el servicio.');
    } else if (error.code === '28P01') {
      logger.error('⚠️  Error de autenticación. Verifica usuario y contraseña en .env');
    } else if (error.code === '3D000') {
      logger.error('⚠️  La base de datos no existe.');
    }
    logger.warn('⚠️  El servidor iniciará pero algunas funcionalidades pueden no estar disponibles.');
  }
  
  // Start server
  try {
    app.listen(PORT, () => {
      logger.info(`\n${'='.repeat(60)}`);
      logger.info(`✅ Servidor corriendo en http://localhost:${PORT}`);
      logger.info(`${'='.repeat(60)}`);
      logger.info(`📡 Ambiente: ${envConfig.nodeEnv}`);
      logger.info(`📋 Endpoints principales:`);
      logger.info(`   GET  http://localhost:${PORT}/api/health`);
      logger.info(`   POST http://localhost:${PORT}/api/auth/login`);
      logger.info(`   POST http://localhost:${PORT}/api/auth/refresh`);
      logger.info(`   POST http://localhost:${PORT}/api/auth/forgot-password`);
      logger.info(`   POST http://localhost:${PORT}/api/auth/reset-password`);
      logger.info(`   GET  http://localhost:${PORT}/api/dashboard (requiere auth)`);
      logger.info(`   GET  http://localhost:${PORT}/api/users (requiere auth - admin)`);
      logger.info(`${'='.repeat(60)}\n`);
    });
  } catch (error) {
    logger.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
};

// Manejar errores no capturados
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Iniciar servidor
startServer().catch(error => {
  logger.error('❌ Error fatal al iniciar:', error);
  process.exit(1);
});
