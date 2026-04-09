const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcryptjs');

const getUsers = async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            include: { employee: true },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users', error: error.message });
    }
};

const updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;
        const [user] = await prisma.$transaction([
            prisma.user.update({
                where: { id },
                data: { role }
            }),
            prisma.auditLog.create({
                data: {
                    userId: req.user.id,
                    action: 'UPDATE_USER_ROLE',
                    resource: 'User',
                    details: `Updated role for user ID: ${id} to ${role}`
                }
            })
        ]);
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Error updating role', error: error.message });
    }
};

const updateProfile = async (req, res) => {
    try {
        const { userId, firstName, lastName, phone, coordination } = req.body;

        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { employee: true }
        });

        if (!user || !user.employeeId) {
            return res.status(404).json({ message: 'User or Employee record not found' });
        }

        const updatedEmployee = await prisma.employee.update({
            where: { id: user.employeeId },
            data: {
                firstName,
                lastName,
                phone,
                coordination
            }
        });

        res.status(200).json({ message: 'Profile updated successfully', employee: updatedEmployee });
    } catch (error) {
        res.status(500).json({ message: 'Error updating profile', error: error.message });
    }
};

const updatePassword = async (req, res) => {
    try {
        const { userId, oldPassword, newPassword } = req.body;
        console.log(`Update password attempt for UserID: ${userId}`);

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            console.log('User not found');
            return res.status(404).json({ message: 'User not found' });
        }

        const isPasswordCorrect = await bcrypt.compare(oldPassword, user.password);
        if (!isPasswordCorrect) {
            console.log('Incorrect old password');
            return res.status(400).json({ message: 'Incorrect old password' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);
        await prisma.user.update({
            where: { id: userId },
            data: { password: hashedPassword }
        });

        console.log('Password updated successfully');
        res.status(200).json({ message: 'Password updated successfully' });
    } catch (error) {
        console.error('Error updating password:', error);
        res.status(500).json({ message: 'Error updating password', error: error.message });
    }
};

const getAuditLogs = async (req, res) => {
    try {
        const { role } = req.user;
        if (role !== 'ADMIN' && role !== 'IT_ASSISTANCE') {
            return res.status(403).json({ message: 'Unauthorized access to system logs' });
        }

        const logs = await prisma.auditLog.findMany({
            orderBy: { timestamp: 'desc' },
            take: 100 // Limit to last 100 logs
        });
        res.status(200).json(logs);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching audit logs', error: error.message });
    }
};

module.exports = { getUsers, updateUserRole, updateProfile, updatePassword, getAuditLogs };
