const express = require('express');
const { uploadInstitutionalDoc, getInstitutionalDocs, deleteInstitutionalDoc } = require('../controllers/institutional.controller');
const { auth, authorize } = require('../middleware/auth.middleware');
const router = express.Router();

// Custom Multer for institutional uploads (separate subfolder)
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const instDir = path.join(__dirname, '../../public/uploads/institutional');
if (!fs.existsSync(instDir)) fs.mkdirSync(instDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, instDir),
    filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, unique + path.extname(file.originalname));
    }
});
const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB

router.post('/', auth, authorize(['ADMIN', 'HR', 'SUPERVISOR']), upload.single('file'), uploadInstitutionalDoc);
router.get('/', auth, getInstitutionalDocs);
router.delete('/:id', auth, authorize(['ADMIN', 'HR', 'SUPERVISOR']), deleteInstitutionalDoc);

module.exports = router;
