const nodemailer = require('nodemailer');
const envConfig = require('../config/environment');
const logger = require('../utils/logger');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  const { email } = envConfig;
  if (!email?.host) {
    logger.warn('SMTP not configured — emails will be logged only');
    return null;
  }
  transporter = nodemailer.createTransport({
    host: email.host,
    port: email.port || 587,
    secure: email.secure || false,
    auth: email.user ? { user: email.user, pass: email.pass } : undefined,
  });
  return transporter;
}

async function sendEmail({ to, subject, text, html }) {
  const transport = getTransporter();
  const payload = { from: envConfig.email?.from || 'ecovista@localhost', to, subject, text, html };
  if (!transport) {
    logger.info('Email (dev mode)', payload);
    return { ok: true, dev: true };
  }
  const info = await transport.sendMail(payload);
  return { ok: true, messageId: info.messageId };
}

module.exports = { sendEmail, getTransporter };
