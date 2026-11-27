const { setupTotp, enableTotp, verifyTotp, createApiKey } = require('../services/security-advanced.service');
const { query } = require('../database');

async function totpSetup(req, res, next) {
  try {
    const data = await setupTotp(req.user.id);
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
}

async function totpEnable(req, res, next) {
  try {
    const { token } = req.body;
    const result = await enableTotp(req.user.id, token);
    if (!result) return res.status(400).json({ success: false, message: 'Código inválido' });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

async function totpVerify(req, res, next) {
  try {
    const { token } = req.body;
    const ok = await verifyTotp(req.user.id, token);
    res.json({ success: ok });
  } catch (err) {
    next(err);
  }
}

async function createKey(req, res, next) {
  try {
    const { name, scopes } = req.body;
    const key = await createApiKey(req.user.id, name || 'Integration', scopes || ['read']);
    res.status(201).json({ success: true, ...key, warning: 'Guarde la clave; no se mostrará de nuevo.' });
  } catch (err) {
    next(err);
  }
}

async function listKeys(req, res, next) {
  try {
    const res2 = await query(
      `SELECT id, name, key_prefix, scopes, last_used_at, created_at, revoked_at
       FROM api_keys WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.user.id]
    ).catch(() => ({ rows: [] }));
    res.json({ success: true, keys: res2.rows });
  } catch (err) {
    next(err);
  }
}

module.exports = { totpSetup, totpEnable, totpVerify, createKey, listKeys };
