/**
 * GET /api/dashboard/professional — panel agregado para administradores
 */
const sensorsController = require('./sensors.controller');
const {
  buildInsightsFromDeltas,
  computeSavingsSnapshot,
  computeAlertSummary,
  computeBenchmarkSummary,
  computeSustainabilitySnapshot,
} = require('../services/dashboard-insights.service');

const getProfessionalDashboard = async (req, res, next) => {
  try {
    const timeframe = req.query.timeframe || '30';
    const days = parseInt(timeframe, 10) || 30;

    let dashboardPayload = null;
    const mockRes = {
      json: (body) => {
        dashboardPayload = body;
      },
      status: () => mockRes,
    };

    await sensorsController.getDashboard(req, mockRes, (err) => {
      if (err) throw err;
    });
    if (!dashboardPayload) {
      return res.status(502).json({ message: 'No se pudo obtener el resumen del panel' });
    }

    const savings = await computeSavingsSnapshot(days);
    const alertSummary = await computeAlertSummary();
    const benchmarkSummary = await computeBenchmarkSummary(days);
    const sustainabilitySnapshot = await computeSustainabilitySnapshot();
    const insights = buildInsightsFromDeltas(savings.changePercent);

    res.json({
      ...dashboardPayload,
      savings,
      insights,
      alertSummary,
      benchmarkSummary,
      sustainabilitySnapshot,
      comparison: savings.comparison,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getProfessionalDashboard };
