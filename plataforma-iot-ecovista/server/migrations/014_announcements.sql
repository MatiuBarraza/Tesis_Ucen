-- Migración: Módulo Avisos / Comunicados
-- Fecha: 2025

CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER REFERENCES edificios(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  type VARCHAR(50) NOT NULL DEFAULT 'general' CHECK (type IN ('mantenimiento', 'horario', 'general', 'urgente')),
  visible_from TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  visible_until TIMESTAMP,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  pinned BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_announcements_edificio ON announcements(edificio_id);
CREATE INDEX IF NOT EXISTS idx_announcements_visible ON announcements(visible_from, visible_until);
CREATE INDEX IF NOT EXISTS idx_announcements_pinned ON announcements(pinned);
