-- Migración: Visibilidad de módulos en el menú (Avisos, Soporte)
-- Permite al admin activar/desactivar la visualización de módulos en el sidebar

CREATE TABLE IF NOT EXISTS module_visibility (
  module_key VARCHAR(50) PRIMARY KEY,
  visible BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insertar valores por defecto (visibles)
INSERT INTO module_visibility (module_key, visible)
VALUES ('avisos', true), ('soporte', true)
ON CONFLICT (module_key) DO NOTHING;
