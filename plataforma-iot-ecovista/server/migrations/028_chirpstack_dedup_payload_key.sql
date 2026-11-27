-- ChirpStack HTTP: deduplicación de uplinks y clave explícita del object decodificado

ALTER TABLE lora_uplink_events ADD COLUMN IF NOT EXISTS deduplication_id VARCHAR(128);

COMMENT ON COLUMN lora_uplink_events.deduplication_id IS 'ChirpStack deduplicationId del evento up; evita duplicar sensor_readings.';

CREATE INDEX IF NOT EXISTS idx_lora_uplink_deduplication_id
  ON lora_uplink_events (deduplication_id)
  WHERE deduplication_id IS NOT NULL AND btrim(deduplication_id) <> '';

ALTER TABLE sensors ADD COLUMN IF NOT EXISTS chirpstack_object_value_key VARCHAR(128);

COMMENT ON COLUMN sensors.chirpstack_object_value_key IS 'Campo en object JSON del uplink (clave simple o path con puntos, ej. energy_kwh o meter.liters). Vacío = usar aliases genéricos por tipo.';
