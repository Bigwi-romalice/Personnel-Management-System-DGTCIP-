const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const path = require('path');
const fs = require('fs');

const uploadInstitutionalDoc = async (req, res) => {
    try {
        const { title, description, category } = req.body;
        const { id: userId } = req.user;

        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        if (!title) {
            return res.status(400).json({ message: 'Title is required' });
        }

        const ext = path.extname(req.file.originalname).toLowerCase();
        const doc = await prisma.institutionalDocument.create({
            data: {
                title,
                description: description || null,
                category: category || 'OTHER',
                url: `/uploads/institutional/${req.file.filename}`,
                fileType: ext,
                uploadedBy: userId,
            }
        });

        res.status(201).json(doc);
    } catch (error) {
        console.error('Institutional upload error:', error);
        res.status(500).json({ message: 'Error uploading document', error: error.message });
    }
};

const getInstitutionalDocs = async (req, res) => {
    try {
        const { category } = req.query;
        const where = category ? { category } : {};

        const docs = await prisma.institutionalDocument.findMany({
            where,
            orderBy: { createdAt: 'desc' }
        });

        res.status(200).json(docs);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching institutional documents', error: error.message });
    }
};

const deleteInstitutionalDoc = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.user;

        if (role !== 'ADMIN' && role !== 'HR') {
            return res.status(403).json({ message: 'Only ADMIN or HR can delete institutional documents' });
        }

        const doc = await prisma.institutionalDocument.findUnique({ where: { id } });
        if (!doc) return res.status(404).json({ message: 'Document not found' });

        const filePath = path.join(__dirname, '../../public', doc.url);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        await prisma.institutionalDocument.delete({ where: { id } });
        res.status(200).json({ message: 'Document deleted successfully' });
    } catch (error) {
        console.error('Institutional delete error:', error);
        res.status(500).json({ message: 'Error deleting document', error: error.message });
    }
};

module.exports = { uploadInstitutionalDoc, getInstitutionalDocs, deleteInstitutionalDoc };
