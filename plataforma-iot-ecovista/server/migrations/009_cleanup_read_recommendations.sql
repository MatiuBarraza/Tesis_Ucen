-- Limpiar recomendaciones ya vistas (is_read = true) para que la lista no quede llena.
-- Comportamiento unificado: al marcar como leída se borra; las antiguas leídas se eliminan aquí.

DELETE FROM recommendations WHERE is_read = true;
