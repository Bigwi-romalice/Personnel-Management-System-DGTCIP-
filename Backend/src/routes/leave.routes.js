const express = require('express');
const { requestLeave, updateLeaveStatus, getLeaves } = require('../controllers/leave.controller');
const { auth, authorize } = require('../middleware/auth.middleware');
const router = express.Router();

router.post('/request', auth, requestLeave);
router.patch('/:id', auth, authorize(['HR', 'ADMIN']), updateLeaveStatus);
router.get('/', auth, getLeaves);

module.exports = router;
