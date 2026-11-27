const { generatePdfReport, generateExcelReport } = require('../services/reports-export.service');
const { sendEmail } = require('../services/email.service');
const { query } = require('../database');

async function exportPdf(req, res, next) {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const end = endDate || new Date().toISOString().split('T')[0];
    const buffer = await generatePdfReport({ startDate: start, endDate: end });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="ecovista-report-${start}-${end}.pdf"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

async function exportExcel(req, res, next) {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate || new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
    const end = endDate || new Date().toISOString().split('T')[0];
    const buffer = await generateExcelReport({ startDate: start, endDate: end });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="ecovista-report-${start}-${end}.xlsx"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
}

async function listScheduled(req, res, next) {
  try {
    const res2 = await query(
      `SELECT * FROM scheduled_reports WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    ).catch(() => ({ rows: [] }));
    res.json({ success: true, reports: res2.rows });
  } catch (err) {
    next(err);
  }
}

async function createScheduled(req, res, next) {
  try {
    const { name, report_type, schedule_cron, format, email_to } = req.body;
    const ins = await query(
      `INSERT INTO scheduled_reports (user_id, name, report_type, schedule_cron, format, email_to)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.user.id, name, report_type || 'consumption', schedule_cron || '0 8 * * 1', format || 'pdf', email_to]
    );
    res.status(201).json({ success: true, report: ins.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function runScheduledReports() {
  const due = await query(
    `SELECT * FROM scheduled_reports WHERE is_active = true
     AND (last_run_at IS NULL OR last_run_at < NOW() - INTERVAL '23 hours')
     LIMIT 10`
  ).catch(() => ({ rows: [] }));

  for (const report of due.rows) {
    const end = new Date().toISOString().split('T')[0];
    const start = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
    if (report.format === 'pdf') {
      const buffer = await generatePdfReport({ startDate: start, endDate: end });
      await sendEmail({
        to: report.email_to,
        subject: `[EcoVista] ${report.name}`,
        text: 'Informe adjunto generado automáticamente.',
        html: '<p>Informe EcoVista adjunto.</p>',
      });
    }
    await query(`UPDATE scheduled_reports SET last_run_at = NOW() WHERE id = $1`, [report.id]);
  }
}

module.exports = { exportPdf, exportExcel, listScheduled, createScheduled, runScheduledReports };
