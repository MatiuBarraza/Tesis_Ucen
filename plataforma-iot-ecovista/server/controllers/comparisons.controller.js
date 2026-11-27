/**
 * Comparisons Controller - Comparativa de consumo entre períodos
 * Usa sensores globales - compara períodos (mes actual vs anterior)
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');

const compare = async (req, res, next) => {
  try {
    const { type = 'periods', from, to } = req.query;
    let start1, end1, start2, end2;

    const now = new Date();
    if (type === 'periods' || !type) {
      // Mes actual vs mes anterior
      start1 = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end1 = new Date(now.getFullYear(), now.getMonth(), 0);
      start2 = new Date(now.getFullYear(), now.getMonth(), 1);
      end2 = now;
    } else if (from && to) {
      const fromDate = new Date(from);
      const toDate = new Date(to);
      const diff = (toDate - fromDate) / (1000 * 60 * 60 * 24);
      start2 = fromDate;
      end2 = toDate;
      start1 = new Date(fromDate);
      start1.setDate(start1.getDate() - diff);
      end1 = new Date(toDate);
      end1.setDate(end1.getDate() - diff);
    } else {
      start1 = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end1 = new Date(now.getFullYear(), now.getMonth(), 0);
      start2 = new Date(now.getFullYear(), now.getMonth(), 1);
      end2 = now;
    }

    const sensorsResult = await query(
      `SELECT id, name, type, unit FROM sensors WHERE type IN ('electricity', 'water_gray') AND is_active = true`
    );

    const period1 = [];
    const period2 = [];

    for (const s of sensorsResult.rows) {
      const r1 = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
        [s.id, start1, end1]
      );
      const r2 = await query(
        `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp <= $3`,
        [s.id, start2, end2]
      );
      const total1 = parseFloat(r1.rows[0]?.total || 0);
      const total2 = parseFloat(r2.rows[0]?.total || 0);
      const change = total1 > 0 ? ((total2 - total1) / total1 * 100) : 0;
      period1.push({ sensor: s.name, type: s.type, unit: s.unit, total: total1 });
      period2.push({ sensor: s.name, type: s.type, unit: s.unit, total: total2, change: change.toFixed(1) });
    }

    res.json({
      period1: { label: 'Período anterior', start: start1.toISOString().slice(0, 10), end: end1.toISOString().slice(0, 10), data: period1 },
      period2: { label: 'Período actual', start: start2.toISOString().slice(0, 10), end: end2.toISOString().slice(0, 10), data: period2 }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { compare };
