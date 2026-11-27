-- Evita duplicar lecturas cuando CLOCKLOG (fPort 4) reenvía registros solapados.
CREATE UNIQUE INDEX IF NOT EXISTS idx_sensor_readings_sensor_ts_unique
  ON sensor_readings (sensor_id, timestamp);

COMMENT ON INDEX idx_sensor_readings_sensor_ts_unique IS
  'Una lectura por sensor y timestamp; habilita ON CONFLICT DO NOTHING en ingesta batch AIS01-LB.';
