const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const createEmployee = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            email,
            phone,
            department,
            position,
            coordination,
            hireDate,
            totalLeaveDays,
            role: assignedRole
        } = req.body;

        // history comes as a JSON string when using multipart/form-data
        let history = [];
        if (req.body.history) {
            try {
                history = JSON.parse(req.body.history);
            } catch (e) {
                console.error("Error parsing history:", e);
                history = [];
            }
        }

        // Automated Employee ID Generation (DGTCIP-YYYY-RANDOM)
        let employeeNumber;
        let isUnique = false;
        while (!isUnique) {
            const year = new Date().getFullYear();
            const random = Math.floor(1000 + Math.random() * 9000);
            employeeNumber = `DGTCIP-${year}-${random}`;
            const existing = await prisma.employee.findUnique({ where: { employeeNumber } });
            if (!existing) isUnique = true;
        }

        // Check if email already exists
        const existingEmail = await prisma.user.findUnique({ where: { email } });
        if (existingEmail) {
            return res.status(400).json({ message: 'An account with this email already exists' });
        }

        // Check if phone already exists
        if (phone) {
            const existingPhone = await prisma.employee.findUnique({ where: { phone } });
            if (existingPhone) {
                return res.status(400).json({
                    message: `This phone number is already assigned to ${existingPhone.firstName} ${existingPhone.lastName} (${existingPhone.employeeNumber})`
                });
            }
        }

        // Handle File Uploads
        const documents = req.files ? req.files.map(file => ({
            name: file.originalname,
            type: 'OTHER', // Must match Prisma DocumentType enum
            url: `/uploads/${file.filename}`,
            version: 1
        })) : [];

        const result = await prisma.$transaction(async (tx) => {
            const employee = await tx.employee.create({
                data: {
                    employeeNumber,
                    firstName,
                    lastName,
                    email,
                    phone,
                    department,
                    position,
                    coordination,
                    hireDate: new Date(hireDate),
                    totalLeaveDays: totalLeaveDays ? parseInt(totalLeaveDays) : 30,
                    history: {
                        create: history.map((item) => ({
                            company: item.company,
                            position: item.position,
                            startDate: new Date(item.startDate),
                            endDate: item.endDate ? new Date(item.endDate) : null,
                            description: item.description
                        }))
                    },
                    documents: {
                        create: documents
                    }
                },
                include: { history: true, documents: true }
            });

            const bcrypt = require('bcryptjs');
            const hashedPassword = await bcrypt.hash('Welcome@123', 12);

            await tx.user.create({
                data: {
                    email: email,
                    password: hashedPassword,
                    role: assignedRole || 'STAFF',
                    employeeId: employee.id
                }
            });

            return employee;
        });

        res.status(201).json(result);
    } catch (error) {
        console.error("Create Employee Error:", error);
        if (error.code === 'P2002') {
            return res.status(400).json({ message: 'Duplicate value detected: ' + error.meta?.target?.join(', ') });
        }
        res.status(500).json({ message: 'Error creating employee', error: error.message });
    }
};

const getEmployees = async (req, res) => {
    try {
        const employees = await prisma.employee.findMany({
            include: {
                history: true,
                user: {
                    select: { role: true }
                }
            }
        });
        res.status(200).json(employees);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching employees', error: error.message });
    }
};

const uploadPhoto = async (req, res) => {
    try {
        const { employeeId } = req.body;
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

        const photoUrl = `/uploads/${req.file.filename}`;
        const updated = await prisma.employee.update({
            where: { id: employeeId },
            data: { photo: photoUrl }
        });

        res.status(200).json({ photo: photoUrl });
    } catch (error) {
        res.status(500).json({ message: 'Error uploading photo', error: error.message });
    }
};

const updateEmployee = async (req, res) => {
    try {
        const { id } = req.params;
        const updateData = { ...req.body };
        
        // Remove fields that shouldn't be updated directly through this endpoint or need special handling
        delete updateData.id;
        delete updateData.employeeNumber;
        
        if (updateData.hireDate) {
            updateData.hireDate = new Date(updateData.hireDate);
        }

        if (updateData.totalLeaveDays) {
            updateData.totalLeaveDays = parseInt(updateData.totalLeaveDays);
        }

        if (updateData.usedLeaveDays) {
            updateData.usedLeaveDays = parseInt(updateData.usedLeaveDays);
        }

        const employee = await prisma.employee.update({
            where: { id },
            data: updateData
        });

        res.status(200).json(employee);
    } catch (error) {
        console.error("Update Employee Error:", error);
        res.status(500).json({ message: 'Error updating employee', error: error.message });
    }
};

module.exports = { createEmployee, getEmployees, uploadPhoto, updateEmployee };
