const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getStats = async (req, res) => {
    try {
        const { role, id: userId } = req.user;
        let where = {};

        if (role === 'SUPERVISOR') {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                include: { employee: true }
            });
            if (user?.employee?.coordination) {
                where = { coordination: user.employee.coordination };
            }
        }

        const totalEmployees = await prisma.employee.count({ where });
        const activeEmployees = await prisma.employee.count({ where: { ...where, status: 'ACTIVE' } });

        const departments = await prisma.employee.groupBy({
            by: ['department'],
            where,
            _count: { id: true }
        });

        const leavePending = await prisma.leaveRequest.count({
            where: {
                status: 'PENDING',
                ...(role === 'SUPERVISOR' ? { employee: { coordination: where.coordination } } : {})
            }
        });

        // ── Attendance growth: last 6 months ──
        const now = new Date();
        const attendanceMonths = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const start = new Date(d.getFullYear(), d.getMonth(), 1);
            const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
            const count = await prisma.attendance.count({
                where: {
                    date: { gte: start, lte: end },
                    status: 'PRESENT',
                    ...(role === 'SUPERVISOR' ? { employee: { coordination: where.coordination } } : {})
                }
            });
            attendanceMonths.push({
                month: start.toLocaleString('default', { month: 'short', year: '2-digit' }),
                count
            });
        }

        // ── Performance trends: monthly average scores ──
        const perfMonths = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const start = new Date(d.getFullYear(), d.getMonth(), 1);
            const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
            const evals = await prisma.performanceEvaluation.findMany({
                where: {
                    periodEnd: { gte: start, lte: end },
                    score: { not: null },
                    ...(role === 'SUPERVISOR' ? { employee: { coordination: where.coordination } } : {})
                },
                select: { score: true }
            });
            const avg = evals.length > 0
                ? parseFloat((evals.reduce((s, e) => s + (e.score || 0), 0) / evals.length).toFixed(1))
                : null;
            perfMonths.push({
                month: start.toLocaleString('default', { month: 'short', year: '2-digit' }),
                avg
            });
        }

        // ── Goal status distribution ──
        const goalStatus = await prisma.goal.groupBy({
            by: ['status'],
            where: (role === 'SUPERVISOR' ? { employee: { coordination: where.coordination } } : {}),
            _count: { id: true }
        });

        // ── Leave distribution ──
        const leaveByType = await prisma.leaveRequest.groupBy({
            by: ['type'],
            where: (role === 'SUPERVISOR' ? { employee: { coordination: where.coordination } } : {}),
            _count: { id: true }
        });

        // ── Coordinations ── (Only relevant for global view)
        let coordinations = [];
        if (role !== 'SUPERVISOR') {
            coordinations = await prisma.employee.groupBy({
                by: ['coordination'],
                _count: { id: true }
            });
        }

        const totalAbsences = await prisma.attendance.count({
            where: {
                status: 'ABSENT',
                ...(role === 'SUPERVISOR' ? { employee: { coordination: where.coordination } } : {})
            }
        });

        const totalLate = await prisma.attendance.count({
            where: {
                status: 'LATE',
                ...(role === 'SUPERVISOR' ? { employee: { coordination: where.coordination } } : {})
            }
        });

        const recentAttendance = await prisma.attendance.findMany({
            where: (role === 'SUPERVISOR' ? { employee: { coordination: where.coordination } } : {}),
            orderBy: { checkIn: 'desc' },
            take: 5,
            include: { employee: true }
        });

        res.status(200).json({
            totalEmployees,
            activeEmployees,
            departments,
            coordinations,
            leavePending,
            attendanceMonths,
            perfMonths,
            goalStatus,
            leaveByType,
            totalAbsences,
            totalLate,
            recentAttendance
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching stats', error: error.message });
    }
};

module.exports = { getStats };
