-- Migración: Índices para optimización
-- Fecha: 2024

-- Índices compuestos para queries frecuentes
CREATE INDEX IF NOT EXISTS idx_sensor_readings_sensor_timestamp 
ON sensor_readings(sensor_id, timestamp DESC);

-- Índice para lecturas recientes (sin predicado temporal ya que NOW() no es IMMUTABLE)
-- Este índice ayudará con queries de rangos de fechas
CREATE INDEX IF NOT EXISTS idx_sensor_readings_timestamp_desc 
ON sensor_readings(timestamp DESC);

-- Índice para búsqueda de usuarios por email
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Índice para búsqueda de usuarios por username
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- Índice para reset tokens
CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users(reset_token) 
WHERE reset_token IS NOT NULL;

-- Constraints adicionales (solo si no existen)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'check_email_format'
  ) THEN
    ALTER TABLE users 
    ADD CONSTRAINT check_email_format 
    CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'check_value_positive'
  ) THEN
    ALTER TABLE sensor_readings 
    ADD CONSTRAINT check_value_positive 
    CHECK (value >= 0);
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'check_unit_not_empty'
  ) THEN
    ALTER TABLE sensors 
    ADD CONSTRAINT check_unit_not_empty 
    CHECK (LENGTH(TRIM(unit)) > 0);
  END IF;
END $$;
