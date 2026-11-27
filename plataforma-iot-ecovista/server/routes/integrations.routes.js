const express = require('express');
const router = express.Router();
const chirpstackIntegrationController = require('../controllers/chirpstack-integration.controller');

router.post(
  '/chirpstack/uplink',
  chirpstackIntegrationController.postUplink
);

module.exports = router;
