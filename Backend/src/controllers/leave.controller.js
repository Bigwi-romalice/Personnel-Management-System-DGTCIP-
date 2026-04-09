const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const requestLeave = async (req, res) => {
    try {
        const { employeeId, type, startDate, endDate, reason } = req.body;
        const { role, id: userId } = req.user;

        if (!employeeId || !type || !startDate || !endDate) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        // Security check: Regular employees can only request for themselves
        if (role !== 'ADMIN' && role !== 'HR') {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { employeeId: true }
            });

            if (!user || user.employeeId !== employeeId) {
                return res.status(403).json({ message: 'Unauthorized: You can only request leave for yourself' });
            }
        }

        const leave = await prisma.leaveRequest.create({
            data: {
                employeeId,
                type,
                startDate: new Date(startDate),
                endDate: new Date(endDate),
                reason,
                status: 'PENDING'
            }
        });

        res.status(201).json(leave);
    } catch (error) {
        console.error("Prisma Leave Creation Error:", error);
        res.status(500).json({ message: 'Error requesting leave', error: error.message });
    }
};

const updateLeaveStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, approvedBy } = req.body;

        // Fetch the leave request first to get dates and employeeId
        const leaveRequest = await prisma.leaveRequest.findUnique({
            where: { id }
        });

        if (!leaveRequest) {
            return res.status(404).json({ message: 'Leave request not found' });
        }

        const oldStatus = leaveRequest.status;

        const leave = await prisma.leaveRequest.update({
            where: { id },
            data: { status, approvedBy }
        });

        // If status changed to APPROVED, increment usedLeaveDays
        if (status === 'APPROVED' && oldStatus !== 'APPROVED') {
            const startDate = new Date(leaveRequest.startDate);
            const endDate = new Date(leaveRequest.endDate);
            const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
            const daysUsed = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

            await prisma.employee.update({
                where: { id: leaveRequest.employeeId },
                data: {
                    usedLeaveDays: {
                        increment: daysUsed
                    }
                }
            });
        } 
        // If it was already APPROVED and now it is something else (REJECTED/PENDING), decrement
        else if (oldStatus === 'APPROVED' && status !== 'APPROVED') {
            const startDate = new Date(leaveRequest.startDate);
            const endDate = new Date(leaveRequest.endDate);
            const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
            const daysUsed = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

            await prisma.employee.update({
                where: { id: leaveRequest.employeeId },
                data: {
                    usedLeaveDays: {
                        decrement: daysUsed
                    }
                }
            });
        }

        res.status(200).json(leave);
    } catch (error) {
        console.error("Update Leave Status Error:", error);
        res.status(500).json({ message: 'Error updating leave', error: error.message });
    }
};

const getLeaves = async (req, res) => {
    try {
        const { role, id: userId } = req.user;
        let where = {};

        // If not HR or Admin, only show own leave requests
        if (role !== 'HR' && role !== 'ADMIN') {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { employeeId: true }
            });

            if (user?.employeeId) {
                where = { employeeId: user.employeeId };
            } else {
                return res.status(200).json([]); // No employee record, no leave history
            }
        }

        const leaves = await prisma.leaveRequest.findMany({
            where,
            include: { employee: true },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json(leaves);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching leaves', error: error.message });
    }
};

module.exports = { requestLeave, updateLeaveStatus, getLeaves };
