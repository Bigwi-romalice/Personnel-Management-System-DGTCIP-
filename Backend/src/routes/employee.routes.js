const express = require('express');
const { createEmployee, getEmployees, uploadPhoto, updateEmployee } = require('../controllers/employee.controller');
const { auth, authorize } = require('../middleware/auth.middleware');
const router = express.Router();

const upload = require('../middleware/upload.middleware');

router.post('/', auth, authorize(['ADMIN', 'HR']), upload.array('documents', 5), createEmployee);
router.post('/upload-photo', auth, upload.single('photo'), uploadPhoto);
router.get('/', auth, getEmployees);
router.patch('/:id', auth, authorize(['ADMIN', 'HR']), updateEmployee);

module.exports = router;
