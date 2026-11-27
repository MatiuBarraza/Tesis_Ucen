/**
 * Goals Controller - Metas de ahorro y gamificación
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');

/**
 * GET /api/goals - Listar metas del usuario actual (o todas si admin)
 */
const getGoals = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let result;
    if (userRole === 'admin') {
      result = await query(`
        SELECT g.*, u.username, u.display_name
        FROM user_savings_goals g
        JOIN users u ON g.user_id = u.id
        ORDER BY g.created_at DESC
      `);
    } else {
      result = await query(
        `SELECT * FROM user_savings_goals WHERE user_id = $1 ORDER BY created_at DESC`,
        [userId]
      );
    }

    res.json({ goals: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/goals/progress - Progreso de metas del usuario
 */
const getGoalsProgress = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const goalsResult = await query(
      `SELECT * FROM user_savings_goals WHERE user_id = $1 AND achieved = false ORDER BY created_at DESC`,
      [userId]
    );

    const sensorsResult = await query(
      `SELECT id, type FROM sensors WHERE type IN ('electricity', 'water_gray') AND is_active = true`
    );
    const electricitySensor = sensorsResult.rows.find(s => s.type === 'electricity');
    const waterSensor = sensorsResult.rows.find(s => s.type === 'water_gray');

    const progress = [];
    const now = new Date();

    for (const goal of goalsResult.rows) {
      const periodDays = goal.period_days || 30;
      const startCurrent = new Date(now);
      startCurrent.setDate(startCurrent.getDate() - periodDays);
      startCurrent.setHours(0, 0, 0, 0);

      const startPrevious = new Date(startCurrent);
      startPrevious.setDate(startPrevious.getDate() - periodDays);

      let currentTotal = 0;
      let previousTotal = 0;

      if (goal.type === 'electricity' || goal.type === 'both') {
        if (electricitySensor) {
          const curr = await query(
            `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
             WHERE sensor_id = $1 AND timestamp >= $2`,
            [electricitySensor.id, startCurrent]
          );
          const prev = await query(
            `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
             WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
            [electricitySensor.id, startPrevious, startCurrent]
          );
          currentTotal += parseFloat(curr.rows[0]?.total || 0);
          previousTotal += parseFloat(prev.rows[0]?.total || 0);
        }
      }
      if (goal.type === 'water_gray' || goal.type === 'both') {
        if (waterSensor) {
          const curr = await query(
            `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
             WHERE sensor_id = $1 AND timestamp >= $2`,
            [waterSensor.id, startCurrent]
          );
          const prev = await query(
            `SELECT COALESCE(SUM(value), 0) as total FROM sensor_readings 
             WHERE sensor_id = $1 AND timestamp >= $2 AND timestamp < $3`,
            [waterSensor.id, startPrevious, startCurrent]
          );
          currentTotal += parseFloat(curr.rows[0]?.total || 0);
          previousTotal += parseFloat(prev.rows[0]?.total || 0);
        }
      }

      const targetPercent = parseFloat(goal.target_percent);
      const reductionNeeded = previousTotal * (targetPercent / 100);
      const actualReduction = previousTotal - currentTotal;
      const progressPercent = previousTotal > 0
        ? Math.min(100, Math.round((actualReduction / reductionNeeded) * 100))
        : 0;
      const achieved = actualReduction >= reductionNeeded && previousTotal > 0;

      if (achieved && !goal.achieved) {
        await query(
          `UPDATE user_savings_goals SET achieved = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [goal.id]
        );
        const badgeName = goal.type === 'both' ? 'Ahorrador total' : goal.type === 'electricity' ? 'Ahorrador eléctrico' : 'Ahorrador de agua';
        await query(
          `INSERT INTO user_badges (user_id, badge_type, badge_name)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id, badge_type) DO NOTHING`,
          [userId, `goal_${goal.type}_${goal.id}`, badgeName]
        );
      }

      progress.push({
        goal,
        currentTotal: Math.round(currentTotal * 100) / 100,
        previousTotal: Math.round(previousTotal * 100) / 100,
        targetPercent,
        progressPercent,
        achieved
      });
    }

    const badgesResult = await query(
      `SELECT * FROM user_badges WHERE user_id = $1 ORDER BY earned_at DESC`,
      [userId]
    );

    res.json({
      progress,
      badges: badgesResult.rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/goals - Crear meta (usuario o admin para otro usuario)
 */
const createGoal = async (req, res, next) => {
  try {
    const userRole = req.user.role;
    let userId = req.user.id;
    if (userRole === 'admin' && req.body.user_id) {
      userId = parseInt(req.body.user_id, 10);
    }

    const { type, target_percent, description, period_days } = req.body;
    const targetPercent = parseFloat(target_percent) || 10;
    const periodDays = parseInt(period_days, 10) || 30;

    const result = await query(
      `INSERT INTO user_savings_goals (user_id, type, target_percent, description, period_days)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, type || 'electricity', targetPercent, description || null, periodDays]
    );

    res.status(201).json({ goal: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/goals/:id - Eliminar meta
 */
const deleteGoal = async (req, res, next) => {
  try {
    const goalId = parseInt(req.params.id, 10);
    const userId = req.user.id;
    const userRole = req.user.role;

    const existing = await query('SELECT * FROM user_savings_goals WHERE id = $1', [goalId]);
    if (existing.rows.length === 0) {
      return next(new AppError('Meta no encontrada', 404));
    }
    if (userRole !== 'admin' && existing.rows[0].user_id !== userId) {
      return next(new AppError('No puedes eliminar metas de otros usuarios', 403));
    }

    await query('DELETE FROM user_savings_goals WHERE id = $1', [goalId]);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getGoals,
  getGoalsProgress,
  createGoal,
  deleteGoal
};
