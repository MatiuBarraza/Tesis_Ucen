-- Reenfoque: medicion global del condominio
-- Objetivo:
-- 1) Estandarizar el medidor de agua a "water_gray"
-- 2) Desactivar relaciones por departamento/edificio en inventario IoT
-- 3) Retirar tablas de residentes por departamento del flujo activo

-- 1) Estandarizar tipo de sensor a water_gray
UPDATE sensors
SET type = 'water_gray',
    name = CASE
      WHEN name ILIKE '%agua%' THEN 'Medidor de Aguas Grises'
      ELSE name
    END,
    unit = CASE
      WHEN unit IS NULL OR unit = '' THEN 'Litros'
      ELSE unit
    END,
    updated_at = CURRENT_TIMESTAMP
WHERE type = 'water';

UPDATE utility_rates
SET utility_type = 'water_gray'
WHERE utility_type = 'water';

UPDATE user_savings_goals
SET type = 'water_gray'
WHERE type = 'water';

-- 2) Inventario IoT sin asignacion por edificio/departamento
ALTER TABLE iot_devices DROP COLUMN IF EXISTS edificio_id;
ALTER TABLE iot_devices DROP COLUMN IF EXISTS departamento_id;

DROP INDEX IF EXISTS idx_iot_devices_edificio;
DROP INDEX IF EXISTS idx_iot_devices_departamento;

-- 3) Retiro funcional de modulo residentes por departamento
DROP TABLE IF EXISTS envios_recomendacion CASCADE;
DROP TABLE IF EXISTS plantillas_recomendacion CASCADE;
DROP TABLE IF EXISTS departamentos CASCADE;
DROP TABLE IF EXISTS edificios CASCADE;
