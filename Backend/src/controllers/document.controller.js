const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const path = require('path');
const fs = require('fs');

const uploadDocument = async (req, res) => {
    try {
        const { role, id: userId } = req.user;
        let { employeeId, type } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        // Security check and ID resolution
        if (role !== 'HR' && role !== 'ADMIN') {
            // Force non-admins to only upload for themselves
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { employeeId: true }
            });

            if (!user?.employeeId) {
                return res.status(403).json({ message: 'User is not linked to an employee record' });
            }
            employeeId = user.employeeId;
        } else if (!employeeId) {
            // For HR/ADMIN, if they didn't specify an employeeId (e.g. from their own profile),
            // auto-default to their own ID.
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { employeeId: true }
            });
            employeeId = user?.employeeId;

            if (!employeeId) {
                return res.status(400).json({ message: 'Please select an employee or link your account to an employee record' });
            }
        }

        const document = await prisma.document.create({
            data: {
                employeeId,
                name: req.file.originalname,
                type: type || 'OTHER',
                url: `/uploads/${req.file.filename}`,
                version: 1
            }
        });

        res.status(201).json(document);
    } catch (error) {
        console.error("Upload error detail:", error);
        res.status(500).json({ message: 'Error uploading document', error: error.message });
    }
};

const getMyDocuments = async (req, res) => {
    try {
        const { id: userId } = req.user;
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { employeeId: true }
        });

        if (!user?.employeeId) {
            return res.status(200).json([]);
        }

        const documents = await prisma.document.findMany({
            where: { employeeId: user.employeeId },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json(documents);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching your documents', error: error.message });
    }
};

const getDocuments = async (req, res) => {
    try {
        const { role, id: userId } = req.user;
        let where = {};

        // If not HR or Admin, only show own documents
        if (role !== 'HR' && role !== 'ADMIN') {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { employeeId: true }
            });

            if (user?.employeeId) {
                where = { employeeId: user.employeeId };
            } else {
                return res.status(200).json([]);
            }
        }

        const documents = await prisma.document.findMany({
            where,
            include: { employee: true },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json(documents);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching documents', error: error.message });
    }
};

const deleteDocument = async (req, res) => {
    try {
        const { id } = req.params;
        const { role, id: userId } = req.user;

        // Find the document first
        const document = await prisma.document.findUnique({
            where: { id },
            include: { employee: { include: { user: true } } }
        });

        if (!document) {
            return res.status(404).json({ message: 'Document not found' });
        }

        // Check permission: owner or admin/HR
        const isAdminOrHR = role === 'ADMIN' || role === 'HR';
        const isOwner = document.employee?.user?.id === userId;

        if (!isAdminOrHR && !isOwner) {
            return res.status(403).json({ message: 'You do not have permission to delete this document' });
        }

        // Delete the physical file from disk
        const filePath = path.join(__dirname, '../../public', document.url);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        // Delete from database
        await prisma.document.delete({ where: { id } });

        res.status(200).json({ message: 'Document deleted successfully' });
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ message: 'Error deleting document', error: error.message });
    }
};

const getEmployeeDocuments = async (req, res) => {
    try {
        const { employeeId } = req.params;
        const { role, id: userId } = req.user;

        // Security check: If not HR or Admin, ensure the user is requesting their own docs
        if (role !== 'HR' && role !== 'ADMIN') {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { employeeId: true }
            });

            if (user?.employeeId !== employeeId) {
                return res.status(403).json({ message: 'You can only view your own documents' });
            }
        }

        const documents = await prisma.document.findMany({
            where: { employeeId },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json(documents);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching employee documents', error: error.message });
    }
};

module.exports = { uploadDocument, getDocuments, deleteDocument, getEmployeeDocuments, getMyDocuments };
