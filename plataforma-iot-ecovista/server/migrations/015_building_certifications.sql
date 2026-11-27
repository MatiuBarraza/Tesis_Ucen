-- Migración: Certificaciones por edificio
-- Fecha: 2025

CREATE TABLE IF NOT EXISTS building_certifications (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER NOT NULL REFERENCES edificios(id) ON DELETE CASCADE,
  certification_type VARCHAR(50) NOT NULL CHECK (certification_type IN ('LEED', 'CES', 'otro')),
  level VARCHAR(50),
  valid_from DATE,
  valid_until DATE,
  document_url TEXT,
  notes TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_building_certifications_edificio ON building_certifications(edificio_id);
