/**
 * Script para asegurar que el usuario admin tenga el rol admin
 */
const { query, pool } = require('../database');

async function fixAdminRole() {
  try {
    console.log('🔄 Verificando y corrigiendo rol del usuario admin...');

    // Obtener ID del usuario admin
    const adminUser = await query(
      'SELECT id, username FROM users WHERE username = $1',
      ['admin']
    );

    if (adminUser.rows.length === 0) {
      console.log('❌ Usuario admin no encontrado');
      return;
    }

    const adminUserId = adminUser.rows[0].id;
    console.log(`✅ Usuario admin encontrado (ID: ${adminUserId})`);

    // Obtener ID del rol admin
    const adminRole = await query(
      'SELECT id, name FROM roles WHERE name = $1',
      ['admin']
    );

    if (adminRole.rows.length === 0) {
      console.log('❌ Rol admin no encontrado. Ejecutando migraciones...');
      return;
    }

    const adminRoleId = adminRole.rows[0].id;
    console.log(`✅ Rol admin encontrado (ID: ${adminRoleId})`);

    // Verificar si ya tiene el rol
    const existingRole = await query(
      'SELECT * FROM user_roles WHERE user_id = $1 AND role_id = $2',
      [adminUserId, adminRoleId]
    );

    if (existingRole.rows.length > 0) {
      console.log('✅ El usuario admin ya tiene el rol admin asignado');
    } else {
      // Asignar el rol admin
      await query(
        'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)',
        [adminUserId, adminRoleId]
      );
      console.log('✅ Rol admin asignado al usuario admin');
    }

    // Verificar que no tenga otros roles que puedan causar conflicto
    const allRoles = await query(
      'SELECT r.name FROM user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = $1',
      [adminUserId]
    );

    console.log(`📋 Roles actuales del usuario admin: ${allRoles.rows.map(r => r.name).join(', ')}`);

  } catch (error) {
    console.error('❌ Error al corregir rol:', error);
    throw error;
  } finally {
    // Solo cerrar el pool si se ejecuta como script independiente
    if (require.main === module) {
      await pool.end();
    }
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  fixAdminRole()
    .then(() => {
      console.log('✅ Proceso completado');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Error:', error);
      process.exit(1);
    });
}

module.exports = { fixAdminRole };
