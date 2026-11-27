-- Migración: Módulo Inventario IoT - Dispositivos (sensores, medidores, gateways)
-- Fecha: 2025

CREATE TABLE IF NOT EXISTS iot_devices (
  id SERIAL PRIMARY KEY,
  edificio_id INTEGER REFERENCES edificios(id) ON DELETE SET NULL,
  departamento_id INTEGER REFERENCES departamentos(id) ON DELETE SET NULL,
  sensor_id INTEGER REFERENCES sensors(id) ON DELETE SET NULL,
  name VARCHAR(200) NOT NULL,
  type VARCHAR(50) NOT NULL CHECK (type IN ('sensor', 'medidor', 'gateway', 'luminaria', 'valvula_agua')),
  manufacturer VARCHAR(100),
  model VARCHAR(100),
  serial VARCHAR(100),
  firmware_version VARCHAR(50),
  install_date DATE,
  warranty_until DATE,
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'offline', 'retired')),
  last_seen_at TIMESTAMP,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_iot_devices_edificio ON iot_devices(edificio_id);
CREATE INDEX IF NOT EXISTS idx_iot_devices_departamento ON iot_devices(departamento_id);
CREATE INDEX IF NOT EXISTS idx_iot_devices_type ON iot_devices(type);
CREATE INDEX IF NOT EXISTS idx_iot_devices_status ON iot_devices(status);
CREATE INDEX IF NOT EXISTS idx_iot_devices_sensor ON iot_devices(sensor_id);

COMMENT ON TABLE iot_devices IS 'Registro de dispositivos IoT: sensores, medidores, gateways';
