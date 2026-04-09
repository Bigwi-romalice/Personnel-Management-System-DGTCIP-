const express = require('express');
const { uploadDocument, getDocuments, deleteDocument, getEmployeeDocuments, getMyDocuments } = require('../controllers/document.controller');
const { auth } = require('../middleware/auth.middleware');
const upload = require('../middleware/upload');
const router = express.Router();

router.post('/', auth, upload.single('file'), uploadDocument);
router.get('/', auth, getDocuments);
router.get('/my', auth, getMyDocuments);
router.get('/employee/:employeeId', auth, getEmployeeDocuments);
router.delete('/:id', auth, deleteDocument);

module.exports = router;
