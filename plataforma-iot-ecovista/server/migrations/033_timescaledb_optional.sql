-- Optional TimescaleDB hypertable (skip silently when extension is unavailable)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_available_extensions WHERE name = 'timescaledb'
  ) THEN
    RAISE NOTICE 'TimescaleDB no disponible; se omite migración 033';
    RETURN;
  END IF;

  CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

  IF NOT EXISTS (
    SELECT 1 FROM timescaledb_information.hypertables
    WHERE hypertable_name = 'sensor_readings'
  ) THEN
    PERFORM create_hypertable('sensor_readings', 'timestamp', if_not_exists => TRUE);
  END IF;
END $$;
