const { Pool } = require('pg');
const path = require('path');

// Forzar recarga del .env
delete require.cache[require.resolve('dotenv')];
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Leer configuración directamente de variables de entorno
const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = parseInt(process.env.DB_PORT) || 5432;
const dbName = process.env.DB_NAME || 'ecovista';
const dbUser = process.env.DB_USER || 'postgres';
const dbPassword = process.env.DB_PASSWORD || 'postgres';

// Log de configuración (sin mostrar la contraseña completa)
console.log('🔧 Configuración de base de datos:', {
  host: dbHost,
  port: dbPort,
  database: dbName,
  user: dbUser,
  password: dbPassword ? `${dbPassword.substring(0, 3)}***` : 'NO CONFIGURADA'
});

const pool = new Pool({
  host: dbHost,
  port: dbPort,
  database: dbName,
  user: dbUser,
  password: dbPassword,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Test connection
pool.on('connect', () => {
  console.log('✅ Conectado a PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ Error inesperado en el pool de PostgreSQL:', err);
  process.exit(-1);
});

// Helper function to execute queries
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Query ejecutada', { text, duration, rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('Error en query:', { text, error: error.message });
    throw error;
  }
};

// Initialize database tables
const initDatabase = async () => {
  try {
    // Create users table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create sensors table
    await query(`
      CREATE TABLE IF NOT EXISTS sensors (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        type VARCHAR(50) NOT NULL,
        unit VARCHAR(20) NOT NULL,
        location VARCHAR(100) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create sensor_readings table
    await query(`
      CREATE TABLE IF NOT EXISTS sensor_readings (
        id SERIAL PRIMARY KEY,
        sensor_id INTEGER REFERENCES sensors(id) ON DELETE CASCADE,
        value DECIMAL(10, 2) NOT NULL,
        timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for better performance
    await query(`
      CREATE INDEX IF NOT EXISTS idx_sensor_readings_sensor_id 
      ON sensor_readings(sensor_id)
    `);

    await query(`
      CREATE INDEX IF NOT EXISTS idx_sensor_readings_timestamp 
      ON sensor_readings(timestamp DESC)
    `);

    console.log('✅ Tablas de base de datos inicializadas correctamente');
  } catch (error) {
    console.error('❌ Error al inicializar base de datos:', error);
    throw error;
  }
};

// Seed initial data
const seedDatabase = async () => {
  try {
    // Always ensure users exist (upsert)
    const bcrypt = require('bcryptjs');
    const adminPassword = await bcrypt.hash('admin123', 10);
    const userPassword = await bcrypt.hash('usuario123', 10);

    // Delete existing users and recreate to ensure correct passwords
    await query('DELETE FROM users WHERE username IN ($1, $2)', ['admin', 'usuario']);

    await query(
      `INSERT INTO users (username, email, password) 
       VALUES ($1, $2, $3), ($4, $5, $6)`,
      [
        'admin', 'admin@ecovista.com', adminPassword,
        'usuario', 'usuario@ecovista.com', userPassword
      ]
    );
    console.log('✅ Usuarios iniciales creados/actualizados');

    // Always ensure sensors exist (delete and recreate)
    await query('DELETE FROM sensors WHERE type IN ($1, $2)', ['electricity', 'water']);
    
    // Insert electricity and water sensors
    await query(
      `INSERT INTO sensors (name, type, unit, location) 
       VALUES ($1, $2, $3, $4), ($5, $6, $7, $8)`,
      [
        'Sensor de Electricidad', 'electricity', 'kWh', 'Sistema Principal',
        'Sensor de Agua', 'water', 'Litros', 'Sistema Principal'
      ]
    );
    console.log('✅ Sensores iniciales creados/actualizados');

    // Get sensor IDs
    const sensors = await query('SELECT id, type FROM sensors ORDER BY id');
    const electricitySensor = sensors.rows.find(s => s.type === 'electricity');
    const waterSensor = sensors.rows.find(s => s.type === 'water');

    // Check if we have enough readings (at least 100)
    const readingCheck = await query('SELECT COUNT(*) FROM sensor_readings');
    const readingCount = parseInt(readingCheck.rows[0].count);
    
    if (readingCount < 100) {
      // Delete old readings and create new ones
      await query('DELETE FROM sensor_readings');
      
      // Generate sample data for the last 30 days
      const now = new Date();
      const readings = [];

      // Generate readings for each hour of the last 30 days
      for (let day = 0; day < 30; day++) {
        const date = new Date(now);
        date.setDate(date.getDate() - day);
        
        for (let hour = 0; hour < 24; hour++) {
          const timestamp = new Date(date);
          timestamp.setHours(hour, 0, 0, 0);
          
          // Electricity: base around 1.2 kWh with some variation
          const electricityBase = 1.2;
          const electricityVariation = (Math.sin(hour * Math.PI / 12) * 0.3) + (Math.random() * 0.2 - 0.1);
          const electricityValue = Math.max(0.8, electricityBase + electricityVariation + (day * 0.01));
          
          // Water: base around 5.8 liters with some variation
          const waterBase = 5.8;
          const waterVariation = (Math.sin(hour * Math.PI / 12) * 0.5) + (Math.random() * 0.3 - 0.15);
          const waterValue = Math.max(4.5, waterBase + waterVariation - (day * 0.02));
          
          readings.push({
            sensorId: electricitySensor.id,
            value: parseFloat(electricityValue.toFixed(2)),
            timestamp: timestamp
          });
          
          readings.push({
            sensorId: waterSensor.id,
            value: parseFloat(waterValue.toFixed(2)),
            timestamp: timestamp
          });
        }
      }

      // Insert readings in batches
      console.log(`🔄 Creando ${readings.length} lecturas...`);
      for (let i = 0; i < readings.length; i += 100) {
        const batch = readings.slice(i, i + 100);
        for (const reading of batch) {
          await query(
            'INSERT INTO sensor_readings (sensor_id, value, timestamp) VALUES ($1, $2, $3)',
            [reading.sensorId, reading.value, reading.timestamp]
          );
        }
        if (i % 500 === 0 && i > 0) {
          console.log(`   Progreso: ${i}/${readings.length} lecturas insertadas`);
        }
      }
      console.log('✅ Lecturas iniciales creadas');
    } else {
      console.log(`ℹ️  Ya existen ${readingCount} lecturas en la base de datos`);
    }
  } catch (error) {
    console.error('❌ Error al poblar base de datos:', error);
    // No lanzar error, solo loguear
  }
};

module.exports = {
  pool,
  query,
  initDatabase,
  seedDatabase
};

