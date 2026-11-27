-- Migración: Agregar campo display_name para separar nombre de usuario de nombre para mostrar
-- Fecha: 2024

-- Agregar columna display_name a la tabla users
ALTER TABLE users
ADD COLUMN IF NOT EXISTS display_name VARCHAR(100);

-- Para usuarios existentes, usar username como display_name inicialmente
UPDATE users
SET display_name = username
WHERE display_name IS NULL;

-- Hacer que display_name sea NOT NULL después de actualizar los valores existentes
ALTER TABLE users
ALTER COLUMN display_name SET NOT NULL;

-- Crear índice para búsquedas por display_name
CREATE INDEX IF NOT EXISTS idx_users_display_name ON users(display_name);
