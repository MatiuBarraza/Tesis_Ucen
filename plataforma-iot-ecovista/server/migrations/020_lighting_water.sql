-- Migración: Iluminación y Monitoreo de agua
-- Fecha: 2025

CREATE TABLE IF NOT EXISTS lighting_zones (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER NOT NULL REFERENCES edificios(id) ON DELETE CASCADE,
  name VARCHAR(200) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS lighting_devices (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER NOT NULL REFERENCES lighting_zones(id) ON DELETE CASCADE,
  iot_device_id INTEGER REFERENCES iot_devices(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  status VARCHAR(30) DEFAULT 'off' CHECK (status IN ('on', 'off', 'dimmed')),
  brightness INTEGER DEFAULT 100 CHECK (brightness >= 0 AND brightness <= 100)
);

CREATE TABLE IF NOT EXISTS water_alerts (
  id SERIAL PRIMARY KEY,
  sensor_id INTEGER REFERENCES sensors(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('fuga', 'consumo_alto', 'anomalia')),
  threshold_value DECIMAL(12, 2),
  observed_value DECIMAL(12, 2) NOT NULL,
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  acknowledged BOOLEAN DEFAULT false
);
