-- Restaurar tablas de calendar y lighting/water_alerts
-- Las migraciones originales (019_calendar.sql, 020_lighting_water.sql) referenciaban
-- la tabla edificios (eliminada en 023_global_meters_focus.sql), por lo que se recrean
-- aqui SIN esa FK para soportar el modelo global de medidores.

-- Calendario
CREATE TABLE IF NOT EXISTS building_events (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  start_at TIMESTAMP NOT NULL,
  end_at TIMESTAMP NOT NULL,
  type VARCHAR(50) DEFAULT 'evento' CHECK (type IN ('evento', 'mantenimiento', 'reunion'))
);

CREATE TABLE IF NOT EXISTS common_areas (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER,
  name VARCHAR(200) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS area_reservations (
  id SERIAL PRIMARY KEY,
  area_id INTEGER REFERENCES common_areas(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  start_at TIMESTAMP NOT NULL,
  end_at TIMESTAMP NOT NULL,
  status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled'))
);

-- Iluminacion
CREATE TABLE IF NOT EXISTS lighting_zones (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER,
  name VARCHAR(200) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS lighting_devices (
  id SERIAL PRIMARY KEY,
  zone_id INTEGER REFERENCES lighting_zones(id) ON DELETE CASCADE,
  iot_device_id INTEGER REFERENCES iot_devices(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  status VARCHAR(30) DEFAULT 'off' CHECK (status IN ('on', 'off', 'dimmed')),
  brightness INTEGER DEFAULT 100 CHECK (brightness >= 0 AND brightness <= 100)
);

-- Alertas de agua
CREATE TABLE IF NOT EXISTS water_alerts (
  id SERIAL PRIMARY KEY,
  sensor_id INTEGER REFERENCES sensors(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('fuga', 'consumo_alto', 'anomalia')),
  threshold_value DECIMAL(12, 2),
  observed_value DECIMAL(12, 2) NOT NULL,
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  acknowledged BOOLEAN DEFAULT false
);
