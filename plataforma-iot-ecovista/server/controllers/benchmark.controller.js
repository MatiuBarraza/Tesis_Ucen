/**
 * Benchmark Controller - Comparativa entre zonas/ubicaciones (Admin)
 */
const { query } = require('../database');

/**
 * GET /api/benchmark - Consumo agregado por ubicación
 */
const getBenchmark = async (req, res, next) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const periodDays = Math.min(Math.max(1, days), 365);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - periodDays);
    startDate.setHours(0, 0, 0, 0);

    const result = await query(`
      SELECT 
        s.location,
        s.type,
        s.unit,
        COALESCE(SUM(sr.value), 0) as total,
        COUNT(sr.id) as reading_count
      FROM sensors s
      LEFT JOIN sensor_readings sr ON sr.sensor_id = s.id AND sr.timestamp >= $1
      WHERE s.is_active = true
      GROUP BY s.location, s.type, s.unit
      ORDER BY s.location, s.type
    `, [startDate]);

    const byLocation = {};
    result.rows.forEach(r => {
      const loc = r.location || 'Sin ubicación';
      if (!byLocation[loc]) {
        byLocation[loc] = { location: loc, electricity: 0, water: 0, electricityUnit: 'kWh', waterUnit: 'L' };
      }
      if (r.type === 'electricity') {
        byLocation[loc].electricity = parseFloat(r.total);
        byLocation[loc].electricityUnit = r.unit;
      } else if (r.type === 'water_gray') {
        byLocation[loc].water = parseFloat(r.total);
        byLocation[loc].waterUnit = r.unit;
      }
    });

    const locations = Object.values(byLocation);
    const avgElec = locations.length > 0
      ? locations.reduce((a, b) => a + b.electricity, 0) / locations.length
      : 0;
    const avgWater = locations.length > 0
      ? locations.reduce((a, b) => a + b.water, 0) / locations.length
      : 0;

    res.json({
      periodDays,
      locations,
      averages: { electricity: Math.round(avgElec * 100) / 100, water: Math.round(avgWater) }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBenchmark
};
