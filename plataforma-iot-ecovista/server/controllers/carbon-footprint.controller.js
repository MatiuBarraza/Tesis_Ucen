/**
 * Carbon Footprint Controller
 * Calcula huella de carbono a partir de consumo eléctrico y agua
 */
const { query } = require('../database');
const { getMeterSensors } = require('../utils/meter-sensors.util');

// Factores de emisión (configurables vía .env, coherentes con /api/sustainability/summary)
const CO2_ELECTRICITY_KG_PER_KWH = parseFloat(
  String(process.env.CO2_FACTOR_ELECTRICITY || '0.4')
);
const CO2_WATER_KG_PER_M3 = parseFloat(String(process.env.CO2_FACTOR_WATER_M3 || '0.344'));
const LITERS_PER_M3 = 1000;

/**
 * GET /api/carbon-footprint
 * Retorna huella de carbono del periodo indicado (días)
 */
const getCarbonFootprint = async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const maxDays = 365;
    const periodDays = Math.min(Math.max(1, days), maxDays);

    const { electricity: electricitySensor, water: waterSensor, hasElectricity, hasWater } =
      await getMeterSensors();

    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - periodDays);
    startDate.setHours(0, 0, 0, 0);

    let totalKwh = 0;
    if (electricitySensor) {
      const elecResult = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
         WHERE sensor_id = $1 AND timestamp >= $2`,
        [electricitySensor.id, startDate]
      );
      totalKwh = parseFloat(elecResult.rows[0]?.total || 0);
    }

    // Consumo de agua total del periodo (litros)
    let totalWaterLiters = 0;
    if (waterSensor) {
      const waterResult = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
         WHERE sensor_id = $1 AND timestamp >= $2`,
        [waterSensor.id, startDate]
      );
      totalWaterLiters = parseFloat(waterResult.rows[0]?.total || 0);
    }

    const waterM3 = totalWaterLiters / LITERS_PER_M3;
    const co2Electricity = totalKwh * CO2_ELECTRICITY_KG_PER_KWH;
    const co2Water = waterM3 * CO2_WATER_KG_PER_M3;
    const totalCO2Kg = co2Electricity + co2Water;

    // Equivalencias
    const treesEquivalent = (totalCO2Kg / 21).toFixed(1); // 1 árbol absorbe ~21 kg CO2/año
    const carKmEquivalent = (totalCO2Kg / 0.12).toFixed(0); // ~0.12 kg CO2/km auto típico

    // Mes anterior para comparativa
    const prevStart = new Date(startDate);
    prevStart.setDate(prevStart.getDate() - periodDays);
    let prevKwh = 0;
    if (electricitySensor) {
      const prevElecResult = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
        [electricitySensor.id, prevStart, startDate]
      );
      prevKwh = parseFloat(prevElecResult.rows[0]?.total || 0);
    }
    let prevWaterLiters = 0;
    if (waterSensor) {
      const prevWaterResult = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
        [waterSensor.id, prevStart, startDate]
      );
      prevWaterLiters = parseFloat(prevWaterResult.rows[0]?.total || 0);
    }
    const prevCo2 = prevKwh * CO2_ELECTRICITY_KG_PER_KWH + (prevWaterLiters / LITERS_PER_M3) * CO2_WATER_KG_PER_M3;
    const changePercent = prevCo2 > 0
      ? (((totalCO2Kg - prevCo2) / prevCo2) * 100).toFixed(1)
      : 0;

    res.json({
      periodDays,
      hasElectricitySensor: hasElectricity,
      hasWaterSensor: hasWater,
      totalCO2Kg: Math.round(totalCO2Kg * 100) / 100,
      totalKwh: hasElectricity ? Math.round(totalKwh * 100) / 100 : null,
      totalWaterLiters: hasWater ? Math.round(totalWaterLiters) : null,
      co2Breakdown: {
        electricity: Math.round(co2Electricity * 100) / 100,
        water: Math.round(co2Water * 100) / 100
      },
      equivalences: {
        treesEquivalent: parseFloat(treesEquivalent),
        carKmEquivalent: parseInt(carKmEquivalent, 10)
      },
      changePercent: parseFloat(changePercent)
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCarbonFootprint
};
