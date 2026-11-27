/**
 * User Controller (perfil del usuario autenticado)
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');
const authService = require('../services/auth.service');
const { getEnabledModules } = require('../middleware/auth.middleware');

const getProfile = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, username, email, display_name, created_at, avatar_url FROM users WHERE id = $1',
      [req.user.id]
    );
    
    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }
    
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

/**
 * Devuelve el usuario actual con rol y módulos habilitados (para menú y permisos en el cliente).
 */
const getMe = async (req, res, next) => {
  try {
    const result = await query(
      'SELECT id, username, email, display_name, created_at, avatar_url FROM users WHERE id = $1',
      [req.user.id]
    );
    
    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }
    
    const user = result.rows[0];
    const modules = getEnabledModules(req.user.permissions || {});
    
    res.json({
      user,
      role: req.user.role,
      modules
    });
  } catch (error) {
    next(error);
  }
};

const updateAvatar = async (req, res, next) => {
  try {
    const { avatar } = req.body;

    if (!avatar || typeof avatar !== 'string') {
      return next(new AppError('Avatar requerido', 400));
    }

    // Only allow safe image mime types (data URLs)
    const allowed = ['data:image/png;base64,', 'data:image/jpeg;base64,', 'data:image/webp;base64,'];
    const prefix = allowed.find(p => avatar.startsWith(p));
    if (!prefix) {
      return next(new AppError('Formato de imagen no permitido. Usa PNG/JPG/WEBP.', 400));
    }

    // Size guard: ~350KB decoded max (dataURL expands ~33%)
    const b64 = avatar.slice(prefix.length);
    const approxBytes = Math.floor((b64.length * 3) / 4);
    const MAX_BYTES = 350 * 1024;
    if (approxBytes > MAX_BYTES) {
      return next(new AppError('La imagen es demasiado pesada. Máximo 350KB.', 400));
    }

    const result = await query(
      'UPDATE users SET avatar_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, username, email, created_at, avatar_url',
      [avatar, req.user.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }

    res.json({ success: true, user: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

const deleteAvatar = async (req, res, next) => {
  try {
    const result = await query(
      'UPDATE users SET avatar_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING id, username, email, created_at, avatar_url',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }

    res.json({ success: true, user: result.rows[0] });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { email, display_name } = req.body;
    const updates = [];
    const values = [];
    let paramIndex = 1;
    
    if (email !== undefined) {
      updates.push(`email = $${paramIndex}`);
      values.push(email);
      paramIndex++;
    }
    
    if (display_name !== undefined) {
      updates.push(`display_name = $${paramIndex}`);
      values.push(display_name.trim());
      paramIndex++;
    }
    
    if (updates.length === 0) {
      return next(new AppError('No se proporcionaron campos para actualizar', 400));
    }
    
    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(req.user.id);
    
    const queryText = `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, username, email, display_name, created_at, avatar_url`;
    
    const result = await query(queryText, values);
    
    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }
    
    res.json({ success: true, user: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      const field = error.constraint.includes('username') ? 'nombre de usuario' : 'correo electrónico';
      return next(new AppError(`El ${field} ya está en uso`, 400));
    }
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    await authService.changePassword(req.user.id, currentPassword, newPassword);
    res.json({ success: true, message: 'Contraseña actualizada correctamente' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  getMe,
  updateAvatar,
  deleteAvatar,
  updateProfile,
  changePassword
};
