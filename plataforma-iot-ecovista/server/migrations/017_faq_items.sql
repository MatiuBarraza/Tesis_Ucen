-- Migración: FAQ para chatbot
-- Fecha: 2025

CREATE TABLE IF NOT EXISTS faq_items (
  id SERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category VARCHAR(80) DEFAULT 'general',
  keywords TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_faq_items_category ON faq_items(category);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM faq_items LIMIT 1) THEN
    INSERT INTO faq_items (question, answer, category, keywords) VALUES
    ('¿Cómo ver mi consumo?', 'Puedes ver tu consumo en el Panel principal. Ahí encontrarás gráficos y datos de electricidad y agua.', 'consumo', 'consumo, ver, gráficos'),
    ('¿Cómo ahorrar energía?', 'Te recomendamos: apagar luces cuando no las uses, usar electrodomésticos eficientes y revisar las recomendaciones personalizadas en tu panel.', 'ahorro', 'ahorrar, energía, tips'),
    ('¿Cómo crear un ticket de soporte?', 'Ve a la sección Soporte en el menú y haz clic en Nuevo ticket.', 'soporte', 'soporte, ticket, ayuda'),
    ('¿Dónde están mis recomendaciones?', 'Las recomendaciones aparecen en la sección Recomendaciones del menú.', 'recomendaciones', 'recomendaciones, tips');
  END IF;
END $$;
