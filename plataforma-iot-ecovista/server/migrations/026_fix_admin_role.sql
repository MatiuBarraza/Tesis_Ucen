-- Asegura que el usuario 'admin' tenga UNICAMENTE el rol 'admin'.
-- En instalaciones previas se asigno tambien el rol 'resident' al admin
-- (por el seed que asigna 'resident' a usuarios sin rol cuando se ejecuta
-- antes de que la asignacion admin->admin haya tomado efecto), lo que
-- provocaba que el endpoint /me devolviera 'resident' en algunos casos.

DELETE FROM user_roles
WHERE user_id IN (SELECT id FROM users WHERE username = 'admin')
  AND role_id IN (SELECT id FROM roles WHERE name <> 'admin');

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u, roles r
WHERE u.username = 'admin' AND r.name = 'admin'
ON CONFLICT (user_id, role_id) DO NOTHING;
