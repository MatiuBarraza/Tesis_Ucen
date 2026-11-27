const { Pool } = require('pg');
const path = require('path');

// Forzar recarga del .env
delete require.cache[require.resolve('dotenv')];
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });

// Leer configuración directamente de variables de entorno
// NOTA: Los valores por defecto son solo para desarrollo local
// En producción, TODAS las variables deben estar en .env
const dbHost = process.env.DB_HOST || 'localhost';
const dbPort = parseInt(process.env.DB_PORT) || 5432;
const dbName = process.env.DB_NAME || 'ecovista';
const dbUser = process.env.DB_USER || 'postgres';
const dbPassword = process.env.DB_PASSWORD || 'postgres';

// Advertencia si se usan valores por defecto en producción
if (process.env.NODE_ENV === 'production' && !process.env.DB_PASSWORD) {
  console.warn('⚠️  ADVERTENCIA: DB_PASSWORD no está configurada. Usando valor por defecto (NO SEGURO PARA PRODUCCIÓN)');
}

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
        display_name VARCHAR(100),
        avatar_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Ensure avatar column exists for existing DBs
    await query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS avatar_url TEXT
    `);

    // Ensure display_name column exists for existing DBs
    await query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS display_name VARCHAR(100)
    `);

    // Set display_name to username for existing users if null
    await query(`
      UPDATE users
      SET display_name = username
      WHERE display_name IS NULL
    `);

    // Columnas para recuperación de contraseña
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255)`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expiry TIMESTAMP`);

    // Tabla de roles (requerida para login y autorización)
    await query(`
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        permissions JSONB NOT NULL DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla usuario-rol
    await query(`
      CREATE TABLE IF NOT EXISTS user_roles (
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        role_id INTEGER REFERENCES roles(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id, role_id)
      )
    `);

    // Tabla de intentos de login
    await query(`
      CREATE TABLE IF NOT EXISTS login_attempts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        username VARCHAR(50),
        ip_address VARCHAR(45),
        success BOOLEAN DEFAULT false,
        attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabla de cuentas bloqueadas
    await query(`
      CREATE TABLE IF NOT EXISTS locked_accounts (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        locked_until TIMESTAMP NOT NULL,
        reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Índices para roles y seguridad
    await query(`CREATE INDEX IF NOT EXISTS idx_login_attempts_user_id ON login_attempts(user_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_login_attempts_attempted_at ON login_attempts(attempted_at)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_locked_accounts_locked_until ON locked_accounts(locked_until)`);

    // Roles iniciales
    await query(`
      INSERT INTO roles (name, description, permissions) VALUES
        ('admin', 'Administrador del sistema', '{"users": ["create", "read", "update", "delete"], "sensors": ["*"], "reports": ["*"], "alerts": ["*"], "system": ["*"], "dashboard": ["*"], "profile": ["read", "update"], "company": ["*"], "projections": ["*"], "benchmark": ["*"], "iot_devices": ["*"], "audit": ["*"], "carbon_footprint": ["*"], "goals": ["*"], "savings": ["*"], "tariff": ["*"], "utility_rates": ["*"]}'),
        ('resident', 'Residente/Usuario regular', '{"reports": ["read"], "profile": ["read", "update"], "dashboard": ["read"], "recommendations": ["read"], "reminders": ["read", "create", "update", "delete"]}'),
        ('viewer', 'Solo lectura', '{"reports": ["read"], "dashboard": ["read"]}')
      ON CONFLICT (name) DO UPDATE SET
        permissions = EXCLUDED.permissions,
        updated_at = CURRENT_TIMESTAMP
    `);

    // Asignar rol admin al usuario admin
    await query(`
      INSERT INTO user_roles (user_id, role_id)
      SELECT u.id, r.id FROM users u, roles r
      WHERE u.username = 'admin' AND r.name = 'admin'
      ON CONFLICT (user_id, role_id) DO NOTHING
    `);

    // Asignar rol resident a usuarios sin rol (excluyendo admin)
    await query(`
      INSERT INTO user_roles (user_id, role_id)
      SELECT u.id, r.id FROM users u, roles r
      WHERE r.name = 'resident'
      AND u.username <> 'admin'
      AND u.id NOT IN (SELECT user_id FROM user_roles)
      ON CONFLICT (user_id, role_id) DO NOTHING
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

    // Create recommendations table
    await query(`
      CREATE TABLE IF NOT EXISTS recommendations (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(200) NOT NULL,
        description TEXT NOT NULL,
        type VARCHAR(50) NOT NULL DEFAULT 'general',
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create index for recommendations
    await query(`
      CREATE INDEX IF NOT EXISTS idx_recommendations_user_id ON recommendations(user_id)
    `);
    await query(`
      CREATE INDEX IF NOT EXISTS idx_recommendations_created_at ON recommendations(created_at)
    `);

    // Tabla de configuración de empresa (Ajustes generales / Gestión de empresa)
    await query(`
      CREATE TABLE IF NOT EXISTS company_settings (
        id SERIAL PRIMARY KEY,
        empresa VARCHAR(255),
        direccion TEXT,
        telefonos VARCHAR(200),
        identificacion VARCHAR(100),
        correo_emisor_router JSONB DEFAULT '[]',
        movil_emisor_router VARCHAR(200),
        correo_reportepago JSONB DEFAULT '[]',
        zona_horaria VARCHAR(100) DEFAULT 'America/Santiago',
        email_backup VARCHAR(255),
        email_soporte VARCHAR(255),
        email_facturacion VARCHAR(255),
        validar_cedula BOOLEAN DEFAULT true,
        imagen_login VARCHAR(150) DEFAULT 'login-bg-6.jpg',
        logo_principal_url TEXT,
        logo_facturas_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await query(`
      INSERT INTO company_settings (id, empresa, direccion, telefonos, identificacion, zona_horaria, imagen_login, validar_cedula)
      SELECT 1, '', '', '', '', 'America/Santiago', 'login-bg-6.jpg', true
      WHERE NOT EXISTS (SELECT 1 FROM company_settings WHERE id = 1)
    `);

    // Tablas de sustentabilidad (módulos huella carbono, metas, tarifas, alertas)
    await query(`
      CREATE TABLE IF NOT EXISTS user_savings_goals (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL CHECK (type IN ('electricity', 'water_gray', 'both')),
        target_percent DECIMAL(5, 2) NOT NULL CHECK (target_percent > 0 AND target_percent <= 100),
        description VARCHAR(255),
        period_days INTEGER DEFAULT 30 CHECK (period_days >= 1 AND period_days <= 365),
        achieved BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_user_savings_goals_user_id ON user_savings_goals(user_id)`);

    await query(`
      CREATE TABLE IF NOT EXISTS user_badges (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        badge_type VARCHAR(80) NOT NULL,
        badge_name VARCHAR(100) NOT NULL,
        earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, badge_type)
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id)`);

    await query(`
      CREATE TABLE IF NOT EXISTS utility_rates (
        id SERIAL PRIMARY KEY,
        utility_type VARCHAR(50) NOT NULL CHECK (utility_type IN ('electricity', 'water_gray')),
        rate_value DECIMAL(12, 4) NOT NULL,
        unit VARCHAR(20) NOT NULL DEFAULT 'kWh',
        period VARCHAR(20) DEFAULT 'monthly',
        valid_from DATE,
        valid_to DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_utility_rates_type ON utility_rates(utility_type)`);

    await query(`
      CREATE TABLE IF NOT EXISTS tariff_schedules (
        id SERIAL PRIMARY KEY,
        schedule_name VARCHAR(100) NOT NULL,
        utility_type VARCHAR(50) NOT NULL DEFAULT 'electricity',
        start_hour INTEGER NOT NULL CHECK (start_hour >= 0 AND start_hour <= 23),
        end_hour INTEGER NOT NULL CHECK (end_hour >= 0 AND end_hour <= 23),
        rate_multiplier DECIMAL(5, 2) NOT NULL DEFAULT 1.0,
        zone VARCHAR(30) NOT NULL CHECK (zone IN ('valle', 'medio', 'punta')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_tariff_schedules_utility ON tariff_schedules(utility_type)`);

    await query(`
      CREATE TABLE IF NOT EXISTS alert_thresholds (
        id SERIAL PRIMARY KEY,
        sensor_id INTEGER REFERENCES sensors(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
        threshold_type VARCHAR(30) NOT NULL CHECK (threshold_type IN ('daily', 'weekly', 'monthly')),
        value_limit DECIMAL(12, 2) NOT NULL,
        unit VARCHAR(20) NOT NULL,
        is_active BOOLEAN DEFAULT true,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_alert_target CHECK (sensor_id IS NOT NULL OR user_id IS NOT NULL)
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_alert_thresholds_sensor ON alert_thresholds(sensor_id)`);
    await query(`CREATE INDEX IF NOT EXISTS idx_alert_thresholds_user ON alert_thresholds(user_id)`);

    await query(`
      CREATE TABLE IF NOT EXISTS alert_history (
        id SERIAL PRIMARY KEY,
        threshold_id INTEGER REFERENCES alert_thresholds(id) ON DELETE SET NULL,
        sensor_id INTEGER REFERENCES sensors(id) ON DELETE SET NULL,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        value_observed DECIMAL(12, 2) NOT NULL,
        limit_value DECIMAL(12, 2) NOT NULL,
        triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        acknowledged BOOLEAN DEFAULT false
      )
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_alert_history_triggered ON alert_history(triggered_at DESC)`);

    await query(`ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS applied_at TIMESTAMP`);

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

/** Bootstrap mínimo: solo cuenta admin si no existe (datos de medición vía ChirpStack). */
const seedDatabase = async () => {
  try {
    const bcrypt = require('bcryptjs');
    const existing = await query('SELECT id FROM users WHERE username = $1 LIMIT 1', ['admin']);
    if (existing.rows.length === 0) {
      const hashed = await bcrypt.hash('admin123', 10);
      await query(
        `INSERT INTO users (username, email, password, display_name)
         VALUES ($1, $2, $3, $4)`,
        ['admin', 'admin@ecovista.com', hashed, 'Administrador']
      );
      console.log('ℹ️  Bootstrap: usuario admin creado (cambie la contraseña en producción)');
    }
  } catch (error) {
    console.error('❌ Error en bootstrap de base de datos:', error);
  }
};

module.exports = {
  pool,
  query,
  initDatabase,
  seedDatabase
};

