-- Migración: Ampliar permisos de roles con módulos EcoVista
-- Fecha: 2025
-- Incluye módulos existentes (sensors, edificios, carbon_footprint, goals, savings, etc.)
-- y nuevos (notifications, reports, badges, consumption_history, etc.)

UPDATE roles SET permissions = '{
  "users": ["create", "read", "update", "delete"],
  "sensors": ["*"],
  "reports": ["*"],
  "alerts": ["*"],
  "system": ["*"],
  "dashboard": ["read"],
  "profile": ["read", "update"],
  "edificios": ["*"],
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
  "devices": ["*"],
  "billing": ["*"],
  "badges": ["*"],
  "benchmark_neighbors": ["*"],
  "recommendations_personalized": ["*"],
  "alerts_personal": ["*"],
  "consumption_history": ["*"],
  "support": ["*"]
}'::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE name = 'admin';

UPDATE roles SET permissions = '{
  "reports": ["read"],
  "profile": ["read", "update"],
  "dashboard": ["read"],
  "sensors": ["read"],
  "edificios": ["read"],
  "carbon_footprint": ["read"],
  "goals": ["read", "update"],
  "savings": ["read"],
  "projections": ["read"],
  "tariff": ["read"],
  "utility_rates": ["read"],
  "recommendations": ["read"],
  "alerts": ["read"],
  "benchmark": ["read"],
  "notifications": ["read", "update"],
  "reports_export": ["read"],
  "badges": ["read"],
  "benchmark_neighbors": ["read"],
  "recommendations_personalized": ["read"],
  "alerts_personal": ["read", "update"],
  "consumption_history": ["read"],
  "support": ["read", "create"]
}'::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE name = 'resident';

UPDATE roles SET permissions = '{
  "reports": ["read"],
  "dashboard": ["read"],
  "sensors": ["read"],
  "edificios": ["read"],
  "carbon_footprint": ["read"],
  "savings": ["read"],
  "projections": ["read"],
  "recommendations": ["read"],
  "alerts": ["read"],
  "benchmark": ["read"],
  "consumption_history": ["read"],
  "badges": ["read"],
  "benchmark_neighbors": ["read"]
}'::jsonb, updated_at = CURRENT_TIMESTAMP
WHERE name = 'viewer';
