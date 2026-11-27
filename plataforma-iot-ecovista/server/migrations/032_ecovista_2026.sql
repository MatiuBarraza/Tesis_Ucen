-- EcoVista 2026: indexes, materialized views, soft deletes, alert rules, layouts, 2FA, API keys

-- Soft deletes
ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
ALTER TABLE sensors ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Optimized indexes for dashboard queries
CREATE INDEX IF NOT EXISTS idx_sensor_readings_sensor_timestamp
  ON sensor_readings (sensor_id, timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_sensor_readings_timestamp
  ON sensor_readings (timestamp DESC);

-- Materialized view for daily consumption
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_daily_consumption AS
SELECT
  DATE(sr.timestamp) AS day,
  s.id AS sensor_id,
  s.type AS sensor_type,
  s.name AS sensor_name,
  SUM(sr.value) AS total_value,
  COUNT(*) AS reading_count
FROM sensor_readings sr
JOIN sensors s ON s.id = sr.sensor_id
WHERE s.deleted_at IS NULL
GROUP BY DATE(sr.timestamp), s.id, s.type, s.name
WITH NO DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_daily_consumption_day_sensor
  ON mv_daily_consumption (day, sensor_id);

-- User alert rules (multi-channel)
CREATE TABLE IF NOT EXISTS user_alert_rules (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  sensor_id INTEGER REFERENCES sensors(id) ON DELETE SET NULL,
  rule_type VARCHAR(50) NOT NULL DEFAULT 'threshold',
  threshold_value NUMERIC,
  channels JSONB NOT NULL DEFAULT '["email"]',
  webhook_url TEXT,
  slack_webhook TEXT,
  discord_webhook TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Alert dispatch log
CREATE TABLE IF NOT EXISTS alert_dispatch_log (
  id SERIAL PRIMARY KEY,
  alert_type VARCHAR(50),
  alert_id INTEGER,
  channels JSONB,
  results JSONB,
  dispatched_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Water alerts escalation
ALTER TABLE water_alerts ADD COLUMN IF NOT EXISTS escalated_at TIMESTAMPTZ;
ALTER TABLE water_alerts ADD COLUMN IF NOT EXISTS assigned_user_id INTEGER REFERENCES users(id);

-- User dashboard layouts
CREATE TABLE IF NOT EXISTS user_dashboard_layouts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  layout_key VARCHAR(80) NOT NULL DEFAULT 'default',
  layout_json JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, layout_key)
);

-- TOTP 2FA
CREATE TABLE IF NOT EXISTS user_totp (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  secret VARCHAR(64) NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT false,
  backup_codes JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- API keys for integrations
CREATE TABLE IF NOT EXISTS api_keys (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  key_hash VARCHAR(128) NOT NULL UNIQUE,
  key_prefix VARCHAR(12) NOT NULL,
  scopes JSONB NOT NULL DEFAULT '["read"]',
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ
);

-- Comments on alerts/reports
CREATE TABLE IF NOT EXISTS resource_comments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resource_type VARCHAR(50) NOT NULL,
  resource_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  mentions JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Webhooks outbound
CREATE TABLE IF NOT EXISTS webhooks (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  events JSONB NOT NULL DEFAULT '["alert:new","reading:new"]',
  secret VARCHAR(64),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tenant scoping (lite multi-tenant)
ALTER TABLE company_settings ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) DEFAULT 'default';
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'edificios'
  ) THEN
    ALTER TABLE edificios ADD COLUMN IF NOT EXISTS tenant_id VARCHAR(64) DEFAULT 'default';
  END IF;
END $$;

-- Scheduled reports
CREATE TABLE IF NOT EXISTS scheduled_reports (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL,
  report_type VARCHAR(50) NOT NULL DEFAULT 'consumption',
  schedule_cron VARCHAR(50) NOT NULL DEFAULT '0 8 * * 1',
  format VARCHAR(10) NOT NULL DEFAULT 'pdf',
  email_to TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_run_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Notification preferences
CREATE TABLE IF NOT EXISTS user_notification_prefs (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  push_enabled BOOLEAN NOT NULL DEFAULT false,
  webhook_enabled BOOLEAN NOT NULL DEFAULT false,
  prefs_json JSONB NOT NULL DEFAULT '{}'
);

REFRESH MATERIALIZED VIEW mv_daily_consumption;
