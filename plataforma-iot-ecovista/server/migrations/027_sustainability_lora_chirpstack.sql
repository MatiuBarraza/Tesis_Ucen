-- Sustentabilidad ampliada, métricas diarias, telemetría LoRa y columnas ChirpStack

-- Columnas en sensores (ChirpStack / LoRa)
ALTER TABLE sensors ADD COLUMN IF NOT EXISTS dev_eui VARCHAR(16);
ALTER TABLE sensors ADD COLUMN IF NOT EXISTS chirpstack_application_id VARCHAR(64);
ALTER TABLE sensors ADD COLUMN IF NOT EXISTS lora_f_port INTEGER;
ALTER TABLE sensors ADD COLUMN IF NOT EXISTS lora_last_rssi INTEGER;
ALTER TABLE sensors ADD COLUMN IF NOT EXISTS lora_last_snr NUMERIC(6,2);
ALTER TABLE sensors ADD COLUMN IF NOT EXISTS lora_last_seen_at TIMESTAMPTZ;

DROP INDEX IF EXISTS idx_sensors_dev_eui;
CREATE UNIQUE INDEX IF NOT EXISTS idx_sensors_dev_eui_type
  ON sensors(UPPER(dev_eui), type) WHERE dev_eui IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_sensor_readings_sensor_timestamp
  ON sensor_readings(sensor_id, timestamp DESC);

-- Eventos de uplink (auditoría y salud de red)
CREATE TABLE IF NOT EXISTS lora_uplink_events (
  id BIGSERIAL PRIMARY KEY,
  sensor_id INTEGER REFERENCES sensors(id) ON DELETE SET NULL,
  dev_eui VARCHAR(16) NOT NULL,
  f_cnt BIGINT,
  rssi INTEGER,
  snr NUMERIC(6,2),
  raw_payload_base64 TEXT,
  decoded JSONB,
  received_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_lora_uplink_dev_eui ON lora_uplink_events(UPPER(dev_eui), received_at DESC);
CREATE INDEX IF NOT EXISTS idx_lora_uplink_sensor ON lora_uplink_events(sensor_id, received_at DESC);

-- Metas anuales de sitio (reporte a gerencia)
CREATE TABLE IF NOT EXISTS site_sustainability_targets (
  id SERIAL PRIMARY KEY,
  year INTEGER NOT NULL UNIQUE,
  target_co2e_kg_per_year NUMERIC(14,2),
  baseline_electricity_kwh_per_year NUMERIC(14,2),
  notes TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Agregados diarios (precálculo opcional; el API puede calcular sobre sensor_readings)
CREATE TABLE IF NOT EXISTS sustainability_daily (
  day DATE NOT NULL,
  total_kwh NUMERIC(20,4) NOT NULL DEFAULT 0,
  total_water_liters NUMERIC(20,4) NOT NULL DEFAULT 0,
  co2e_kg NUMERIC(20,4) NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (day)
);

CREATE INDEX IF NOT EXISTS idx_sustainability_daily_day ON sustainability_daily(day DESC);
