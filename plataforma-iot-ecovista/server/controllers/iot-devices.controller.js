/**
 * IoT Devices Controller - Inventario de dispositivos IoT
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');

const getAll = async (req, res, next) => {
  try {
    const { type, status, page = 1, perPage = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(perPage);
    const limit = Math.min(parseInt(perPage) || 20, 100);

    const conditions = [];
    const params = [];
    let paramIndex = 1;

    if (type) { conditions.push(`d.type = $${paramIndex++}`); params.push(type); }
    if (status) { conditions.push(`d.status = $${paramIndex++}`); params.push(status); }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countResult = await query(
      `SELECT COUNT(*)::int AS total FROM iot_devices d ${whereClause}`,
      params
    );
    const total = countResult.rows[0]?.total ?? 0;

    params.push(limit, offset);
    const result = await query(
      `SELECT d.*
       FROM iot_devices d
       ${whereClause}
       ORDER BY d.updated_at DESC
       LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.json({ devices: result.rows, pagination: { page: parseInt(page), perPage: limit, total } });
  } catch (error) {
    next(error);
  }
};

const getById = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const result = await query(
      `SELECT d.*
       FROM iot_devices d
       WHERE d.id = $1`,
      [id]
    );
    if (result.rows.length === 0) return next(new AppError('Dispositivo no encontrado', 404));
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

const create = async (req, res, next) => {
  try {
    const { sensor_id, name, type, manufacturer, model, serial, firmware_version, install_date, warranty_until, status } = req.body;
    const result = await query(
      `INSERT INTO iot_devices (sensor_id, name, type, manufacturer, model, serial, firmware_version, install_date, warranty_until, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [sensor_id || null, name, type || 'sensor', manufacturer || null, model || null, serial || null, firmware_version || null, install_date || null, warranty_until || null, status || 'active']
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23503') return next(new AppError('Sensor no válido', 400));
    next(error);
  }
};

const update = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const { sensor_id, name, type, manufacturer, model, serial, firmware_version, install_date, warranty_until, status } = req.body;
    const result = await query(
      `UPDATE iot_devices SET
        sensor_id = COALESCE($2, sensor_id),
        name = COALESCE($3, name),
        type = COALESCE($4, type),
        manufacturer = COALESCE($5, manufacturer),
        model = COALESCE($6, model),
        serial = COALESCE($7, serial),
        firmware_version = COALESCE($8, firmware_version),
        install_date = COALESCE($9, install_date),
        warranty_until = COALESCE($10, warranty_until),
        status = COALESCE($11, status),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 RETURNING *`,
      [id, sensor_id, name, type, manufacturer, model, serial, firmware_version, install_date, warranty_until, status]
    );
    if (result.rows.length === 0) return next(new AppError('Dispositivo no encontrado', 404));
    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === '23514') return next(new AppError('Valor de status no válido', 400));
    next(error);
  }
};

const remove = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const result = await query('DELETE FROM iot_devices WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) return next(new AppError('Dispositivo no encontrado', 404));
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const { status } = req.body;
    if (!['active', 'maintenance', 'offline', 'retired'].includes(status)) {
      return next(new AppError('Status no válido', 400));
    }
    const result = await query(
      'UPDATE iot_devices SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
      [id, status]
    );
    if (result.rows.length === 0) return next(new AppError('Dispositivo no encontrado', 404));
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

const updateFirmware = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const { firmware_version } = req.body;
    const result = await query(
      'UPDATE iot_devices SET firmware_version = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING *',
      [id, firmware_version || null]
    );
    if (result.rows.length === 0) return next(new AppError('Dispositivo no encontrado', 404));
    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAll, getById, create, update, remove, updateStatus, updateFirmware };
