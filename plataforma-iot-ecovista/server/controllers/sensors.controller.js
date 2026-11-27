/**
 * Sensors Controller
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');
const { getMeterSensors } = require('../utils/meter-sensors.util');
const { buildIndividualDetailedReadings } = require('../utils/detailed-readings.util');

const getSensorsData = async (req, res, next) => {
  try {
    const result = await query(`
      SELECT 
        s.id,
        s.name,
        s.type,
        s.unit,
        s.location,
        s.last_meter_reading AS value,
        sr.timestamp
      FROM sensors s
      LEFT JOIN LATERAL (
        SELECT timestamp
        FROM sensor_readings
        WHERE sensor_id = s.id
        ORDER BY timestamp DESC
        LIMIT 1
      ) sr ON true
      WHERE s.is_active = true
      ORDER BY s.id
    `);

    const sensors = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      value: row.value != null ? parseFloat(row.value) : null,
      unit: row.unit,
      location: row.location,
      timestamp: row.timestamp ? row.timestamp.toISOString() : null
    }));

    res.json({ sensors });
  } catch (error) {
    next(error);
  }
};

const getDashboard = async (req, res, next) => {
  try {
    const timeframe = req.query.timeframe || '30';
    const days = parseInt(timeframe);
    
    const { electricity: electricitySensor, water: waterSensor, hasElectricity, hasWater } =
      await getMeterSensors();

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const yesterday = new Date(todayStart);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayEnd = new Date(todayStart);

    const sumInRange = async (sensorId, from, to) => {
      const r = await query(
        `SELECT COALESCE(SUM(value), 0) AS total FROM sensor_readings
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
        [sensorId, from, to]
      );
      return parseFloat(r.rows[0]?.total || 0);
    };

    let todayElec = 0;
    let yesterdayElec = 0;
    if (electricitySensor) {
      todayElec = await sumInRange(electricitySensor.id, todayStart, new Date());
      yesterdayElec = await sumInRange(electricitySensor.id, yesterday, yesterdayEnd);
    }
    let todayWat = 0;
    let yesterdayWat = 0;
    if (waterSensor) {
      todayWat = await sumInRange(waterSensor.id, todayStart, new Date());
      yesterdayWat = await sumInRange(waterSensor.id, yesterday, yesterdayEnd);
    }

    // Tarjetas: consumo del día (deltas), no el contador acumulado del medidor
    const currentElec = electricitySensor ? todayElec : null;
    const currentWat =
      waterSensor != null ? Math.round((todayWat / 1000) * 100) / 100 : null;

    const pctVsYesterday = (cur, prev) => {
      if (cur == null || prev == null) return null;
      if (prev === 0) return cur === 0 ? 0 : null;
      return parseFloat((((cur - prev) / prev) * 100).toFixed(1));
    };

    const elecChange = electricitySensor ? pctVsYesterday(todayElec, yesterdayElec) : null;
    const watChange = waterSensor ? pctVsYesterday(todayWat, yesterdayWat) : null;

    // Calculate date range based on timeframe
    const now = new Date();
    const startDate = new Date(now);
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    // Get trends data based on timeframe (solo electricidad si el medidor está activo)
    const trends = [];
    if (electricitySensor && days === 1) {
      // For 1 day: show hourly data for today
      for (let hour = 0; hour < 24; hour++) {
        const hourStart = new Date(now);
        hourStart.setHours(hour, 0, 0, 0);
        const hourEnd = new Date(hourStart);
        hourEnd.setHours(hour + 1, 0, 0, 0);

        const hourElec = await query(
          `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp < $3`,
          [electricitySensor.id, hourStart, hourEnd]
        );

        const prevHourStart = new Date(hourStart);
        prevHourStart.setDate(prevHourStart.getDate() - 1);
        const prevHourEnd = new Date(prevHourStart);
        prevHourEnd.setHours(prevHourEnd.getHours() + 1);

        const prevHourElec = await query(
          `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp < $3`,
          [electricitySensor.id, prevHourStart, prevHourEnd]
        );

        const current = parseFloat(hourElec.rows[0]?.total || 0);
        const previous = parseFloat(prevHourElec.rows[0]?.total || 0);

        trends.push({
          current: Math.max(0, Math.round(current * 100) / 100),
          previous: Math.max(0, Math.round(previous * 100) / 100),
          label: `${String(hour).padStart(2, '0')}:00`
        });
      }
    } else if (electricitySensor && days === 7) {
      // For 7 days: show daily data
      for (let day = 0; day < 7; day++) {
        const dayStart = new Date(now);
        dayStart.setDate(dayStart.getDate() - day);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dayStart);
        dayEnd.setHours(23, 59, 59, 999);

        const dayElec = await query(
          `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp <= $3`,
          [electricitySensor.id, dayStart, dayEnd]
        );

        const prevDayStart = new Date(dayStart);
        prevDayStart.setDate(prevDayStart.getDate() - 7);
        const prevDayEnd = new Date(prevDayStart);
        prevDayEnd.setHours(23, 59, 59, 999);

        const prevDayElec = await query(
          `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp <= $3`,
          [electricitySensor.id, prevDayStart, prevDayEnd]
        );

        const current = parseFloat(dayElec.rows[0]?.total || 0);
        const previous = parseFloat(prevDayElec.rows[0]?.total || 0);

        const dayName = dayStart.toLocaleDateString('es-ES', { 
          weekday: 'short',
          day: 'numeric',
          month: 'short'
        });
        trends.unshift({
          current: Math.max(0, Math.round(current)),
          previous: Math.max(0, Math.round(previous)),
          label: dayName
        });
      }
    } else if (electricitySensor) {
      // For 30 days: show weekly data (last 5 weeks)
      for (let week = 0; week < 5; week++) {
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - (week * 7 + 7));
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);

        const weekElec = await query(
          `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp < $3`,
          [electricitySensor.id, weekStart, weekEnd]
        );

        const prevWeekStart = new Date(weekStart);
        prevWeekStart.setDate(prevWeekStart.getDate() - 7);
        const prevWeekEnd = new Date(prevWeekStart);
        prevWeekEnd.setDate(prevWeekEnd.getDate() + 7);

        const prevWeekElec = await query(
          `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
           WHERE sensor_id = $1 
           AND timestamp >= $2 
           AND timestamp < $3`,
          [electricitySensor.id, prevWeekStart, prevWeekEnd]
        );

        const current = parseFloat(weekElec.rows[0]?.total || 0);
        const previous = parseFloat(prevWeekElec.rows[0]?.total || 0);

        const weekStartDate = new Date(weekStart);
        const weekEndDate = new Date(weekStart);
        weekEndDate.setDate(weekEndDate.getDate() + 6);
        
        const weekLabel = weekStartDate.toLocaleDateString('es-ES', { 
          day: 'numeric', 
          month: 'short' 
        }) + ' - ' + weekEndDate.toLocaleDateString('es-ES', { 
          day: 'numeric', 
          month: 'short' 
        });
        
        trends.unshift({
          current: Math.max(0, Math.round(current)),
          previous: Math.max(0, Math.round(previous)),
          label: weekLabel
        });
      }
    }

    const latestReadings = await buildIndividualDetailedReadings({
      electricityId: electricitySensor?.id ?? null,
      waterId: waterSensor?.id ?? null,
      startDate,
      endDate: now,
      hasElectricity,
      hasWater,
    });

    res.json({
      currentConsumption: {
        electricity: electricitySensor && currentElec != null ? Number(currentElec.toFixed(2)) : null,
        water: waterSensor && currentWat != null ? Number(currentWat.toFixed(2)) : null,
        electricityChange: elecChange,
        waterChange: watChange,
        hasElectricitySensor: hasElectricity,
        hasWaterSensor: hasWater
      },
      trends: trends,
      readings: latestReadings
    });
  } catch (error) {
    next(error);
  }
};

const getReports = async (req, res, next) => {
  try {
    // Parsear fechas correctamente evitando problemas de zona horaria
    let startDate, endDate;
    if (req.query.startDate) {
      const [year, month, day] = req.query.startDate.split('-').map(Number);
      startDate = new Date(year, month - 1, day, 0, 0, 0, 0);
    } else {
      startDate = new Date();
      startDate.setHours(0, 0, 0, 0);
    }
    
    if (req.query.endDate) {
      const [year, month, day] = req.query.endDate.split('-').map(Number);
      endDate = new Date(year, month - 1, day, 23, 59, 59, 999);
    } else {
      endDate = new Date();
      endDate.setHours(23, 59, 59, 999);
    }
    
    const period = req.query.period || 'monthly';
    
    const { electricity: electricitySensor, water: waterSensor } = await getMeterSensors();

    const waterId = waterSensor ? waterSensor.id : null;
    const electricityId = electricitySensor ? electricitySensor.id : null;

    const electricityData = [];
    const waterData = [];
    let totalElectricity = 0;
    let totalWater = 0;
    
    if (period === 'monthly') {
      const currentDate = new Date(startDate);
      currentDate.setDate(1);
      currentDate.setHours(0, 0, 0, 0);
      
      const endDateCopy = new Date(endDate);
      endDateCopy.setHours(23, 59, 59, 999);
      
      while (currentDate <= endDateCopy) {
        const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        monthStart.setHours(0, 0, 0, 0);
        
        const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0, 23, 59, 59, 999);
        
        if (monthStart < startDate) {
          monthStart.setTime(startDate.getTime());
          monthStart.setHours(0, 0, 0, 0);
        }
        if (monthEnd > endDateCopy) {
          monthEnd.setTime(endDateCopy.getTime());
        }
        
        if (monthStart <= monthEnd) {
          const monthElec = electricityId
            ? await query(
                `SELECT SUM(value) as total FROM sensor_readings 
             WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
                [electricityId, monthStart, monthEnd]
              )
            : { rows: [{ total: null }] };
          
          const monthWat = waterId
            ? await query(
                `SELECT SUM(value) as total FROM sensor_readings 
             WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
                [waterId, monthStart, monthEnd]
              )
            : { rows: [{ total: null }] };
          
          const elecValue = monthElec.rows[0]?.total ? parseFloat(monthElec.rows[0].total) : 0;
          const watValue = monthWat.rows[0]?.total ? parseFloat(monthWat.rows[0].total) : 0;
          
          electricityData.push(Math.round(elecValue));
          waterData.push(Math.round(watValue));
          totalElectricity += elecValue;
          totalWater += watValue;
        }
        
        currentDate.setMonth(currentDate.getMonth() + 1);
        currentDate.setDate(1);
        currentDate.setHours(0, 0, 0, 0);
        
        if (currentDate > endDateCopy) break;
      }
    } else if (period === 'weekly') {
      const weekStart = new Date(startDate);
      weekStart.setHours(0, 0, 0, 0);
      
      while (weekStart <= endDate) {
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);
        
        if (weekEnd > endDate) {
          weekEnd.setTime(endDate.getTime());
        }
        
        if (weekStart <= weekEnd) {
          const weekElec = electricityId
            ? await query(
                `SELECT SUM(value) as total FROM sensor_readings 
             WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
                [electricityId, weekStart, weekEnd]
              )
            : { rows: [{ total: null }] };
          
          const weekWat = waterId
            ? await query(
                `SELECT SUM(value) as total FROM sensor_readings 
             WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
                [waterId, weekStart, weekEnd]
              )
            : { rows: [{ total: null }] };
          
          const elecValue = weekElec.rows[0]?.total ? parseFloat(weekElec.rows[0].total) : 0;
          const watValue = weekWat.rows[0]?.total ? parseFloat(weekWat.rows[0].total) : 0;
          
          electricityData.push(Math.round(elecValue));
          waterData.push(Math.round(watValue));
          totalElectricity += elecValue;
          totalWater += watValue;
        }
        
        weekStart.setDate(weekStart.getDate() + 7);
      }
    } else {
      const currentDate = new Date(startDate);
      while (currentDate <= endDate) {
        const dayStart = new Date(currentDate);
        dayStart.setHours(0, 0, 0, 0);
        const dayEnd = new Date(currentDate);
        dayEnd.setHours(23, 59, 59, 999);
        
        const dayElec = electricityId
          ? await query(
              `SELECT SUM(value) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
              [electricityId, dayStart, dayEnd]
            )
          : { rows: [{ total: null }] };
        
        const dayWat = waterId
          ? await query(
              `SELECT SUM(value) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
              [waterId, dayStart, dayEnd]
            )
          : { rows: [{ total: null }] };
        
        const elecValue = dayElec.rows[0]?.total ? parseFloat(dayElec.rows[0].total) : 0;
        const watValue = dayWat.rows[0]?.total ? parseFloat(dayWat.rows[0].total) : 0;
        
        electricityData.push(Math.round(elecValue));
        waterData.push(Math.round(watValue));
        totalElectricity += elecValue;
        totalWater += watValue;
        
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }
    
    const detailedReadings = await buildIndividualDetailedReadings({
      electricityId,
      waterId,
      startDate,
      endDate,
      hasElectricity: Boolean(electricitySensor),
      hasWater: Boolean(waterSensor),
      limit: 100,
    });

    const rangeMs = endDate.getTime() - startDate.getTime();
    const previousEnd = new Date(startDate.getTime() - 1);
    const previousStart = new Date(startDate.getTime() - rangeMs);

    const sumBetween = async (sensorId, from, to) => {
      const s = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
        [sensorId, from, to]
      );
      return s.rows[0]?.total != null ? parseFloat(s.rows[0].total) : 0;
    };

    const prevElecTotal = electricityId
      ? await sumBetween(electricityId, previousStart, previousEnd)
      : 0;
    const prevWatTotal = waterId ? await sumBetween(waterId, previousStart, previousEnd) : 0;

    const deltaPct = (cur, prev) => {
      if (prev == null || prev === 0) return null;
      return Math.round(((cur - prev) / prev) * 1000) / 10;
    };

    const comparison = {
      current: {
        start: startDate.toISOString(),
        end: endDate.toISOString(),
        totalElectricity: Math.round(totalElectricity),
        totalWater: Math.round(totalWater)
      },
      previous: {
        start: previousStart.toISOString(),
        end: previousEnd.toISOString(),
        totalElectricity: Math.round(prevElecTotal),
        totalWater: Math.round(prevWatTotal)
      },
      deltaPercent: {
        electricity: deltaPct(totalElectricity, prevElecTotal),
        water: deltaPct(totalWater, prevWatTotal)
      }
    };

    const insights = [];
    const dE = comparison.deltaPercent.electricity;
    const dW = comparison.deltaPercent.water;
    if (dE != null && dE > 10) {
      insights.push('El consumo eléctrico del período superó al tramo inmediatamente anterior en más del 10%.');
    }
    if (dE != null && dE < -10) {
      insights.push('El consumo eléctrico bajó más del 10% frente al tramo anterior — posible ahorro o menor actividad.');
    }
    if (dW != null && dW > 10) {
      insights.push('El agua (aguas grises) registró un aumento notable vs el período previo.');
    }
    if (dW != null && dW < -10) {
      insights.push('Uso de agua menor al tramo previo; conviene verificar medición o hábitos.');
    }
    if (insights.length === 0) {
      insights.push('Consumos dentro de una variación moderada frente al tramo inmediatamente anterior.');
    }

    const spanDays = Math.max(0, Math.floor(rangeMs / 86400000) + 1);
    let heatmap = null;
    if (spanDays > 90) {
      heatmap = { available: false, message: 'Mapa de calor disponible para rangos de hasta 90 días.' };
    } else if (electricityId) {
      const hmResult = await query(
        `SELECT
           (EXTRACT(DOW FROM timestamp))::int AS dow,
           (EXTRACT(HOUR FROM timestamp))::int AS hr,
           COALESCE(SUM(value), 0)::float AS v
         FROM sensor_readings
         WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3
         GROUP BY 1, 2`,
        [electricityId, startDate, endDate]
      );
      const cells = Array.from({ length: 7 }, () => Array(24).fill(0));
      for (const row of hmResult.rows) {
        const d = Math.min(6, Math.max(0, parseInt(row.dow, 10)));
        const h = Math.min(23, Math.max(0, parseInt(row.hr, 10)));
        cells[d][h] = parseFloat(row.v) || 0;
      }
      const maxCell = Math.max(1, ...cells.flat());
      heatmap = {
        available: true,
        cells,
        max: maxCell,
        dayLabels: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
        metric: 'Suma de lecturas eléctricas por día de la semana y hora (zona horaria del servidor).'
      };
    } else {
      heatmap = { available: false, message: 'Sensor de electricidad no activo.' };
    }
    
    res.json({
      electricityWeekly: electricityData,
      waterWeekly: waterData,
      totalElectricity: Math.round(totalElectricity),
      totalWater: Math.round(totalWater),
      detailedReadings,
      period: period,
      hasElectricitySensor: Boolean(electricitySensor),
      hasWaterSensor: Boolean(waterSensor),
      comparison,
      heatmap,
      insights
    });
  } catch (error) {
    next(error);
  }
};

const getSensorReadings = async (req, res, next) => {
  try {
    const sensorId = parseInt(req.params.id);
    const limit = parseInt(req.query.limit) || 100;

    const result = await query(
      `SELECT value, timestamp 
       FROM sensor_readings 
       WHERE sensor_id = $1 
       ORDER BY timestamp DESC 
       LIMIT $2`,
      [sensorId, limit]
    );

    res.json({
      readings: result.rows.map(row => ({
        value: parseFloat(row.value),
        timestamp: row.timestamp.toISOString()
      }))
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSensorsData,
  getDashboard,
  getReports,
  getSensorReadings
};
