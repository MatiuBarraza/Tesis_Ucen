const { query } = require('./database');

async function checkDatabase() {
  try {
    console.log('🔍 Verificando base de datos...\n');
    
    // Check users
    const users = await query('SELECT username, email FROM users');
    console.log(`✅ Usuarios encontrados: ${users.rows.length}`);
    users.rows.forEach(user => {
      console.log(`   - ${user.username} (${user.email})`);
    });
    
    // Check sensors
    const sensors = await query('SELECT id, name, type FROM sensors');
    console.log(`\n✅ Sensores encontrados: ${sensors.rows.length}`);
    sensors.rows.forEach(sensor => {
      console.log(`   - ${sensor.name} (${sensor.type}) - ID: ${sensor.id}`);
    });
    
    // Check readings
    const readings = await query('SELECT COUNT(*) as count FROM sensor_readings');
    console.log(`\n✅ Lecturas encontradas: ${readings.rows[0].count}`);
    
    // Check electricity and water sensors specifically
    const elecSensor = sensors.rows.find(s => s.type === 'electricity');
    const waterSensor = sensors.rows.find(s => s.type === 'water');
    
    if (!elecSensor) {
      console.log('\n❌ ERROR: Sensor de electricidad no encontrado');
    } else {
      const elecReadings = await query(
        'SELECT COUNT(*) as count FROM sensor_readings WHERE sensor_id = $1',
        [elecSensor.id]
      );
      console.log(`   - Lecturas de electricidad: ${elecReadings.rows[0].count}`);
    }
    
    if (!waterSensor) {
      console.log('\n❌ ERROR: Sensor de agua no encontrado');
    } else {
      const waterReadings = await query(
        'SELECT COUNT(*) as count FROM sensor_readings WHERE sensor_id = $1',
        [waterSensor.id]
      );
      console.log(`   - Lecturas de agua: ${waterReadings.rows[0].count}`);
    }
    
    console.log('\n✅ Verificación completada');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Error al verificar base de datos:', error.message);
    process.exit(1);
  }
}

checkDatabase();

