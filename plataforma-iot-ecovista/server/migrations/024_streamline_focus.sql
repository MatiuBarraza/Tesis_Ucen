-- Limpieza enfoque sustentabilidad EcoVista
-- Retira modulos no alineados con monitoreo global de electricidad y aguas grises.
-- Las migraciones historicas (005, 008, 013-021, 022) se conservan; este script
-- deja la base de datos efectiva sin las tablas obsoletas y normaliza permisos.

-- 1) Tablas de modulos retirados
DROP TABLE IF EXISTS building_certifications CASCADE;

DROP TABLE IF EXISTS survey_answers CASCADE;
DROP TABLE IF EXISTS survey_responses CASCADE;
DROP TABLE IF EXISTS survey_questions CASCADE;
DROP TABLE IF EXISTS surveys CASCADE;

DROP TABLE IF EXISTS area_reservations CASCADE;
DROP TABLE IF EXISTS common_areas CASCADE;
DROP TABLE IF EXISTS building_events CASCADE;

DROP TABLE IF EXISTS lighting_devices CASCADE;
DROP TABLE IF EXISTS lighting_zones CASCADE;
DROP TABLE IF EXISTS water_alerts CASCADE;

DROP TABLE IF EXISTS support_messages CASCADE;
DROP TABLE IF EXISTS support_tickets CASCADE;

DROP TABLE IF EXISTS announcements CASCADE;

DROP TABLE IF EXISTS faq_items CASCADE;

DROP TABLE IF EXISTS module_visibility CASCADE;

-- 2) Permisos por rol alineados al nuevo alcance
UPDATE roles SET permissions = '{
  "users": ["create", "read", "update", "delete"],
  "sensors": ["*"],
  "reports": ["*"],
  "alerts": ["*"],
  "system": ["*"],
  "dashboard": ["*"],
  "profile": ["read", "update"],
  "carbon_footprint": ["*"],
  "goals": ["*"],
  "savings": ["*"],
  "projections": ["*"],
  "tariff": ["*"],
  "utility_rates": ["*"],
  "recommendations": ["*"],
  "benchmark": ["*"],
  "company": ["*"],
  "notifications": ["*"],
  "reports_export": ["*"],
  "iot_devices": ["*"],
  "audit": ["*"],
  "consumption_history": ["*"],
  "reminders": ["*"]
}'::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE name = 'admin';

UPDATE roles SET permissions = '{
  "reports": ["read"],
  "profile": ["read", "update"],
  "dashboard": ["read"],
  "sensors": ["read"],
  "carbon_footprint": ["read"],
  "goals": ["read", "update"],
  "savings": ["read"],
  "tariff": ["read"],
  "recommendations": ["read"],
  "alerts_personal": ["read", "update"],
  "consumption_history": ["read"],
  "reminders": ["read", "create", "update", "delete"]
}'::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE name = 'resident';

UPDATE roles SET permissions = '{
  "reports": ["read"],
  "dashboard": ["read"],
  "sensors": ["read"],
  "carbon_footprint": ["read"],
  "savings": ["read"],
  "recommendations": ["read"],
  "consumption_history": ["read"]
}'::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE name = 'viewer';
