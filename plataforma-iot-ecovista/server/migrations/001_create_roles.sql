-- Migración: Sistema de Roles y Autorización
-- Fecha: 2024

-- Tabla de roles
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de relación usuario-rol
CREATE TABLE IF NOT EXISTS user_roles (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  role_id INTEGER REFERENCES roles(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, role_id)
);

-- Tabla de intentos de login
CREATE TABLE IF NOT EXISTS login_attempts (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  username VARCHAR(50),
  ip_address VARCHAR(45),
  success BOOLEAN DEFAULT false,
  attempted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de cuentas bloqueadas
CREATE TABLE IF NOT EXISTS locked_accounts (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  locked_until TIMESTAMP NOT NULL,
  reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_login_attempts_user_id ON login_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_login_attempts_attempted_at ON login_attempts(attempted_at);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_locked_accounts_locked_until ON locked_accounts(locked_until);

-- Insertar roles iniciales
INSERT INTO roles (name, description, permissions) VALUES
  ('admin', 'Administrador del sistema', 
   '{"users": ["create", "read", "update", "delete"], "sensors": ["*"], "reports": ["*"], "alerts": ["*"], "system": ["*"]}'),
  ('resident', 'Residente/Usuario regular', 
   '{"reports": ["read"], "profile": ["read", "update"], "dashboard": ["read"]}'),
  ('viewer', 'Solo lectura', 
   '{"reports": ["read"], "dashboard": ["read"]}')
ON CONFLICT (name) DO NOTHING;

-- Agregar columna reset_token a users si no existe
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'reset_token'
  ) THEN
    ALTER TABLE users ADD COLUMN reset_token VARCHAR(255);
    ALTER TABLE users ADD COLUMN reset_token_expiry TIMESTAMP;
  END IF;
END $$;

-- Asignar rol admin al usuario admin existente
DO $$
DECLARE
  admin_user_id INTEGER;
  admin_role_id INTEGER;
BEGIN
  -- Obtener ID del usuario admin
  SELECT id INTO admin_user_id FROM users WHERE username = 'admin' LIMIT 1;
  
  -- Obtener ID del rol admin
  SELECT id INTO admin_role_id FROM roles WHERE name = 'admin' LIMIT 1;
  
  -- Asignar rol si ambos existen
  IF admin_user_id IS NOT NULL AND admin_role_id IS NOT NULL THEN
    INSERT INTO user_roles (user_id, role_id)
    VALUES (admin_user_id, admin_role_id)
    ON CONFLICT (user_id, role_id) DO NOTHING;
  END IF;
END $$;

-- Asignar rol resident a usuarios que no tengan rol
DO $$
DECLARE
  resident_role_id INTEGER;
BEGIN
  SELECT id INTO resident_role_id FROM roles WHERE name = 'resident' LIMIT 1;
  
  IF resident_role_id IS NOT NULL THEN
    INSERT INTO user_roles (user_id, role_id)
    SELECT u.id, resident_role_id
    FROM users u
    WHERE u.id NOT IN (SELECT user_id FROM user_roles)
    ON CONFLICT (user_id, role_id) DO NOTHING;
  END IF;
END $$;
