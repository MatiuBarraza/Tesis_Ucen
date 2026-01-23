const { query, initDatabase, seedDatabase } = require('./database');
const { runMigrations } = require('./migrations/run-migrations');
const bcrypt = require('bcryptjs');

async function initializeDatabase() {
  try {
    console.log('🔄 Inicializando base de datos...');
    console.log('');
    
    // Initialize tables
    try {
      await initDatabase();
      console.log('✅ Tablas creadas');
    } catch (error) {
      if (error.code === 'ECONNREFUSED') {
        console.error('❌ ERROR: No se puede conectar a PostgreSQL');
        console.error('   Por favor, asegúrate de que PostgreSQL esté corriendo');
        process.exit(1);
      }
      throw error;
    }
    
    // Force create users (delete and recreate)
    console.log('🔄 Creando usuarios...');
    await query('DELETE FROM users WHERE username IN ($1, $2)', ['admin', 'usuario']);
    
    const adminPassword = await bcrypt.hash('admin123', 10);
    const userPassword = await bcrypt.hash('usuario123', 10);
    
    await query(
      `INSERT INTO users (username, email, password) 
       VALUES ($1, $2, $3), ($4, $5, $6)`,
      [
        'admin', 'admin@ecovista.com', adminPassword,
        'usuario', 'usuario@ecovista.com', userPassword
      ]
    );
    console.log('✅ Usuarios creados:');
    console.log('   - admin / admin123');
    console.log('   - usuario / usuario123');
    
    // Ejecutar migraciones para crear roles y asignar permisos
    console.log('🔄 Ejecutando migraciones para roles y permisos...');
    try {
      await runMigrations();
      console.log('✅ Migraciones ejecutadas');
    } catch (error) {
      console.warn('⚠️  Advertencia al ejecutar migraciones:', error.message);
      // Continuar aunque falle, las migraciones se ejecutarán al iniciar el servidor
    }
    
    // Asegurar que el usuario admin tenga el rol admin
    console.log('🔄 Asegurando rol admin para usuario admin...');
    try {
      const adminUser = await query('SELECT id FROM users WHERE username = $1', ['admin']);
      const adminRole = await query('SELECT id FROM roles WHERE name = $1', ['admin']);
      
      if (adminUser.rows.length > 0 && adminRole.rows.length > 0) {
        await query(
          'INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2) ON CONFLICT (user_id, role_id) DO NOTHING',
          [adminUser.rows[0].id, adminRole.rows[0].id]
        );
        console.log('✅ Rol admin asignado al usuario admin');
      }
    } catch (error) {
      console.warn('⚠️  Advertencia al asignar rol admin:', error.message);
    }
    
    // Force create sensors (delete and recreate)
    console.log('🔄 Creando sensores...');
    await query('DELETE FROM sensors WHERE type IN ($1, $2)', ['electricity', 'water']);
    
    await query(
      `INSERT INTO sensors (name, type, unit, location) 
       VALUES ($1, $2, $3, $4), ($5, $6, $7, $8)`,
      [
        'Sensor de Electricidad', 'electricity', 'kWh', 'Sistema Principal',
        'Sensor de Agua', 'water', 'Litros', 'Sistema Principal'
      ]
    );
    console.log('✅ Sensores creados');
    
    // Get sensor IDs
    const sensors = await query('SELECT id, type FROM sensors ORDER BY id');
    const electricitySensor = sensors.rows.find(s => s.type === 'electricity');
    const waterSensor = sensors.rows.find(s => s.type === 'water');
    
    if (!electricitySensor || !waterSensor) {
      throw new Error('No se pudieron crear los sensores');
    }
    
    // Delete old readings and create new ones
    console.log('🔄 Creando lecturas de ejemplo...');
    await query('DELETE FROM sensor_readings');
    
    const now = new Date();
    const readings = [];
    
    // Generate readings for each hour of the last 30 days
    for (let day = 0; day < 30; day++) {
      const date = new Date(now);
      date.setDate(date.getDate() - day);
      
      for (let hour = 0; hour < 24; hour++) {
        const timestamp = new Date(date);
        timestamp.setHours(hour, 0, 0, 0);
        
        // Electricity: base around 1.2 kWh with some variation
        const electricityBase = 1.2;
        const electricityVariation = (Math.sin(hour * Math.PI / 12) * 0.3) + (Math.random() * 0.2 - 0.1);
        const electricityValue = Math.max(0.8, electricityBase + electricityVariation + (day * 0.01));
        
        // Water: base around 5.8 liters with some variation
        const waterBase = 5.8;
        const waterVariation = (Math.sin(hour * Math.PI / 12) * 0.5) + (Math.random() * 0.3 - 0.15);
        const waterValue = Math.max(4.5, waterBase + waterVariation - (day * 0.02));
        
        readings.push({
          sensorId: electricitySensor.id,
          value: parseFloat(electricityValue.toFixed(2)),
          timestamp: timestamp
        });
        
        readings.push({
          sensorId: waterSensor.id,
          value: parseFloat(waterValue.toFixed(2)),
          timestamp: timestamp
        });
      }
    }
    
    // Insert readings in batches of 100
    console.log(`🔄 Insertando ${readings.length} lecturas...`);
    for (let i = 0; i < readings.length; i += 100) {
      const batch = readings.slice(i, i + 100);
      for (const reading of batch) {
        await query(
          'INSERT INTO sensor_readings (sensor_id, value, timestamp) VALUES ($1, $2, $3)',
          [reading.sensorId, reading.value, reading.timestamp]
        );
      }
      if (i % 500 === 0) {
        console.log(`   Progreso: ${i}/${readings.length} lecturas insertadas`);
      }
    }
    
    console.log('✅ Lecturas creadas exitosamente');
    console.log('');
    console.log('✅ Lecturas creadas exitosamente');
    console.log('');
    console.log('✅ Base de datos inicializada correctamente');
    console.log('');
    console.log('📋 Resumen:');
    console.log('   - Usuarios: admin/admin123, usuario/usuario123');
    console.log('   - Sensores: Electricidad, Agua');
    console.log('   - Lecturas: ' + readings.length + ' registros');
    console.log('');
    process.exit(0);
  } catch (error) {
    console.error('');
    console.error('❌ Error al inicializar base de datos:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.error('');
      console.error('   PostgreSQL no está corriendo.');
      console.error('   Por favor, inicia el servicio de PostgreSQL.');
    } else if (error.code === '28P01') {
      console.error('');
      console.error('   Error de autenticación con PostgreSQL.');
      console.error('   Verifica las credenciales en el archivo .env');
    } else {
      console.error('');
      console.error('   Detalles:', error.stack);
    }
    console.error('');
    process.exit(1);
  }
}

initializeDatabase();
