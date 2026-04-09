const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const socket = require('../socket');
const { randomUUID } = require('crypto');

const checkIn = async (req, res) => {
    try {
        const { employeeId, latitude, longitude } = req.body;
        const { role, id: userId } = req.user;

        if (!employeeId) return res.status(400).json({ message: 'Employee ID is required' });

        // Security check: Regular employees can only check in for themselves
        if (role !== 'ADMIN' && role !== 'HR' && role !== 'SUPERVISOR') {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { employeeId: true }
            });
            if (!user || user.employeeId !== employeeId) {
                return res.status(403).json({ message: 'Unauthorized: You can only check in for yourself' });
            }
        }

        const now = new Date();
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const existing = await prisma.attendance.findFirst({
            where: { employeeId, date }
        });

        if (existing) return res.status(400).json({ message: 'Already checked in today' });

        // Determine if late (After 08:00 AM)
        const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0, 0);
        const isLate = now > cutoff;

        let status = 'PRESENT';
        let lateNumber = null;

        if (isLate) {
            status = 'LATE';
            // Count previous late arrivals to determine sequence
            const lateCount = await prisma.attendance.count({
                where: { employeeId, status: 'LATE' }
            });
            lateNumber = lateCount + 1;
        }

        const attendance = await prisma.attendance.create({
            data: {
                employeeId,
                checkIn: now,
                date,
                latitude: latitude ? parseFloat(latitude) : null,
                longitude: longitude ? parseFloat(longitude) : null,
                status,
                lateNumber
            },
            include: { employee: true }
        });

        // Notify Admins, HRs and Supervisors
        try {
            const notifiedUsers = await prisma.user.findMany({
                where: { role: { in: ['ADMIN', 'HR', 'SUPERVISOR'] } }
            });
            const notifications = notifiedUsers.map(u => ({
                id: randomUUID(),
                userId: u.id,
                message: `${attendance.employee.firstName} ${attendance.employee.lastName} checked in.`,
                type: 'ATTENDANCE_CHECKIN'
            }));
            if (notifications.length > 0) {
                await prisma.notification.createMany({ data: notifications });
                socket.getIO().to('admin_hr_room').emit('new_notification', {
                    id: notifications[0].id,
                    message: `${attendance.employee.firstName} ${attendance.employee.lastName} checked in.`,
                    type: 'ATTENDANCE_CHECKIN',
                    time: new Date()
                });
            }
        } catch (notifErr) {
            console.error("Error sending notification:", notifErr);
        }

        res.status(201).json(attendance);
    } catch (error) {
        res.status(500).json({ message: 'Error checking in', error: error.message });
    }
};

const checkOut = async (req, res) => {
    try {
        const { employeeId } = req.body;
        const { role, id: userId } = req.user;

        if (!employeeId) return res.status(400).json({ message: 'Employee ID is required' });

        // Security check: Regular employees can only check out for themselves
        if (role !== 'ADMIN' && role !== 'HR' && role !== 'SUPERVISOR') {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { employeeId: true }
            });
            if (!user || user.employeeId !== employeeId) {
                return res.status(403).json({ message: 'Unauthorized: You can only check out for yourself' });
            }
        }

        const now = new Date();
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const attendance = await prisma.attendance.findFirst({
            where: { employeeId, date, checkOut: null }
        });

        if (!attendance) return res.status(404).json({ message: 'No active check-in found' });

        const updated = await prisma.attendance.update({
            where: { id: attendance.id },
            data: { checkOut: now },
            include: { employee: true }
        });

        // Notify Admins and HRs
        try {
            const hrAdminUsers = await prisma.user.findMany({
                where: { role: { in: ['ADMIN', 'HR'] } }
            });
            const notifications = hrAdminUsers.map(u => ({
                id: randomUUID(),
                userId: u.id,
                message: `${updated.employee.firstName} ${updated.employee.lastName} checked out.`,
                type: 'ATTENDANCE_CHECKOUT'
            }));
            if (notifications.length > 0) {
                await prisma.notification.createMany({ data: notifications });
                socket.getIO().to('admin_hr_room').emit('new_notification', {
                    id: notifications[0].id,
                    message: `${updated.employee.firstName} ${updated.employee.lastName} checked out.`,
                    type: 'ATTENDANCE_CHECKOUT',
                    time: new Date()
                });
            }
        } catch (notifErr) {
            console.error("Error sending notification:", notifErr);
        }

        res.status(200).json(updated);
    } catch (error) {
        res.status(500).json({ message: 'Error checking out', error: error.message });
    }
};

const getAttendance = async (req, res) => {
    try {
        const { role, id: userId } = req.user;
        let where = {};

        // Role-based visibility logic
        if (role === 'ADMIN' || role === 'HR' || role === 'SUPERVISOR') {
            // Managers, Admins and Supervisors see all attendance logs
            where = {};
        } else {
            // STAFF / IT_ASSISTANCE see only own attendance logs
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

        const logs = await prisma.attendance.findMany({
            where,
            include: { employee: true },
            orderBy: { checkIn: 'desc' }
        });
        res.status(200).json(logs);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching logs', error: error.message });
    }
};

const markAbsent = async (req, res) => {
    try {
        const { employeeId, date } = req.body;
        const { role } = req.user;

        // Security check: Only Admin, HR or Supervisor can mark absent
        if (role !== 'ADMIN' && role !== 'HR' && role !== 'SUPERVISOR') {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        if (!employeeId) return res.status(400).json({ message: 'Employee ID is required' });

        const targetDate = date ? new Date(date) : new Date();
        const startOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());

        // Check if a record already exists for this date
        const existing = await prisma.attendance.findFirst({
            where: { employeeId, date: startOfDay }
        });

        if (existing) {
            return res.status(400).json({ message: 'A record already exists for this employee on this date' });
        }

        // Count existing absences for this employee to determine the sequence number
        const absenceCount = await prisma.attendance.count({
            where: { employeeId, status: 'ABSENT' }
        });

        const attendance = await prisma.attendance.create({
            data: {
                employeeId,
                date: startOfDay,
                status: 'ABSENT',
                absenceNumber: absenceCount + 1
            }
        });

        res.status(201).json(attendance);
    } catch (error) {
        res.status(500).json({ message: 'Error marking absence', error: error.message });
    }
};

module.exports = { checkIn, checkOut, getAttendance, markAbsent };
