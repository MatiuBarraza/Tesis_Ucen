-- Migración: Recordatorios de usuario
-- Fecha: 2025

CREATE TABLE IF NOT EXISTS user_reminders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  description TEXT,
  reminder_at TIMESTAMP NOT NULL,
  type VARCHAR(50) DEFAULT 'manual' CHECK (type IN ('manual', 'consumo_alto', 'pago', 'mantenimiento')),
  related_entity VARCHAR(80),
  related_id INTEGER,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_reminders_user ON user_reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_user_reminders_reminder_at ON user_reminders(reminder_at);
