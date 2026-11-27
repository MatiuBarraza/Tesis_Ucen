const crypto = require('crypto');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { query } = require('../database');

async function setupTotp(userId) {
  const secret = speakeasy.generateSecret({ name: `EcoVista (${userId})`, length: 20 });
  await query(
    `INSERT INTO user_totp (user_id, secret, enabled)
     VALUES ($1, $2, false)
     ON CONFLICT (user_id) DO UPDATE SET secret = $2, enabled = false`,
    [userId, secret.base32]
  );
  const qrDataUrl = await QRCode.toDataURL(secret.otpauth_url);
  return { secret: secret.base32, qrDataUrl, otpauthUrl: secret.otpauth_url };
}

async function verifyTotp(userId, token) {
  const res = await query(`SELECT secret, enabled FROM user_totp WHERE user_id = $1`, [userId]);
  if (!res.rows[0]) return false;
  return speakeasy.totp.verify({ secret: res.rows[0].secret, encoding: 'base32', token, window: 1 });
}

async function enableTotp(userId, token) {
  const ok = await verifyTotp(userId, token);
  if (!ok) return false;
  const backupCodes = Array.from({ length: 8 }, () => crypto.randomBytes(4).toString('hex'));
  await query(
    `UPDATE user_totp SET enabled = true, backup_codes = $2 WHERE user_id = $1`,
    [userId, JSON.stringify(backupCodes)]
  );
  return { enabled: true, backupCodes };
}

async function createApiKey(userId, name, scopes = ['read']) {
  const raw = `ev_${crypto.randomBytes(24).toString('hex')}`;
  const keyHash = crypto.createHash('sha256').update(raw).digest('hex');
  const keyPrefix = raw.slice(0, 12);
  await query(
    `INSERT INTO api_keys (user_id, name, key_hash, key_prefix, scopes)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, name, keyHash, keyPrefix, JSON.stringify(scopes)]
  );
  return { key: raw, prefix: keyPrefix, scopes };
}

async function validateApiKey(rawKey) {
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
  const res = await query(
    `SELECT * FROM api_keys WHERE key_hash = $1 AND revoked_at IS NULL
     AND (expires_at IS NULL OR expires_at > NOW())`,
    [keyHash]
  );
  if (!res.rows[0]) return null;
  await query(`UPDATE api_keys SET last_used_at = NOW() WHERE id = $1`, [res.rows[0].id]);
  return res.rows[0];
}

module.exports = { setupTotp, verifyTotp, enableTotp, createApiKey, validateApiKey };
