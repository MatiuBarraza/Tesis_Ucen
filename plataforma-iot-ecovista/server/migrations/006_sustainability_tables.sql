-- Migración: Módulos de Sustentabilidad - Metas, Tarifas, Alertas, Proyecciones

-- Metas de ahorro por usuario
CREATE TABLE IF NOT EXISTS user_savings_goals (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('electricity', 'water', 'both')),
  target_percent DECIMAL(5, 2) NOT NULL CHECK (target_percent > 0 AND target_percent <= 100),
  description VARCHAR(255),
  period_days INTEGER DEFAULT 30 CHECK (period_days >= 1 AND period_days <= 365),
  achieved BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_savings_goals_user_id ON user_savings_goals(user_id);

-- Insignias/logros por usuario (gamificación)
CREATE TABLE IF NOT EXISTS user_badges (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_type VARCHAR(80) NOT NULL,
  badge_name VARCHAR(100) NOT NULL,
  earned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, badge_type)
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user_id ON user_badges(user_id);

-- Tarifas de utilities (configurable por admin, para proyecciones y calendario de tarifa)
CREATE TABLE IF NOT EXISTS utility_rates (
  id SERIAL PRIMARY KEY,
  utility_type VARCHAR(50) NOT NULL CHECK (utility_type IN ('electricity', 'water')),
  rate_value DECIMAL(12, 4) NOT NULL,
  unit VARCHAR(20) NOT NULL DEFAULT 'kWh',
  period VARCHAR(20) DEFAULT 'monthly',
  valid_from DATE,
  valid_to DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_utility_rates_type ON utility_rates(utility_type);

-- Franjas horarias de tarifa (valle/medio/punta)
CREATE TABLE IF NOT EXISTS tariff_schedules (
  id SERIAL PRIMARY KEY,
  schedule_name VARCHAR(100) NOT NULL,
  utility_type VARCHAR(50) NOT NULL DEFAULT 'electricity',
  start_hour INTEGER NOT NULL CHECK (start_hour >= 0 AND start_hour <= 23),
  end_hour INTEGER NOT NULL CHECK (end_hour >= 0 AND end_hour <= 23),
  rate_multiplier DECIMAL(5, 2) NOT NULL DEFAULT 1.0,
  zone VARCHAR(30) NOT NULL CHECK (zone IN ('valle', 'medio', 'punta')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tariff_schedules_utility ON tariff_schedules(utility_type);

-- Umbrales de alerta (por sensor o usuario)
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
);

CREATE INDEX IF NOT EXISTS idx_alert_thresholds_sensor ON alert_thresholds(sensor_id);
CREATE INDEX IF NOT EXISTS idx_alert_thresholds_user ON alert_thresholds(user_id);

-- Historial de alertas disparadas
CREATE TABLE IF NOT EXISTS alert_history (
  id SERIAL PRIMARY KEY,
  threshold_id INTEGER REFERENCES alert_thresholds(id) ON DELETE SET NULL,
  sensor_id INTEGER REFERENCES sensors(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  value_observed DECIMAL(12, 2) NOT NULL,
  limit_value DECIMAL(12, 2) NOT NULL,
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  acknowledged BOOLEAN DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_alert_history_triggered ON alert_history(triggered_at DESC);

-- Aplicación de recomendaciones (para trazabilidad)
ALTER TABLE recommendations ADD COLUMN IF NOT EXISTS applied_at TIMESTAMP;
