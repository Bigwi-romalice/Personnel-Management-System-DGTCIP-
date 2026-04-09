const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getTasks = async (req, res) => {
    try {
        const tasks = await prisma.coordinationTask.findMany({
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json(tasks);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching tasks', error: error.message });
    }
};

const createTask = async (req, res) => {
    try {
        const { title, department, priority } = req.body;
        const task = await prisma.coordinationTask.create({
            data: { title, department, priority }
        });
        res.status(201).json(task);
    } catch (error) {
        res.status(500).json({ message: 'Error creating task', error: error.message });
    }
};

const getMessages = async (req, res) => {
    try {
        const messages = await prisma.communicationMessage.findMany({
            include: { user: { include: { employee: true } } },
            orderBy: { createdAt: 'asc' }
        });
        res.status(200).json(messages);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching messages', error: error.message });
    }
};

const sendMessage = async (req, res) => {
    try {
        const { userId, content } = req.body;

        if (!userId || !content) {
            return res.status(400).json({ message: 'User ID and content are required' });
        }

        const userExists = await prisma.user.findUnique({ where: { id: userId } });
        if (!userExists) {
            return res.status(404).json({ message: 'User account not found' });
        }

        // Use a transaction to ensure both message and audit log are created
        const result = await prisma.$transaction(async (tx) => {
            const message = await tx.communicationMessage.create({
                data: { userId, content },
                include: { user: { include: { employee: true } } }
            });

            await tx.auditLog.create({
                data: {
                    userId,
                    action: 'SEND_MESSAGE',
                    resource: 'Coordination',
                    details: `Sent message: "${content.substring(0, 50)}..."`
                }
            });

            const otherUsers = await tx.user.findMany({
                where: { id: { not: userId } },
                select: { id: true }
            });

            if (otherUsers.length > 0) {
                const notificationsData = otherUsers.map(u => ({
                    userId: u.id,
                    message: `New message: "${content.length > 30 ? content.substring(0, 30) + '...' : content}"`,
                    type: 'MESSAGE'
                }));

                await tx.notification.createMany({
                    data: notificationsData
                });
            }

            return message;
        });

        res.status(201).json(result);
    } catch (error) {
        console.error("Coordination Send Error:", error);
        res.status(500).json({ message: 'Error sending message', error: error.message });
    }
};

module.exports = { getTasks, createTask, getMessages, sendMessage };
