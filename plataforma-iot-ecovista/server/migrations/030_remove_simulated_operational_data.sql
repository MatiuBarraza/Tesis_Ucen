-- Elimina datos operativos simulados / sensores fantasma (solo quedan medidores LoRa con dev_eui)

DELETE FROM sensor_readings
WHERE sensor_id IN (SELECT id FROM sensors WHERE dev_eui IS NULL);

DELETE FROM sensors
WHERE dev_eui IS NULL
  AND type IN ('electricity', 'water_gray');

DELETE FROM sustainability_daily;

DELETE FROM site_sustainability_targets
WHERE notes ILIKE '%ejemplo%';
