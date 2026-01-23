/**
 * Script para actualizar la contraseña de PostgreSQL en .env
 */
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '../.env');
const envExamplePath = path.join(__dirname, '../env.example');

// Contraseña de PostgreSQL proporcionada
const postgresPassword = 'M26j19a7a5.';

let envContent = '';

// Si existe .env, leerlo
if (fs.existsSync(envPath)) {
  envContent = fs.readFileSync(envPath, 'utf8');
} else if (fs.existsSync(envExamplePath)) {
  // Si no existe, usar env.example como base
  envContent = fs.readFileSync(envExamplePath, 'utf8');
} else {
  console.error('❌ No se encontró .env ni env.example');
  process.exit(1);
}

// Actualizar la contraseña de PostgreSQL
envContent = envContent.replace(
  /DB_PASSWORD=.*/,
  `DB_PASSWORD=${postgresPassword}`
);

// Si no existe la línea, agregarla
if (!envContent.includes('DB_PASSWORD=')) {
  const dbSection = envContent.match(/# BASE DE DATOS.*?(?=\n#|$)/s);
  if (dbSection) {
    envContent = envContent.replace(
      dbSection[0],
      dbSection[0] + `\nDB_PASSWORD=${postgresPassword}`
    );
  } else {
    envContent += `\nDB_PASSWORD=${postgresPassword}\n`;
  }
}

// Escribir el archivo actualizado
fs.writeFileSync(envPath, envContent, 'utf8');
console.log('✅ Archivo .env actualizado con la contraseña de PostgreSQL');
console.log(`   DB_PASSWORD=${postgresPassword}`);
