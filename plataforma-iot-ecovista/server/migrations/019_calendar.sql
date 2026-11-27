-- Migración: Calendario - Eventos y reservas
-- Fecha: 2025

CREATE TABLE IF NOT EXISTS building_events (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER NOT NULL REFERENCES edificios(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  start_at TIMESTAMP NOT NULL,
  end_at TIMESTAMP NOT NULL,
  type VARCHAR(50) DEFAULT 'evento' CHECK (type IN ('evento', 'mantenimiento', 'reunion'))
);

CREATE TABLE IF NOT EXISTS common_areas (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER NOT NULL REFERENCES edificios(id) ON DELETE CASCADE,
  name VARCHAR(200) NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS area_reservations (
  id SERIAL PRIMARY KEY,
  area_id INTEGER NOT NULL REFERENCES common_areas(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_at TIMESTAMP NOT NULL,
  end_at TIMESTAMP NOT NULL,
  status VARCHAR(30) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled'))
);
