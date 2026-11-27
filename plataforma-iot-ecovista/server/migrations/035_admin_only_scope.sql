-- Migración 035 — Admin-only scope
-- Fecha: 2026-06-28
--
-- Alinea la DB con la regla .cursor/rules/admin-only-scope.mdc:
--   * Los roles 'resident' y 'viewer' quedan deshabilitados (no se borran:
--     mantenemos histórico de auditoría y posibilidad de reactivar).
--   * Todo usuario que no tenga rol 'admin' recibe el rol 'admin' adicional.
--   * Se quitan las asignaciones de 'resident' y 'viewer' en user_roles
--     (los usuarios reales quedan SOLO como admin; las filas históricas se
--     pueden reconstruir desde audit_log si existe).
--
-- Cómo revertir esta migración (no automático):
--   UPDATE roles SET disabled = false WHERE name IN ('resident', 'viewer');
--   -- Re-asignar manualmente user_roles según necesidad.

BEGIN;

-- 1) Columna `disabled` en roles (idempotente)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'roles' AND column_name = 'disabled'
  ) THEN
    ALTER TABLE roles
      ADD COLUMN disabled BOOLEAN NOT NULL DEFAULT false;
  END IF;
END $$;

-- 2) Deshabilitar resident y viewer (no se borran los registros)
UPDATE roles
SET disabled  = true,
    updated_at = CURRENT_TIMESTAMP
WHERE name IN ('resident', 'viewer');

-- 3) Promover a admin a todo usuario que aún no lo sea
DO $$
DECLARE
  admin_role_id INTEGER;
BEGIN
  SELECT id INTO admin_role_id FROM roles WHERE name = 'admin' LIMIT 1;

  IF admin_role_id IS NULL THEN
    RAISE EXCEPTION 'Rol admin no existe — abortar migración';
  END IF;

  -- Insertar asignación admin a cada usuario que no la tenga
  INSERT INTO user_roles (user_id, role_id)
  SELECT u.id, admin_role_id
  FROM users u
  WHERE NOT EXISTS (
    SELECT 1 FROM user_roles ur
    WHERE ur.user_id = u.id AND ur.role_id = admin_role_id
  )
  ON CONFLICT (user_id, role_id) DO NOTHING;
END $$;

-- 4) Quitar asignaciones a roles deshabilitados
--    (los usuarios reales quedan SOLO con admin)
DELETE FROM user_roles
WHERE role_id IN (
  SELECT id FROM roles WHERE name IN ('resident', 'viewer')
);

-- 5) Índice para filtros frecuentes por roles activos
CREATE INDEX IF NOT EXISTS idx_roles_disabled ON roles(disabled);

-- 6) Sanity check — el usuario 'admin' sigue teniendo rol admin
DO $$
DECLARE
  admin_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO admin_count
  FROM user_roles ur
  JOIN users u  ON u.id = ur.user_id
  JOIN roles r  ON r.id = ur.role_id
  WHERE u.username = 'admin' AND r.name = 'admin';

  IF admin_count = 0 THEN
    RAISE EXCEPTION 'Sanity check fallido: el usuario admin perdió su rol admin';
  END IF;
END $$;

COMMIT;
