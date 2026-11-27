-- Valor acumulado del medidor en el momento de cada lectura (kWh, L, etc.).
ALTER TABLE sensor_readings ADD COLUMN IF NOT EXISTS meter_reading DECIMAL(14, 4);
