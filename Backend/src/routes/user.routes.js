const express = require('express');
const { getUsers, updateUserRole, updateProfile, updatePassword, getAuditLogs } = require('../controllers/user.controller');
const { auth } = require('../middleware/auth.middleware');
const router = express.Router();

router.get('/', getUsers);
router.get('/logs', auth, getAuditLogs);
router.put('/:id/role', updateUserRole);
router.post('/update-profile', updateProfile);
router.post('/update-password', updatePassword);

module.exports = router;
