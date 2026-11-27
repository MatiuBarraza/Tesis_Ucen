-- Migración: Permisos para nuevos módulos EcoVista
-- Fecha: 2025
-- Incluye: audit, iot_devices, certifications, announcements, surveys, calendar, lighting, water_monitoring, reminders, chatbot

UPDATE roles SET permissions = COALESCE(permissions, '{}'::jsonb) || '{
  "audit": ["*"],
  "iot_devices": ["*"],
  "certifications": ["*"],
  "announcements": ["*"],
  "surveys": ["*"],
  "calendar": ["*"],
  "lighting": ["*"],
  "water_monitoring": ["*"],
  "reminders": ["*"],
  "chatbot": ["*"]
}'::jsonb,
updated_at = CURRENT_TIMESTAMP
WHERE name = 'admin';

UPDATE roles SET permissions = COALESCE(permissions, '{}'::jsonb) || '{"announcements": ["read"], "reminders": ["read", "create"], "chatbot": ["read"]}'::jsonb,
updated_at = CURRENT_TIMESTAMP
WHERE name = 'resident';
