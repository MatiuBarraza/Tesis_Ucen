-- Backfill: copiar envíos existentes (envios_recomendacion) a recommendations
-- para que los usuarios asignados a departamentos vean las recomendaciones ya enviadas.
-- Solo donde el departamento tiene user_id (match usuario-departamento).

INSERT INTO recommendations (user_id, title, description, type, created_by)
SELECT d.user_id, er.titulo, er.descripcion, 'general', er.enviado_por
FROM envios_recomendacion er
INNER JOIN departamentos d ON d.id = er.departamento_id AND d.user_id IS NOT NULL;
