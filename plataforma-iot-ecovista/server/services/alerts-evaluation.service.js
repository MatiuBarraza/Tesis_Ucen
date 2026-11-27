/**
 * Evaluación automática de umbrales de alerta
 */
const { query } = require('../database');
const { emitAlertNew } = require('./realtime.service');
const { dispatchAlert } = require('./alert-dispatch.service');

const runAlertThresholdEvaluation = async () => {
  const thresholdsResult = await query(
    `SELECT * FROM alert_thresholds WHERE is_active = true`
  );

  const sensorsResult = await query('SELECT id, type, unit FROM sensors WHERE is_active = true');
  const sensorsById = {};
  sensorsResult.rows.forEach((s) => {
    sensorsById[s.id] = s;
  });

  const now = new Date();
  let evaluated = 0;

  for (const th of thresholdsResult.rows) {
    const sensorId = th.sensor_id;
    if (!sensorId) continue;

    const sensor = sensorsById[sensorId];
    if (!sensor) continue;

    let startDate;
    if (th.threshold_type === 'daily') {
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
    } else if (th.threshold_type === 'weekly') {
      startDate = new Date(now);
      startDate.setDate(startDate.getDate() - 7);
    } else {
      startDate = new Date(now);
      startDate.setMonth(startDate.getMonth() - 1);
    }

    const sumResult = await query(
      `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
       WHERE sensor_id = $1 AND timestamp >= $2`,
      [sensorId, startDate]
    );
    const currentValue = parseFloat(sumResult.rows[0]?.total || 0);
    const limitVal = parseFloat(th.value_limit);

    if (currentValue > limitVal) {
      const ins = await query(
        `INSERT INTO alert_history (threshold_id, sensor_id, user_id, value_observed, limit_value)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [th.id, sensorId, th.user_id, currentValue, limitVal]
      );
      const alertPayload = {
        id: ins.rows[0].id,
        type: 'threshold',
        title: `Umbral superado — sensor ${sensorId}`,
        message: `Valor: ${currentValue} (límite: ${limitVal})`,
        severity: 'warning',
      };
      emitAlertNew(alertPayload);
      if (th.user_id) {
        const userRes = await query(`SELECT email FROM users WHERE id = $1`, [th.user_id]).catch(() => ({ rows: [] }));
        if (userRes.rows[0]?.email) {
          await dispatchAlert({ ...alertPayload, email: userRes.rows[0].email }, ['email']).catch(() => {});
        }
      }
      evaluated += 1;
    }
  }

  return { evaluated };
};

module.exports = { runAlertThresholdEvaluation };
