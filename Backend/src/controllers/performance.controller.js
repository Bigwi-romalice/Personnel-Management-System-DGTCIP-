const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const socket = require('../socket');
const { randomUUID } = require('crypto');

// Roles that can create/manage goals and evaluations
const MANAGER_ROLES = ['ADMIN', 'HR', 'SUPERVISOR'];

const createEvaluation = async (req, res) => {
    try {
        const { employeeId, evaluatorId, periodStart, periodEnd, score, feedback, metrics } = req.body;
        const { role, id: authUserId } = req.user;

        if (!MANAGER_ROLES.includes(role)) {
            return res.status(403).json({ message: 'Unauthorized: Only HR, Admin or Supervisor can create evaluations' });
        }

        // ── Hierarchy Verification ──
        const targetEmployee = await prisma.employee.findUnique({
            where: { id: employeeId },
            include: { user: true }
        });

        if (!targetEmployee) return res.status(404).json({ message: 'Target employee not found' });

        const targetRole = targetEmployee.user?.role || 'STAFF';

        if (role === 'SUPERVISOR') {
            // Supervisors can ONLY evaluate STAFF in their own coordination
            const supervisor = await prisma.user.findUnique({
                where: { id: authUserId },
                include: { employee: true }
            });

            if (['ADMIN', 'HR', 'SUPERVISOR'].includes(targetRole)) {
                return res.status(403).json({ message: 'Supervisors can only evaluate non-managerial employees' });
            }

            if (supervisor.employee?.coordination && targetEmployee.coordination !== supervisor.employee?.coordination) {
                return res.status(403).json({ message: 'You can only evaluate employees within your coordination' });
            }
        } else if (role === 'HR' || role === 'ADMIN') {
            // Admins/HR can evaluate anyone, but hierarchy logic suggests they do Supervisors
            // We allow it generally, but keep the instruction in mind for UI
        }

        const evaluation = await prisma.$transaction(async (tx) => {
            const evalObj = await tx.performanceEvaluation.create({
                data: {
                    employeeId,
                    evaluatorId,
                    periodStart: new Date(periodStart),
                    periodEnd: new Date(periodEnd),
                    score,
                    feedback,
                    status: 'COMPLETED',
                    metrics: {
                        create: metrics.map((m) => ({
                            name: m.name,
                            value: m.value,
                            weight: m.weight || 1.0
                        }))
                    }
                },
                include: { metrics: true }
            });

            await tx.auditLog.create({
                data: {
                    userId: authUserId,
                    action: 'CREATE_EVALUATION',
                    resource: 'Performance',
                    details: `Created evaluation for employee ID: ${employeeId} (${targetEmployee.firstName} ${targetEmployee.lastName}) with score ${score}`
                }
            });

            const notifications = [];

            // Target employee notification
            if (targetEmployee.user) {
                notifications.push({
                    id: randomUUID(),
                    userId: targetEmployee.user.id,
                    message: `New Performance Evaluation Received. Score: ${score}`,
                    type: 'EVALUATION'
                });
            }

            // Supervisor notifications
            if (targetEmployee.coordination) {
                const supervisors = await tx.user.findMany({
                    where: {
                        role: 'SUPERVISOR',
                        employee: { coordination: targetEmployee.coordination }
                    }
                });

                supervisors.forEach(sup => {
                    if (sup.id !== authUserId) {
                        notifications.push({
                            id: randomUUID(),
                            userId: sup.id,
                            message: `Performance Evaluation created for ${targetEmployee.firstName} ${targetEmployee.lastName}. Score: ${score}`,
                            type: 'EVALUATION'
                        });
                    }
                });
            }

            if (notifications.length > 0) {
                await tx.notification.createMany({ data: notifications });

                // Emit socket events across created notifications
                try {
                    const io = socket.getIO();
                    notifications.forEach(n => {
                        io.to(`user_${n.userId}`).emit('new_notification', {
                            id: n.id,
                            message: n.message,
                            type: n.type,
                            time: new Date()
                        });
                    });
                } catch (socketError) {
                    console.error("Socket error during evaluation notification emit:", socketError);
                }
            }

            return evalObj;
        });

        res.status(201).json(evaluation);
    } catch (error) {
        res.status(500).json({ message: 'Error creating evaluation', error: error.message });
    }
};

const getEvaluations = async (req, res) => {
    try {
        const { role, id: userId } = req.user;
        let where = {};

        if (role === 'ADMIN' || role === 'HR' || role === 'SUPERVISOR') {
            // Full visibility for Admin, HR, and Supervisors
            where = {};
        } else {
            // STAFF / IT_ASSISTANCE → only own evaluations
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

        const evaluations = await prisma.performanceEvaluation.findMany({
            where,
            include: { employee: true, metrics: true },
            orderBy: { periodEnd: 'desc' }
        });
        res.status(200).json(evaluations);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching evaluations', error: error.message });
    }
};

const getGoals = async (req, res) => {
    try {
        const { role, id: userId } = req.user;
        const { employeeId: queryEmployeeId } = req.query;
        let where = {};

        if (role === 'ADMIN' || role === 'HR' || role === 'SUPERVISOR') {
            // Full visibility for Admin, HR, and Supervisors
            where = queryEmployeeId ? { employeeId: queryEmployeeId } : {};
        } else {
            // STAFF / IT_ASSISTANCE → only own goals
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

        const goals = await prisma.goal.findMany({
            where,
            include: { employee: true },
            orderBy: { deadline: 'asc' }
        });
        res.status(200).json(goals);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching goals', error: error.message });
    }
};

const createGoal = async (req, res) => {
    try {
        const { employeeId, title, description, deadline, progress } = req.body;
        const { role, id: authUserId } = req.user;

        if (!MANAGER_ROLES.includes(role)) {
            return res.status(403).json({ message: 'Unauthorized: Only HR, Admin or Supervisor can create goals' });
        }

        if (!employeeId || !title || !deadline) {
            return res.status(400).json({ message: 'Missing required fields' });
        }

        // ── Hierarchy Verification ──
        const targetEmployee = await prisma.employee.findUnique({
            where: { id: employeeId },
            include: { user: true }
        });

        if (!targetEmployee) return res.status(404).json({ message: 'Target employee not found' });

        const targetRole = targetEmployee.user?.role || 'STAFF';

        if (role === 'SUPERVISOR') {
            const supervisor = await prisma.user.findUnique({
                where: { id: authUserId },
                include: { employee: true }
            });

            if (['ADMIN', 'HR', 'SUPERVISOR'].includes(targetRole)) {
                return res.status(403).json({ message: 'Supervisors can only assign goals to non-managerial employees' });
            }

            if (supervisor.employee?.coordination && targetEmployee.coordination !== supervisor.employee?.coordination) {
                return res.status(403).json({ message: 'You can only assign goals within your coordination' });
            }
        }

        const goal = await prisma.$transaction(async (tx) => {
            const goalObj = await tx.goal.create({
                data: {
                    employeeId,
                    title,
                    description,
                    deadline: new Date(deadline),
                    status: 'NOT_STARTED',
                    progress: progress || 0
                },
                include: { employee: true }
            });

            await tx.auditLog.create({
                data: {
                    userId: authUserId,
                    action: 'CREATE_GOAL',
                    resource: 'Performance',
                    details: `Assigned goal: "${title}" to employee ID: ${employeeId}`
                }
            });

            const notifications = [];

            if (targetEmployee.user) {
                notifications.push({
                    id: randomUUID(),
                    userId: targetEmployee.user.id,
                    message: `New Goal Assigned: ${title}`,
                    type: 'GOAL'
                });
            }

            if (targetEmployee.coordination) {
                const supervisors = await tx.user.findMany({
                    where: {
                        role: 'SUPERVISOR',
                        employee: { coordination: targetEmployee.coordination }
                    }
                });

                supervisors.forEach(sup => {
                    if (sup.id !== authUserId) {
                        notifications.push({
                            id: randomUUID(),
                            userId: sup.id,
                            message: `New Goal "${title}" assigned to ${targetEmployee.firstName} ${targetEmployee.lastName}`,
                            type: 'GOAL'
                        });
                    }
                });
            }

            if (notifications.length > 0) {
                await tx.notification.createMany({ data: notifications });

                try {
                    const io = socket.getIO();
                    notifications.forEach(n => {
                        io.to(`user_${n.userId}`).emit('new_notification', {
                            id: n.id,
                            message: n.message,
                            type: n.type,
                            time: new Date()
                        });
                    });
                } catch (socketError) {
                    console.error("Socket error during goal notification emit:", socketError);
                }
            }

            return goalObj;
        });

        res.status(201).json(goal);
    } catch (error) {
        res.status(500).json({ message: 'Error creating goal', error: error.message });
    }
};

const updateGoal = async (req, res) => {
    try {
        const { id } = req.params;
        const { role, id: userId } = req.user;
        const { title, description, deadline, status, progress, comment } = req.body;

        const existingGoal = await prisma.goal.findUnique({ where: { id } });
        if (!existingGoal) return res.status(404).json({ message: 'Goal not found' });

        // Regular employees can only update their own goals (progress)
        if (!MANAGER_ROLES.includes(role)) {
            const user = await prisma.user.findUnique({
                where: { id: userId },
                select: { employeeId: true }
            });
            if (!user || user.employeeId !== existingGoal.employeeId) {
                return res.status(403).json({ message: 'Unauthorized' });
            }
        }

        const updateData = { title, description, status, progress };
        if (deadline) updateData.deadline = new Date(deadline);
        if (comment !== undefined) updateData.comment = comment;

        const goal = await prisma.goal.update({
            where: { id },
            data: updateData
        });
        res.status(200).json(goal);
    } catch (error) {
        res.status(500).json({ message: 'Error updating goal', error: error.message });
    }
};

const deleteGoal = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.user;

        if (!MANAGER_ROLES.includes(role)) {
            return res.status(403).json({ message: 'Unauthorized: Only HR, Admin or Supervisor can delete goals' });
        }

        await prisma.goal.delete({ where: { id } });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting goal', error: error.message });
    }
};

module.exports = { createEvaluation, getEvaluations, createGoal, getGoals, updateGoal, deleteGoal };
