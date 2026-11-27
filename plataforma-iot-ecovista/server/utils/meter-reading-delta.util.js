/**
 * Convierte lectura acumulada del medidor en consumo incremental (delta).
 * @param {number} rawReading - Valor acumulado del dispositivo (kWh, litros, etc.)
 * @param {number|null|undefined} lastMeterReading - Último acumulado registrado en el sensor
 * @returns {number|null} Delta a persistir en sensor_readings, o null si raw inválido
 */
function computeConsumptionDelta(rawReading, lastMeterReading) {
  if (rawReading == null || Number.isNaN(rawReading)) return null;
  if (lastMeterReading == null) return 0;
  const prev = parseFloat(lastMeterReading);
  if (Number.isNaN(prev)) return 0;
  const delta = rawReading - prev;
  if (delta < 0) return rawReading;
  return delta;
}

module.exports = { computeConsumptionDelta };
