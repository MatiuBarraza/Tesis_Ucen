/**
 * Recommendation Engine - Genera recomendaciones basadas en patrones de consumo
 */
const { query } = require('../database');

/**
 * Analiza patrones de consumo y genera recomendaciones contextuales
 */
async function generateSmartRecommendations() {
  const recommendations = [];

  const sensorsResult = await query(
    `SELECT id, type FROM sensors WHERE type IN ('electricity', 'water_gray') AND is_active = true`
  );
  const electricitySensor = sensorsResult.rows.find(s => s.type === 'electricity');
  const waterSensor = sensorsResult.rows.find(s => s.type === 'water_gray');

  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  // Consumo nocturno (22:00 - 06:00) vs diurno
  if (electricitySensor) {
    const nightHours = [22, 23, 0, 1, 2, 3, 4, 5];
    let nightTotal = 0;
    let dayTotal = 0;

    for (let day = 0; day < 7; day++) {
      const dayStart = new Date(sevenDaysAgo);
      dayStart.setDate(dayStart.getDate() + day);
      for (let hour = 0; hour < 24; hour++) {
        const hStart = new Date(dayStart);
        hStart.setHours(hour, 0, 0, 0);
        const hEnd = new Date(hStart);
        hEnd.setHours(hour + 1, 0, 0, 0);
        const r = await query(
          `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
          [electricitySensor.id, hStart, hEnd]
        );
        const val = parseFloat(r.rows[0]?.total || 0);
        if (nightHours.includes(hour)) {
          nightTotal += val;
        } else {
          dayTotal += val;
        }
      }
    }

    const nightShare = nightTotal + dayTotal > 0 ? (nightTotal / (nightTotal + dayTotal)) * 100 : 0;
    if (nightShare > 35) {
      recommendations.push({
        type: 'electricity',
        title: 'Consumo nocturno elevado',
        description: `El ${nightShare.toFixed(0)}% de tu consumo eléctrico ocurre de noche. Revisa electrodomésticos en standby y considera programar lavadoras para horarios diurnos.`,
        impact: 'Alto',
        estimatedSavings: 'Hasta 15% menos kWh'
      });
    }
  }

  // Picos de consumo
  if (electricitySensor) {
    const hourly = [];
    for (let hour = 0; hour < 24; hour++) {
      let sum = 0;
      for (let day = 0; day < 7; day++) {
        const d = new Date(sevenDaysAgo);
        d.setDate(d.getDate() + day);
        d.setHours(hour, 0, 0, 0);
        const dEnd = new Date(d);
        dEnd.setHours(hour + 1, 0, 0, 0);
        const r = await query(
          `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
           WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
          [electricitySensor.id, d, dEnd]
        );
        sum += parseFloat(r.rows[0]?.total || 0);
      }
      hourly.push({ hour, sum });
    }
    const maxHour = hourly.reduce((a, b) => (a.sum > b.sum ? a : b), { hour: 12, sum: 0 });
    if (maxHour.sum > 0) {
      const peakLabel = maxHour.hour >= 6 && maxHour.hour <= 12 ? 'mañana' : maxHour.hour >= 13 && maxHour.hour <= 19 ? 'tarde' : 'noche';
      recommendations.push({
        type: 'electricity',
        title: `Pico de consumo en la ${peakLabel}`,
        description: `Tu mayor consumo está entre ${maxHour.hour}:00 y ${maxHour.hour + 1}:00. Considera desplazar tareas de alto consumo (secadora, plancha) a horarios de menor demanda energética.`,
        impact: 'Medio',
        estimatedSavings: 'Reducción de picos de demanda'
      });
    }
  }

  // Consumo de agua
  if (waterSensor) {
    const waterResult = await query(
      `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
       WHERE sensor_id = $1 AND timestamp >= $2`,
      [waterSensor.id, sevenDaysAgo]
    );
    const totalLiters = parseFloat(waterResult.rows[0]?.total || 0);
    const avgPerDay = totalLiters / 7;
    if (avgPerDay > 200) {
      recommendations.push({
        type: 'water_gray',
        title: 'Consumo de agua superior al promedio',
        description: `Promedias ${Math.round(avgPerDay)} litros/día. Revisa fugas, regaderas de bajo flujo y cierra la llave al lavar platos o cepillarte.`,
        impact: 'Alto',
        estimatedSavings: 'Hasta 30% en consumo'
      });
    }
  }

  // Comparativa con semana anterior
  if (electricitySensor) {
    const fourteenDaysAgo = new Date(sevenDaysAgo);
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 7);
    const currWeek = await query(
      `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
       WHERE sensor_id = $1 AND timestamp >= $2`,
      [electricitySensor.id, sevenDaysAgo]
    );
    const prevWeek = await query(
      `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
       WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
      [electricitySensor.id, fourteenDaysAgo, sevenDaysAgo]
    );
    const curr = parseFloat(currWeek.rows[0]?.total || 0);
    const prev = parseFloat(prevWeek.rows[0]?.total || 0);
    if (prev > 0) {
      const changePct = ((curr - prev) / prev) * 100;
      if (changePct > 15) {
        recommendations.push({
          type: 'electricity',
          title: 'Aumento de consumo eléctrico',
          description: `Tu consumo subió ${changePct.toFixed(0)}% respecto a la semana pasada. Revisa si hay equipos nuevos o cambios en tus hábitos.`,
          impact: 'Alto',
          estimatedSavings: 'Recuperar niveles anteriores'
        });
      } else if (changePct < -10) {
        recommendations.push({
          type: 'general',
          title: '¡Buen trabajo!',
          description: `Redujiste tu consumo eléctrico ${Math.abs(changePct).toFixed(0)}% vs la semana anterior. Sigue así.`,
          impact: 'Positivo',
          estimatedSavings: null
        });
      }
    }
  }

  return recommendations;
}

module.exports = {
  generateSmartRecommendations
};
