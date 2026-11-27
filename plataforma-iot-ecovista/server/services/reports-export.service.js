const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const Handlebars = require('handlebars');
const { query } = require('../database');

const REPORT_TEMPLATE = Handlebars.compile(`
EcoVista — Informe de consumo
Período: {{period}}
Generado: {{generatedAt}}

Electricidad: {{electricity}} kWh
Agua: {{water}} L
CO2e estimado: {{co2e}} kg

{{#if insights}}
Insights:
{{#each insights}}
- {{this}}
{{/each}}
{{/if}}
`);

async function gatherReportData(startDate, endDate) {
  const res = await query(
    `SELECT s.type, SUM(sr.value) as total
     FROM sensor_readings sr
     JOIN sensors s ON s.id = sr.sensor_id
     WHERE sr.timestamp >= $1 AND sr.timestamp <= $2
     GROUP BY s.type`,
    [startDate, endDate]
  );
  const byType = {};
  res.rows.forEach((r) => { byType[r.type] = parseFloat(r.total) || 0; });
  const electricity = byType.electricity || 0;
  const water = byType.water_gray || 0;
  const co2e = electricity * 0.4 + (water / 1000) * 0.344;
  return { electricity, water, co2e: Math.round(co2e * 100) / 100 };
}

async function generatePdfReport({ startDate, endDate, period = 'custom' }) {
  const data = await gatherReportData(startDate, endDate);
  const text = REPORT_TEMPLATE({
    period: `${startDate} — ${endDate}`,
    generatedAt: new Date().toISOString(),
    electricity: data.electricity,
    water: data.water,
    co2e: data.co2e,
    insights: [],
  });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.fontSize(20).text('EcoVista — Informe', { underline: true });
    doc.moveDown();
    doc.fontSize(11).text(text);
    doc.end();
  });
}

async function generateExcelReport({ startDate, endDate }) {
  const data = await gatherReportData(startDate, endDate);
  const readings = await query(
    `SELECT s.name, s.type, sr.value, sr.timestamp
     FROM sensor_readings sr
     JOIN sensors s ON s.id = sr.sensor_id
     WHERE sr.timestamp >= $1 AND sr.timestamp <= $2
     ORDER BY sr.timestamp DESC LIMIT 5000`,
    [startDate, endDate]
  );

  const wb = new ExcelJS.Workbook();
  const summary = wb.addWorksheet('Resumen');
  summary.addRow(['Métrica', 'Valor']);
  summary.addRow(['Electricidad (kWh)', data.electricity]);
  summary.addRow(['Agua (L)', data.water]);
  summary.addRow(['CO2e (kg)', data.co2e]);

  const detail = wb.addWorksheet('Lecturas');
  detail.addRow(['Sensor', 'Tipo', 'Valor', 'Fecha']);
  readings.rows.forEach((r) => {
    detail.addRow([r.name, r.type, r.value, r.timestamp]);
  });

  return wb.xlsx.writeBuffer();
}

module.exports = { generatePdfReport, generateExcelReport, gatherReportData };
