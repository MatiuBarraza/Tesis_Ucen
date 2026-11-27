-- Migración: Tabla de configuración de empresa (Ajustes generales / Gestión de empresa)
-- Una sola fila (id=1) con todos los ajustes

CREATE TABLE IF NOT EXISTS company_settings (
  id SERIAL PRIMARY KEY,
  -- Datos de la empresa
  empresa VARCHAR(255),
  direccion TEXT,
  telefonos VARCHAR(200),
  identificacion VARCHAR(100),
  -- Notificaciones del sistema (arrays en JSON)
  correo_emisor_router JSONB DEFAULT '[]',
  movil_emisor_router VARCHAR(200),
  correo_reportepago JSONB DEFAULT '[]',
  -- Configuración básica
  zona_horaria VARCHAR(100) DEFAULT 'America/Santiago',
  email_backup VARCHAR(255),
  email_soporte VARCHAR(255),
  email_facturacion VARCHAR(255),
  validar_cedula BOOLEAN DEFAULT true,
  -- Imagen login administrador
  imagen_login VARCHAR(150) DEFAULT 'login-bg-6.jpg',
  -- Logos (rutas o URLs)
  logo_principal_url TEXT,
  logo_facturas_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insertar fila por defecto si no existe
INSERT INTO company_settings (id, empresa, direccion, telefonos, identificacion, zona_horaria, imagen_login, validar_cedula)
SELECT 1, '', '', '', '', 'America/Santiago', 'login-bg-6.jpg', true
WHERE NOT EXISTS (SELECT 1 FROM company_settings WHERE id = 1);
