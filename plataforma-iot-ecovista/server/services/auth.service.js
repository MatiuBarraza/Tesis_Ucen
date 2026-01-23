/**
 * Servicio de autenticación
 */
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { query } = require('../database');
const { generateTokenPair } = require('../middleware/auth.middleware');
const passwordValidator = require('../utils/passwordValidator');
const logger = require('../utils/logger');
const { AppError } = require('../middleware/errorHandler.middleware');

class AuthService {
  /**
   * Autentica un usuario
   */
  async login(username, password, ipAddress) {
    // Buscar usuario
    const userResult = await query(
      `SELECT u.id, u.username, u.email, u.password, u.created_at,
              COALESCE(
                (SELECT r.name FROM roles r 
                 JOIN user_roles ur ON r.id = ur.role_id 
                 WHERE ur.user_id = u.id LIMIT 1),
                'resident'
              ) as role
       FROM users u 
       WHERE u.username = $1 OR u.email = $1`,
      [username]
    );

    if (userResult.rows.length === 0) {
      // Registrar intento fallido
      await this.recordFailedAttempt(username, ipAddress);
      throw new AppError('Credenciales inválidas', 401);
    }

    const user = userResult.rows[0];

    // Verificar si la cuenta está bloqueada
    const isLocked = await this.isAccountLocked(user.id);
    if (isLocked) {
      throw new AppError('Cuenta bloqueada temporalmente. Intenta más tarde.', 423);
    }

    // Verificar contraseña
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      await this.recordFailedAttempt(username, ipAddress, user.id);
      throw new AppError('Credenciales inválidas', 401);
    }

    // Limpiar intentos fallidos
    await this.clearFailedAttempts(user.id);

    // Generar tokens
    const tokens = generateTokenPair(user);

    // Registrar login exitoso
    logger.info('Login exitoso', {
      userId: user.id,
      username: user.username,
      ip: ipAddress
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      },
      ...tokens
    };
  }

  /**
   * Registra un intento fallido de login
   */
  async recordFailedAttempt(username, ipAddress, userId = null) {
    try {
      await query(
        `INSERT INTO login_attempts (user_id, username, ip_address, success) 
         VALUES ($1, $2, $3, false)`,
        [userId, username, ipAddress]
      );

      // Si hay userId, verificar si debe bloquearse
      if (userId) {
        const failedCount = await query(
          `SELECT COUNT(*) as count 
           FROM login_attempts 
           WHERE user_id = $1 
           AND success = false 
           AND attempted_at > NOW() - INTERVAL '15 minutes'`,
          [userId]
        );

        const count = parseInt(failedCount.rows[0].count);
        if (count >= 5) {
          await this.lockAccount(userId, 15); // Bloquear por 15 minutos
        }
      }
    } catch (error) {
      logger.error('Error al registrar intento fallido', { error: error.message });
    }
  }

  /**
   * Verifica si una cuenta está bloqueada
   */
  async isAccountLocked(userId) {
    const result = await query(
      `SELECT locked_until 
       FROM locked_accounts 
       WHERE user_id = $1 
       AND locked_until > NOW()`,
      [userId]
    );

    return result.rows.length > 0;
  }

  /**
   * Bloquea una cuenta temporalmente
   */
  async lockAccount(userId, minutes) {
    const lockedUntil = new Date();
    lockedUntil.setMinutes(lockedUntil.getMinutes() + minutes);

    await query(
      `INSERT INTO locked_accounts (user_id, locked_until, reason) 
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id) 
       DO UPDATE SET locked_until = $2, reason = $3`,
      [userId, lockedUntil, 'Demasiados intentos fallidos de login']
    );

    logger.warn('Cuenta bloqueada', {
      userId,
      lockedUntil,
      reason: 'Demasiados intentos fallidos'
    });
  }

  /**
   * Limpia intentos fallidos después de login exitoso
   */
  async clearFailedAttempts(userId) {
    await query(
      `DELETE FROM login_attempts 
       WHERE user_id = $1`,
      [userId]
    );
  }

  /**
   * Solicita reset de contraseña
   */
  async requestPasswordReset(email) {
    const userResult = await query(
      'SELECT id, username, email FROM users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      // Por seguridad, no revelar si el email existe
      return { success: true };
    }

    const user = userResult.rows[0];

    // Generar token de reset
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date();
    resetTokenExpiry.setHours(resetTokenExpiry.getHours() + 1); // 1 hora

    await query(
      `UPDATE users 
       SET reset_token = $1, reset_token_expiry = $2 
       WHERE id = $3`,
      [resetToken, resetTokenExpiry, user.id]
    );

    logger.info('Solicitud de reset de contraseña', {
      userId: user.id,
      email: user.email
    });

    return {
      success: true,
      resetToken, // En producción, esto se enviaría por email
      user
    };
  }

  /**
   * Resetea la contraseña con token
   */
  async resetPassword(token, newPassword) {
    // Validar contraseña
    const validation = passwordValidator(newPassword);
    if (!validation.isValid) {
      throw new AppError(`Contraseña inválida: ${validation.errors.join(', ')}`, 400);
    }

    // Buscar usuario con token válido
    const userResult = await query(
      `SELECT id, username, email 
       FROM users 
       WHERE reset_token = $1 
       AND reset_token_expiry > NOW()`,
      [token]
    );

    if (userResult.rows.length === 0) {
      throw new AppError('Token inválido o expirado', 400);
    }

    const user = userResult.rows[0];

    // Hash nueva contraseña
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Actualizar contraseña y limpiar token
    await query(
      `UPDATE users 
       SET password = $1, 
           reset_token = NULL, 
           reset_token_expiry = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [hashedPassword, user.id]
    );

    logger.info('Contraseña reseteada', {
      userId: user.id,
      username: user.username
    });

    return { success: true };
  }

  /**
   * Cambia la contraseña del usuario autenticado
   */
  async changePassword(userId, currentPassword, newPassword) {
    // Validar nueva contraseña
    const validation = passwordValidator(newPassword);
    if (!validation.isValid) {
      throw new AppError(`Contraseña inválida: ${validation.errors.join(', ')}`, 400);
    }

    // Obtener contraseña actual
    const userResult = await query(
      'SELECT password FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      throw new AppError('Usuario no encontrado', 404);
    }

    // Verificar contraseña actual
    const validPassword = await bcrypt.compare(currentPassword, userResult.rows[0].password);
    if (!validPassword) {
      throw new AppError('Contraseña actual incorrecta', 401);
    }

    // Hash nueva contraseña
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Actualizar contraseña
    await query(
      `UPDATE users 
       SET password = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`,
      [hashedPassword, userId]
    );

    logger.info('Contraseña cambiada', { userId });

    return { success: true };
  }
}

module.exports = new AuthService();
