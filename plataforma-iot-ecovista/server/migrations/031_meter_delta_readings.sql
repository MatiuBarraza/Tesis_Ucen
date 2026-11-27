-- Lecturas en sensor_readings = consumo incremental (delta), no acumulado del medidor.
-- last_meter_reading guarda el último valor bruto del dispositivo para calcular el siguiente delta.
ALTER TABLE sensors ADD COLUMN IF NOT EXISTS last_meter_reading DECIMAL(14, 4);
