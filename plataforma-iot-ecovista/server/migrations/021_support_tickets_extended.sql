-- Migración: Ampliar support_tickets para tickets profesionales e imprimibles
-- Fecha: 2025
-- Campos: ticket_number, category, contact_email, contact_phone, resolved_at, closed_at, resolution_notes

-- Agregar columnas nuevas
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS ticket_number VARCHAR(50) UNIQUE;
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'consulta' CHECK (category IN ('consulta', 'reclamo', 'mantenimiento', 'facturacion', 'servicios', 'otro'));
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS contact_email VARCHAR(200);
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(50);
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMP;
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP;
ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS resolution_notes TEXT;

-- Índice para ticket_number (búsqueda rápida)
CREATE INDEX IF NOT EXISTS idx_support_tickets_ticket_number ON support_tickets(ticket_number);

-- Generar ticket_number para registros existentes (formato: ECO-YYYY-NNNN)
UPDATE support_tickets st
SET ticket_number = 'ECO-' || TO_CHAR(created_at, 'YYYY') || '-' || LPAD(st.id::TEXT, 4, '0')
WHERE ticket_number IS NULL;
