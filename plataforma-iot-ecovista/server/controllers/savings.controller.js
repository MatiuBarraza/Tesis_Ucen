/**
 * Savings Controller - Eficiencia de recursos vs período anterior
 * Muestra reducción de consumo y CO2e evitado (sin valores monetarios)
 */
const { query } = require('../database');
const { getMeterSensors } = require('../utils/meter-sensors.util');

const CO2_KG_PER_KWH = 0.45;

/**
 * GET /api/savings - Eficiencia de recursos vs período anterior
 */
const getSavings = async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const periodDays = Math.min(Math.max(1, days), 365);

    const { electricity: electricitySensor, water: waterSensor, hasElectricity, hasWater } =
      await getMeterSensors();

    const now = new Date();
    const startCurrent = new Date(now);
    startCurrent.setDate(startCurrent.getDate() - periodDays);
    startCurrent.setHours(0, 0, 0, 0);

    const startPrevious = new Date(startCurrent);
    startPrevious.setDate(startPrevious.getDate() - periodDays);

    let currentKwh = 0;
    let previousKwh = 0;
    if (electricitySensor) {
      const currElec = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
         WHERE sensor_id = $1 AND timestamp >= $2`,
        [electricitySensor.id, startCurrent]
      );
      const prevElec = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
        [electricitySensor.id, startPrevious, startCurrent]
      );
      currentKwh = parseFloat(currElec.rows[0]?.total || 0);
      previousKwh = parseFloat(prevElec.rows[0]?.total || 0);
    }
    let currWater = 0;
    let prevWater = 0;
    if (waterSensor) {
      const w = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
         WHERE sensor_id = $1 AND timestamp >= $2`,
        [waterSensor.id, startCurrent]
      );
      currWater = parseFloat(w.rows[0]?.total || 0);
      const wPrev = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
        [waterSensor.id, startPrevious, startCurrent]
      );
      prevWater = parseFloat(wPrev.rows[0]?.total || 0);
    }

    const savingsKwh = Math.max(0, previousKwh - currentKwh);
    const savingsWater = Math.max(0, prevWater - currWater);
    const co2eAvoidedKg = Math.round(savingsKwh * CO2_KG_PER_KWH * 100) / 100;

    const elecChangePercent = previousKwh > 0
      ? (((previousKwh - currentKwh) / previousKwh) * 100).toFixed(1)
      : 0;
    const waterChangePercent = prevWater > 0
      ? (((prevWater - currWater) / prevWater) * 100).toFixed(1)
      : 0;

    res.json({
      periodDays,
      hasElectricitySensor: hasElectricity,
      hasWaterSensor: hasWater,
      currentPeriod: {
        electricity: hasElectricity ? Math.round(currentKwh * 100) / 100 : null,
        water: hasWater ? Math.round(currWater) : null
      },
      previousPeriod: {
        electricity: hasElectricity ? Math.round(previousKwh * 100) / 100 : null,
        water: hasWater ? Math.round(prevWater) : null
      },
      savings: {
        electricity: Math.round(savingsKwh * 100) / 100,
        water: Math.round(savingsWater),
      },
      co2eAvoidedKg,
      changePercent: {
        electricity: parseFloat(elecChangePercent),
        water: parseFloat(waterChangePercent)
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSavings
};
