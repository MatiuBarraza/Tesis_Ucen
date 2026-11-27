/**
 * Users Controller (administración de usuarios - solo admin)
 */
const { query } = require('../database');
const { AppError } = require('../middleware/errorHandler.middleware');
const bcrypt = require('bcryptjs');

const getAllUsers = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT u.id, u.username, u.email, u.display_name, u.created_at,
              COALESCE(
                (SELECT r.name FROM roles r 
                 JOIN user_roles ur ON r.id = ur.role_id 
                 WHERE ur.user_id = u.id 
                 ORDER BY CASE r.name WHEN 'admin' THEN 1 WHEN 'resident' THEN 2 WHEN 'viewer' THEN 3 ELSE 4 END
                 LIMIT 1),
                'resident'
              ) as role
       FROM users u 
       ORDER BY u.created_at DESC`
    );
    
    res.json({ users: result.rows });
  } catch (error) {
    next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const { username, email, password, display_name, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const finalDisplayName = display_name || username;
    const userRole = role || 'resident';
    
    const result = await query(
      'INSERT INTO users (username, email, password, display_name) VALUES ($1, $2, $3, $4) RETURNING id, username, email, display_name, created_at',
      [username, email, hashedPassword, finalDisplayName]
    );
    
    // Asignar rol especificado o resident por defecto
    const roleResult = await query('SELECT id FROM roles WHERE name = $1', [userRole]);
    if (roleResult.rows.length > 0) {
      await query(
        'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [result.rows[0].id, roleResult.rows[0].id]
      );
    } else {
      // Fallback a resident si el rol no existe
      const residentRole = await query('SELECT id FROM roles WHERE name = $1', ['resident']);
      if (residentRole.rows.length > 0) {
        await query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [result.rows[0].id, residentRole.rows[0].id]
        );
      }
    }
    
    res.status(201).json({ success: true, user: result.rows[0] });
  } catch (error) {
    if (error.code === '23505') {
      return next(new AppError('El usuario o correo ya existe', 400));
    }
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { email, username, display_name } = req.body;
    const userId = parseInt(req.params.id);
    const updates = [];
    const values = [];
    let paramIndex = 1;
    
    if (email !== undefined) {
      updates.push(`email = $${paramIndex}`);
      values.push(email);
      paramIndex++;
    }
    
    if (username !== undefined) {
      updates.push(`username = $${paramIndex}`);
      values.push(username.trim());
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
    values.push(userId);
    
    const queryText = `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, username, email, display_name, created_at`;
    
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

const changeUserRole = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);
    const { role } = req.body;
    
    if (!role || !['admin', 'resident', 'viewer'].includes(role)) {
      return next(new AppError('Rol inválido. Debe ser: admin, resident o viewer', 400));
    }
    
    // Verificar que el usuario existe
    const userCheck = await query('SELECT id, username FROM users WHERE id = $1', [userId]);
    if (userCheck.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }
    
    // Obtener el ID del rol
    const roleResult = await query('SELECT id FROM roles WHERE name = $1', [role]);
    if (roleResult.rows.length === 0) {
      return next(new AppError('Rol no encontrado en el sistema', 500));
    }
    
    const roleId = roleResult.rows[0].id;
    
    // Eliminar todos los roles actuales del usuario
    await query('DELETE FROM user_roles WHERE user_id = $1', [userId]);
    
    // Asignar el nuevo rol
    await query(
      'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
      [userId, roleId]
    );
    
    // Obtener el usuario actualizado con su nuevo rol
    const updatedUser = await query(
      `SELECT u.id, u.username, u.email, u.created_at,
              COALESCE(
                (SELECT r.name FROM roles r 
                 JOIN user_roles ur ON r.id = ur.role_id 
                 WHERE ur.user_id = u.id 
                 ORDER BY CASE r.name WHEN 'admin' THEN 1 WHEN 'resident' THEN 2 WHEN 'viewer' THEN 3 ELSE 4 END
                 LIMIT 1),
                'resident'
              ) as role
       FROM users u 
       WHERE u.id = $1`,
      [userId]
    );
    
    res.json({ 
      success: true, 
      message: `Rol actualizado a ${role === 'admin' ? 'Administrador' : role === 'resident' ? 'Residente' : 'Visualizador'}`,
      user: updatedUser.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);
    
    if (userId === req.user.id) {
      return next(new AppError('No puedes eliminar tu propio usuario', 400));
    }
    
    const result = await query('DELETE FROM users WHERE id = $1 RETURNING id', [userId]);
    
    if (result.rows.length === 0) {
      return next(new AppError('Usuario no encontrado', 404));
    }
    
    res.json({ success: true, message: 'Usuario eliminado correctamente' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  createUser,
  updateUser,
  changeUserRole,
  deleteUser
};
