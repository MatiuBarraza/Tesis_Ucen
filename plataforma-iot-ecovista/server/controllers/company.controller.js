/**
 * Company Settings Controller (Gestión de empresa / Ajustes generales)
 * Solo administradores. Una sola fila en company_settings (id=1).
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');

const SETTINGS_ID = 1;

const getSettings = async (req, res, next) => {
  try {
    let result = await query(
      'SELECT * FROM company_settings WHERE id = $1',
      [SETTINGS_ID]
    );
    if (result.rows.length === 0) {
      await query(
        `INSERT INTO company_settings (id, empresa, direccion, telefonos, identificacion, zona_horaria, imagen_login, validar_cedula)
         VALUES ($1, '', '', '', '', 'America/Santiago', 'login-bg-6.jpg', true)
         ON CONFLICT (id) DO NOTHING`,
        [SETTINGS_ID]
      );
      result = await query('SELECT * FROM company_settings WHERE id = $1', [SETTINGS_ID]);
    }
    if (result.rows.length === 0) {
      return next(new AppError('Configuración de empresa no encontrada', 404));
    }
    const row = result.rows[0];
    const toArray = (v) => (Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []));
    const settings = {
      empresaData: {
        empresa: row.empresa || '',
        direccion: row.direccion || '',
        telefonos: row.telefonos || '',
        identificacion: row.identificacion || ''
      },
      notificaciones: {
        correoEmisorRouter: toArray(row.correo_emisor_router),
        movilEmisorRouter: row.movil_emisor_router || '',
        correoReportePago: toArray(row.correo_reportepago)
      },
      configBasica: {
        zonaHoraria: row.zona_horaria || 'America/Santiago',
        emailBackup: row.email_backup || '',
        emailSoporte: row.email_soporte || '',
        emailFacturacion: row.email_facturacion || '',
        validarCedula: row.validar_cedula !== false
      },
      loginImage: row.imagen_login || 'login-bg-6.jpg',
      logoPrincipalUrl: row.logo_principal_url || '',
      logoFacturasUrl: row.logo_facturas_url || ''
    };
    res.json(settings);
  } catch (error) {
    next(error);
  }
};

const updateSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (body.empresaData) {
      const d = body.empresaData;
      if (d.empresa !== undefined) { updates.push(`empresa = $${paramIndex++}`); values.push(d.empresa); }
      if (d.direccion !== undefined) { updates.push(`direccion = $${paramIndex++}`); values.push(d.direccion); }
      if (d.telefonos !== undefined) { updates.push(`telefonos = $${paramIndex++}`); values.push(d.telefonos); }
      if (d.identificacion !== undefined) { updates.push(`identificacion = $${paramIndex++}`); values.push(d.identificacion); }
    }
    if (body.notificaciones) {
      const n = body.notificaciones;
      if (n.correoEmisorRouter !== undefined) { updates.push(`correo_emisor_router = $${paramIndex++}`); values.push(JSON.stringify(n.correoEmisorRouter)); }
      if (n.movilEmisorRouter !== undefined) { updates.push(`movil_emisor_router = $${paramIndex++}`); values.push(n.movilEmisorRouter); }
      if (n.correoReportePago !== undefined) { updates.push(`correo_reportepago = $${paramIndex++}`); values.push(JSON.stringify(n.correoReportePago)); }
    }
    if (body.configBasica) {
      const c = body.configBasica;
      if (c.zonaHoraria !== undefined) { updates.push(`zona_horaria = $${paramIndex++}`); values.push(c.zonaHoraria); }
      if (c.emailBackup !== undefined) { updates.push(`email_backup = $${paramIndex++}`); values.push(c.emailBackup); }
      if (c.emailSoporte !== undefined) { updates.push(`email_soporte = $${paramIndex++}`); values.push(c.emailSoporte); }
      if (c.emailFacturacion !== undefined) { updates.push(`email_facturacion = $${paramIndex++}`); values.push(c.emailFacturacion); }
      if (c.validarCedula !== undefined) { updates.push(`validar_cedula = $${paramIndex++}`); values.push(!!c.validarCedula); }
    }
    if (body.loginImage !== undefined) {
      updates.push(`imagen_login = $${paramIndex++}`);
      values.push(body.loginImage);
    }
    if (body.logoPrincipalUrl !== undefined) {
      updates.push(`logo_principal_url = $${paramIndex++}`);
      values.push(body.logoPrincipalUrl);
    }
    if (body.logoFacturasUrl !== undefined) {
      updates.push(`logo_facturas_url = $${paramIndex++}`);
      values.push(body.logoFacturasUrl);
    }

    if (updates.length === 0) {
      return res.json({ success: true, message: 'Sin cambios' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(SETTINGS_ID);
    const sql = `UPDATE company_settings SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id`;
    await query(sql, values);

    // Devolver la configuración completa guardada (misma estructura que GET)
    const result = await query('SELECT * FROM company_settings WHERE id = $1', [SETTINGS_ID]);
    const row = result.rows[0];
    const toArray = (v) => (Array.isArray(v) ? v : (v && typeof v === 'object' ? Object.values(v) : []));
    const settings = {
      empresaData: {
        empresa: row.empresa || '',
        direccion: row.direccion || '',
        telefonos: row.telefonos || '',
        identificacion: row.identificacion || ''
      },
      notificaciones: {
        correoEmisorRouter: toArray(row.correo_emisor_router),
        movilEmisorRouter: row.movil_emisor_router || '',
        correoReportePago: toArray(row.correo_reportepago)
      },
      configBasica: {
        zonaHoraria: row.zona_horaria || 'America/Santiago',
        emailBackup: row.email_backup || '',
        emailSoporte: row.email_soporte || '',
        emailFacturacion: row.email_facturacion || '',
        validarCedula: row.validar_cedula !== false
      },
      loginImage: row.imagen_login || 'login-bg-6.jpg',
      logoPrincipalUrl: row.logo_principal_url || '',
      logoFacturasUrl: row.logo_facturas_url || ''
    };
    res.json({ success: true, message: 'Cambios guardados', settings });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings
};
