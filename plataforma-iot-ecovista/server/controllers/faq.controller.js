/**
 * FAQ Controller - Preguntas frecuentes para el chatbot
 */
const { query } = require('../database');

/**
 * GET /api/faq?q=texto - Lista FAQs (con busqueda opcional)
 */
const listFaq = async (req, res, next) => {
  try {
    const q = (req.query.q || '').toString().trim().toLowerCase();
    const result = await query(
      `SELECT id, question, answer, category, keywords
       FROM faq_items
       ORDER BY category, id`
    );

    let items = result.rows;
    if (q) {
      items = items.filter((f) => {
        const haystack = `${f.question} ${f.answer} ${f.keywords || ''}`.toLowerCase();
        return haystack.includes(q);
      });
    }

    res.json({ items });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listFaq
};
