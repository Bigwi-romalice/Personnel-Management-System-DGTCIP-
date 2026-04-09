const express = require('express');
const { checkIn, checkOut, getAttendance, markAbsent } = require('../controllers/attendance.controller');
const { auth, authorize } = require('../middleware/auth.middleware');
const router = express.Router();

router.post('/check-in', auth, checkIn);
router.post('/check-out', auth, checkOut);
router.post('/mark-absent', auth, authorize(['HR', 'ADMIN', 'SUPERVISOR']), markAbsent);
router.get('/', auth, getAttendance);

module.exports = router;
