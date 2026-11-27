-- Migración: Módulo Residentes - Edificios, Departamentos, Envíos de Recomendación
-- Integrado con usuarios y roles existentes

-- Tabla edificios
CREATE TABLE IF NOT EXISTS edificios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(200) NOT NULL,
  direccion TEXT,
  pisos INTEGER NOT NULL DEFAULT 1 CHECK (pisos >= 1 AND pisos <= 50),
  deptos_por_piso INTEGER NOT NULL DEFAULT 1 CHECK (deptos_por_piso >= 1 AND deptos_por_piso <= 20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_edificios_nombre ON edificios(nombre);

-- Tabla departamentos (por edificio, generados según pisos y deptos_por_piso)
CREATE TABLE IF NOT EXISTS departamentos (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER NOT NULL REFERENCES edificios(id) ON DELETE CASCADE,
  codigo VARCHAR(20) NOT NULL,
  piso INTEGER NOT NULL CHECK (piso >= 1),
  posicion INTEGER NOT NULL CHECK (posicion >= 1),
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(edificio_id, codigo)
);

CREATE INDEX IF NOT EXISTS idx_departamentos_edificio_id ON departamentos(edificio_id);
CREATE INDEX IF NOT EXISTS idx_departamentos_user_id ON departamentos(user_id);

-- Plantillas de recomendación (opcional, para reutilizar mensajes)
CREATE TABLE IF NOT EXISTS plantillas_recomendacion (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  titulo VARCHAR(200) NOT NULL,
  descripcion TEXT NOT NULL,
  tipo VARCHAR(50) DEFAULT 'general',
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_plantillas_created_by ON plantillas_recomendacion(created_by);

-- Envíos de recomendación a departamentos (historial)
CREATE TABLE IF NOT EXISTS envios_recomendacion (
  id SERIAL PRIMARY KEY,
  departamento_id INTEGER NOT NULL REFERENCES departamentos(id) ON DELETE CASCADE,
  titulo VARCHAR(200) NOT NULL,
  descripcion TEXT NOT NULL,
  enviado_por INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  estado VARCHAR(30) NOT NULL DEFAULT 'enviado' CHECK (estado IN ('enviado', 'leido', 'pendiente')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_envios_recomendacion_departamento ON envios_recomendacion(departamento_id);
CREATE INDEX IF NOT EXISTS idx_envios_recomendacion_enviado_por ON envios_recomendacion(enviado_por);
CREATE INDEX IF NOT EXISTS idx_envios_recomendacion_created_at ON envios_recomendacion(created_at DESC);

-- Comentarios para documentación
COMMENT ON TABLE edificios IS 'Edificios/conjuntos habitacionales gestionados por el administrador';
COMMENT ON TABLE departamentos IS 'Departamentos por edificio; user_id opcional para residente asignado';
COMMENT ON TABLE envios_recomendacion IS 'Historial de recomendaciones enviadas a departamentos';
