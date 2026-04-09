const express = require('express');
const { getStats } = require('../controllers/analytics.controller');
const { auth, authorize } = require('../middleware/auth.middleware');
const router = express.Router();

router.get('/stats', auth, authorize(['ADMIN', 'HR', 'SUPERVISOR']), getStats);

module.exports = router;
