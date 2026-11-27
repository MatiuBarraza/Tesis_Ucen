/**
 * Genera el documento PDF "Cómo debe funcionar el sistema EcoVista"
 * Uso: node server/scripts/generate-system-spec-pdf.js
 */
const fs = require('fs');
const path = require('path');
const PDFDocument = require('pdfkit');

const OUT = path.join(__dirname, '..', 'docs', 'EcoVista-Especificacion-Funcional.pdf');

const BRAND = '#61A032';
const SLATE = '#334155';
const MUTED = '#64748B';

function heading(doc, text, level = 1) {
  if (level === 1) {
    doc.moveDown(0.5);
    doc.fontSize(16).fillColor(BRAND).font('Helvetica-Bold').text(text);
    doc.moveDown(0.3);
    doc.strokeColor(BRAND).lineWidth(1).moveTo(doc.x, doc.y).lineTo(doc.page.width - 50, doc.y).stroke();
    doc.moveDown(0.5);
  } else {
    doc.moveDown(0.4);
    doc.fontSize(12).fillColor(SLATE).font('Helvetica-Bold').text(text);
    doc.moveDown(0.2);
  }
}

function para(doc, text) {
  doc.fontSize(10).fillColor(SLATE).font('Helvetica').text(text, { align: 'justify', lineGap: 3 });
  doc.moveDown(0.3);
}

function bullet(doc, text) {
  doc.fontSize(10).fillColor(SLATE).font('Helvetica')
    .text(`  •  ${text}`, { indent: 10, lineGap: 2 });
}

function tableRow(doc, cols, widths, bold = false) {
  const startY = doc.y;
  const font = bold ? 'Helvetica-Bold' : 'Helvetica';
  doc.font(font).fontSize(9);
  let x = 50;
  cols.forEach((col, i) => {
    doc.text(col, x, startY, { width: widths[i], lineGap: 1 });
    x += widths[i];
  });
  doc.moveDown(0.2);
}

function checkPage(doc) {
  if (doc.y > doc.page.height - 80) doc.addPage();
}

const doc = new PDFDocument({ margin: 50, size: 'A4', info: {
  Title: 'EcoVista — Especificación Funcional del Sistema',
  Author: 'EcoVista',
  Subject: 'Cómo debe funcionar el sistema',
}});

doc.pipe(fs.createWriteStream(OUT));

// Portada
doc.fontSize(28).fillColor(BRAND).font('Helvetica-Bold')
  .text('EcoVista', { align: 'center' });
doc.moveDown(0.3);
doc.fontSize(18).fillColor(SLATE).font('Helvetica')
  .text('Especificación Funcional del Sistema', { align: 'center' });
doc.moveDown(0.5);
doc.fontSize(11).fillColor(MUTED).font('Helvetica')
  .text('Plataforma IoT ejecutiva para monitoreo ambiental y gestión sustentable', { align: 'center' });
doc.moveDown(2);
doc.fontSize(10).fillColor(MUTED)
  .text(`Documento generado: ${new Date().toLocaleDateString('es-CL', { year: 'numeric', month: 'long', day: 'numeric' })}`, { align: 'center' });
doc.moveDown(0.3);
doc.text('Alcance: panel administrador (rol admin)', { align: 'center' });
doc.addPage();

// 1. Propósito
heading(doc, '1. Propósito del sistema');
para(doc, 'EcoVista es una plataforma web de monitoreo IoT orientada a operadores de planta y jefes de sustentabilidad. Permite visualizar en tiempo casi real el consumo de electricidad y agua, detectar anomalías, gestionar alertas, calcular huella de carbono y exportar informes gerenciales. El sistema integra sensores LoRaWAN a través de ChirpStack y centraliza la telemetría en PostgreSQL.');
para(doc, 'El usuario objetivo es el administrador: toma decisiones operativas en minutos, no interpreta payloads LoRa crudos. La interfaz prioriza KPIs ejecutivos, alertas accionables y tendencias comparativas.');

// 2. Arquitectura
heading(doc, '2. Arquitectura general');
para(doc, 'El sistema sigue una arquitectura cliente-servidor de tres capas:');

bullet(doc, 'Frontend (React + Vite): SPA en puerto 3000. Consume la API REST y Socket.io para actualizaciones en vivo.');
bullet(doc, 'Backend (Node.js + Express): API REST en puerto 5000 (configurable). Autenticación JWT, rate limiting, validación y lógica de negocio.');
bullet(doc, 'Base de datos (PostgreSQL): almacena usuarios, sensores, lecturas, alertas, metas ambientales e inventario IoT.');
bullet(doc, 'Integración IoT: ChirpStack envía uplinks vía HTTP webhook y/o MQTT. El servidor decodifica, deduplica e inserta lecturas.');
bullet(doc, 'Tiempo real: Socket.io emite eventos reading:new y alert:new al frontend conectado.');

doc.moveDown(0.3);
para(doc, 'Flujo de datos IoT:');
doc.fontSize(9).fillColor(MUTED).font('Courier')
  .text('Sensor LoRa → Gateway → ChirpStack → (HTTP/MQTT) → EcoVista API → PostgreSQL → Socket.io → Dashboard', { lineGap: 2 });
doc.moveDown(0.5);

// 3. Stack
heading(doc, '3. Stack tecnológico');
tableRow(doc, ['Capa', 'Tecnología'], [200, 300], true);
tableRow(doc, ['Frontend', 'React 18, Vite, Socket.io-client, Recharts, Lucide icons'], [200, 300]);
tableRow(doc, ['Backend', 'Node.js, Express, JWT, Helmet, rate-limiter, PDFKit, ExcelJS'], [200, 300]);
tableRow(doc, ['Base de datos', 'PostgreSQL (opcional TimescaleDB para series temporales)'], [200, 300]);
tableRow(doc, ['IoT', 'ChirpStack, MQTT (puente automático), LoRaWAN'], [200, 300]);
tableRow(doc, ['Despliegue', 'Docker/nginx, build en client/dist/'], [200, 300]);

checkPage(doc);

// 4. Autenticación
heading(doc, '4. Autenticación y seguridad');
heading(doc, '4.1 Flujo de login', 2);
para(doc, 'El administrador accede a la pantalla de login con correo y contraseña. El frontend envía POST /api/auth/login. El servidor valida credenciales, aplica rate limiting anti-fuerza bruta y devuelve un par de tokens JWT (access + refresh). El token se guarda en localStorage y se adjunta en el header Authorization de cada petición subsiguiente.');

heading(doc, '4.2 Recuperación de contraseña', 2);
para(doc, 'POST /api/auth/forgot-password envía un enlace de restablecimiento por correo. El usuario accede con ?token=... en la URL y define una nueva contraseña vía POST /api/auth/reset-password.');

heading(doc, '4.3 Medidas de seguridad', 2);
bullet(doc, 'Helmet para cabeceras HTTP seguras.');
bullet(doc, 'CORS configurado según FRONTEND_URL.');
bullet(doc, 'Rate limiting por endpoint (login, API general, cambio de contraseña).');
bullet(doc, 'Validación y sanitización de entrada con esquemas Joi.');
bullet(doc, '2FA TOTP opcional: POST /api/security/totp/setup (feature flag FEATURE_TOTP_2FA).');
bullet(doc, 'Auditoría de acciones en tabla audit_log.');

checkPage(doc);

// 5. Ingesta IoT
heading(doc, '5. Ingesta de telemetría IoT (ChirpStack)');
heading(doc, '5.1 Canales de ingesta', 2);
bullet(doc, 'HTTP webhook: POST /api/integrations/chirpstack/uplink (público con API key).');
bullet(doc, 'MQTT bridge: suscripción al tópico application/+/device/+/event/up (configurable).');

heading(doc, '5.2 Procesamiento de uplinks', 2);
para(doc, 'Cada uplink recibido pasa por el servicio chirpstack-uplink.service:');
bullet(doc, 'Normaliza el DevEUI del dispositivo.');
bullet(doc, 'Busca sensores activos vinculados por dev_eui, application_id y fPort.');
bullet(doc, 'Decodifica el payload (object de ChirpStack) según tipo de sensor o clave personalizada (chirpstack_object_value_key).');
bullet(doc, 'Electricidad: acepta active_wh (convierte a kWh), kwh, energy_kwh.');
bullet(doc, 'Agua: acepta water_m3 (convierte a litros), water_liters, liters.');
bullet(doc, 'Calcula delta de consumo si el medidor reporta acumulado (meter-reading-delta).');
bullet(doc, 'Inserta en sensor_readings y lora_uplink_events con deduplicación por fCnt/payload.');
bullet(doc, 'Emite eventos reading:new y alert:new vía Socket.io.');
bullet(doc, 'Actualiza lora_last_seen_at del sensor.');

heading(doc, '5.3 Salud LoRa', 2);
para(doc, 'El scheduler automático (cada 10 min) marca sensores sin uplink reciente como stale según LORA_ONLINE_THRESHOLD_MS. La vista Salud IoT muestra disponibilidad de red y calidad de señal (RSSI/SNR).');

checkPage(doc);

// 6. Automatizaciones
heading(doc, '6. Automatizaciones del servidor');
para(doc, 'El automation.scheduler ejecuta ciclos periódicos:');
bullet(doc, 'Evaluación de umbrales de alerta (electricidad/agua).');
bullet(doc, 'Detección de alertas de agua (fugas, consumos inusuales).');
bullet(doc, 'Verificación de sensores LoRa sin uplink reciente.');
bullet(doc, 'Refresco de agregados diarios en sustainability_daily.');
bullet(doc, 'Escalamiento de alertas no reconocidas.');
bullet(doc, 'Ejecución de informes programados (scheduled_reports).');

checkPage(doc);

// 7. Módulos UI
heading(doc, '7. Módulos del panel administrador');
para(doc, 'La navegación está organizada en 6 grupos. Todo usuario autenticado opera con permisos de administrador (scope admin-only).');

const modules = [
  { group: 'Monitoreo', items: [
    { name: 'Panel ejecutivo (/panel)', desc: 'Vista principal. KPIs de consumo, ahorro, huella y alertas. Tarjetas de consumo en tiempo real, gráficos de tendencia (24h/7d/30d), comparativas, insights y tabla de lecturas. Exportación ejecutiva a PDF.' },
    { name: 'Inventario IoT (/inventario-iot)', desc: 'Catálogo de dispositivos: sensores, medidores, gateways, luminarias, válvulas. Estado operativo, firmware, garantía y vínculo con sensores LoRa.' },
    { name: 'Salud IoT (/salud-iot)', desc: 'Disponibilidad de sensores, últimos uplinks, RSSI/SNR y sensores offline o sin telemetría reciente.' },
  ]},
  { group: 'Sustentabilidad', items: [
    { name: 'Centro ambiental (/sustentabilidad)', desc: 'Huella de carbono del período, metas ambientales, certificaciones y desempeño sustentable consolidado.' },
    { name: 'Alertas de agua (/alertas-agua)', desc: 'Eventos de fugas, picos de consumo y anomalías hídricas. Badge en sidebar con conteo activo.' },
    { name: 'Huella de carbono (/huella-carbono)', desc: 'Emisiones estimadas (CO₂e) a partir del consumo eléctrico. Avance hacia metas de reducción.' },
  ]},
  { group: 'Innovación', items: [
    { name: 'Análisis predictivo (/prediccion)', desc: 'Proyecciones Holt-Winters de consumo por sensor. Detección temprana de anomalías estadísticas.' },
    { name: 'Insights y score (/insights)', desc: 'Puntuación ambiental y hallazgos accionables generados por el motor de analytics.' },
    { name: 'Centro de alertas (/notificaciones)', desc: 'Bandeja de eventos del sistema: umbrales superados, sensores offline, alertas de agua. Topbar con contador de no leídas.' },
  ]},
  { group: 'Análisis', items: [
    { name: 'Informes (/informes)', desc: 'Comparativas de consumo entre períodos. Exportación a PDF y Excel. Informes programados por cron con envío por correo.' },
  ]},
  { group: 'Gestión', items: [
    { name: 'Usuarios (/gestion-usuarios)', desc: 'CRUD de usuarios administrativos, asignación de roles y permisos.' },
    { name: 'Configuración (/configuracion)', desc: 'Datos de empresa, umbrales de alerta, parámetros operativos, integraciones y módulos visibles.' },
  ]},
  { group: 'Mi cuenta', items: [
    { name: 'Perfil (/perfil)', desc: 'Datos personales, avatar, cambio de contraseña y configuración de 2FA.' },
  ]},
];

modules.forEach((mod) => {
  checkPage(doc);
  heading(doc, `7.x ${mod.group}`, 2);
  mod.items.forEach((item) => {
    checkPage(doc);
    doc.fontSize(10).fillColor(BRAND).font('Helvetica-Bold').text(item.name);
    doc.fontSize(10).fillColor(SLATE).font('Helvetica').text(item.desc, { lineGap: 2 });
    doc.moveDown(0.3);
  });
});

checkPage(doc);

// 8. API
heading(doc, '8. API REST — Endpoints principales');
const endpoints = [
  ['GET /api/health', 'Estado del servidor'],
  ['POST /api/auth/login', 'Autenticación'],
  ['POST /api/auth/refresh', 'Renovar token'],
  ['GET /api/dashboard', 'Datos del panel ejecutivo'],
  ['GET /api/sensors/data', 'Lecturas de sensores'],
  ['GET /api/savings', 'Ahorros y comparativas de período'],
  ['GET /api/alerts', 'Alertas activas'],
  ['GET /api/water-alerts', 'Alertas de agua'],
  ['GET /api/sustainability', 'Datos ambientales'],
  ['GET /api/carbon-footprint', 'Huella de carbono'],
  ['GET /api/goals', 'Metas ambientales'],
  ['GET /api/iot-devices', 'Inventario IoT'],
  ['GET /api/lora/health', 'Salud de red LoRa'],
  ['GET /api/analytics/forecast', 'Predicción de consumo'],
  ['GET /api/analytics/anomalies', 'Detección de anomalías'],
  ['GET /api/analytics/insights', 'Insights y scoring'],
  ['GET /api/reports/pdf', 'Exportar informe PDF'],
  ['GET /api/reports/excel', 'Exportar informe Excel'],
  ['GET /api/users', 'Gestión de usuarios (admin)'],
  ['GET /api/company/settings', 'Configuración de empresa'],
  ['POST /api/integrations/chirpstack/uplink', 'Webhook ChirpStack'],
  ['GET /api/docs', 'Documentación Swagger UI'],
];
tableRow(doc, ['Endpoint', 'Descripción'], [220, 280], true);
endpoints.forEach(([ep, desc]) => tableRow(doc, [ep, desc], [220, 280]));

checkPage(doc);

// 9. Tiempo real
heading(doc, '9. Comunicación en tiempo real');
para(doc, 'Socket.io corre en el mismo puerto del API. Al conectarse, el cliente se autentica con el JWT. Eventos emitidos:');
bullet(doc, 'reading:new — nueva lectura de sensor insertada. El panel actualiza KPIs y gráficos sin recargar.');
bullet(doc, 'alert:new — nueva alerta generada por umbrales o detección de agua. Actualiza badges y bandeja de notificaciones.');

// 10. Base de datos
heading(doc, '10. Modelo de datos principal');
const tables = [
  ['users / roles / user_roles', 'Usuarios y permisos'],
  ['sensors', 'Sensores LoRa vinculados a DevEUI, tipo (electricity, water_gray), umbrales'],
  ['sensor_readings', 'Series temporales de consumo (valor, timestamp, sensor_id)'],
  ['lora_uplink_events', 'Eventos crudos de uplink con RSSI, SNR, payload decodificado'],
  ['iot_devices', 'Inventario físico de equipos IoT'],
  ['alerts / water_alerts', 'Alertas de umbral y anomalías hídricas'],
  ['sustainability_daily', 'Agregados diarios de kWh, agua y CO₂e'],
  ['goals', 'Metas ambientales de reducción'],
  ['company_settings', 'Parámetros de empresa y umbrales'],
  ['notifications', 'Centro de alertas del sistema'],
  ['scheduled_reports', 'Informes automáticos programados'],
  ['audit_log', 'Registro de auditoría'],
];
tableRow(doc, ['Tabla', 'Propósito'], [200, 300], true);
tables.forEach(([t, p]) => tableRow(doc, [t, p], [200, 300]));

checkPage(doc);

// 11. Flujos operativos
heading(doc, '11. Flujos operativos clave');

heading(doc, '11.1 Arranque diario del administrador', 2);
bullet(doc, 'Inicia sesión → redirige a /panel.');
bullet(doc, 'Revisa KPIs focales: consumo actual, ahorro vs período anterior, score ambiental, alertas activas.');
bullet(doc, 'Si hay alertas, abre Centro de alertas o Alertas de agua para priorizar.');
bullet(doc, 'Ajusta rango temporal (24h / 7d / 30d) para analizar tendencias.');
bullet(doc, 'Exporta informe PDF si necesita compartir con gerencia.');

heading(doc, '11.2 Respuesta ante incidente', 2);
bullet(doc, 'Alerta de umbral o fuga detectada automáticamente por el scheduler.');
bullet(doc, 'Socket.io notifica en tiempo real → badge en sidebar y topbar.');
bullet(doc, 'Admin revisa detalle en Alertas de agua o Centro de alertas.');
bullet(doc, 'Consulta Salud IoT si sospecha falla de sensor o red LoRa.');
bullet(doc, 'Revisa lecturas históricas en tabla del panel o Informes.');

heading(doc, '11.3 Alta de un sensor nuevo', 2);
bullet(doc, 'Registrar dispositivo en ChirpStack con DevEUI y codec de payload.');
bullet(doc, 'Crear sensor en EcoVista (Configuración o Inventario IoT) con dev_eui, tipo y claves de decodificación.');
bullet(doc, 'Configurar webhook HTTP o verificar puente MQTT activo.');
bullet(doc, 'Verificar primer uplink en Salud IoT y lectura en Panel ejecutivo.');

checkPage(doc);

// 12. Feature flags
heading(doc, '12. Feature flags y configuración');
const flags = [
  ['FEATURE_REALTIME', 'Socket.io activo (default: true)'],
  ['FEATURE_TIMESCALEDB', 'Hypertables para lecturas (default: false)'],
  ['FEATURE_FORECAST', 'Predicción Holt-Winters (default: true)'],
  ['FEATURE_ANOMALY', 'Detección de anomalías (default: true)'],
  ['FEATURE_TOTP_2FA', 'Autenticación de dos factores (default: true)'],
  ['FEATURE_SCHEDULED_REPORTS', 'Informes programados (default: true)'],
  ['CHIRPSTACK_MQTT_ENABLED', 'Puente MQTT ChirpStack (default: según env)'],
];
tableRow(doc, ['Variable', 'Efecto'], [200, 300], true);
flags.forEach(([v, e]) => tableRow(doc, [v, e], [200, 300]));

// 13. Requisitos
heading(doc, '13. Requisitos de funcionamiento correcto');
bullet(doc, 'PostgreSQL accesible y migraciones aplicadas (npm run migrate).');
bullet(doc, 'Variables de entorno configuradas (.env en server/ y client/).');
bullet(doc, 'ChirpStack operativo con sensores registrados y codec correcto.');
bullet(doc, 'Sensores en EcoVista vinculados por DevEUI coincidente con ChirpStack.');
bullet(doc, 'Webhook o MQTT bridge configurado para ingesta continua.');
bullet(doc, 'Frontend apuntando a API_URL correcta (VITE_API_URL).');

doc.moveDown(1);
doc.fontSize(9).fillColor(MUTED).font('Helvetica-Oblique')
  .text('Este documento describe el comportamiento esperado del sistema EcoVista según la implementación actual del repositorio. Versión admin-only: toda la UI opera bajo el rol administrador.', { align: 'center' });

doc.end();

console.log(`PDF generado: ${OUT}`);
