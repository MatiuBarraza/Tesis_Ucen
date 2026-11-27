/**
 * FAQ Routes
 */
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth.middleware');
const faqController = require('../controllers/faq.controller');

router.get('/', authenticateToken, faqController.listFaq);

module.exports = router;
