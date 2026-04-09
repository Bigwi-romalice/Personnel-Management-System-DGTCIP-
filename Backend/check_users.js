const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const userCount = await prisma.user.count();
        console.log(`User count: ${userCount}`);
        if (userCount > 0) {
            const users = await prisma.user.findMany({
                take: 5,
                select: { email: true, role: true }
            });
            console.log('Sample users:', users);
        } else {
            console.log('No users found in the database.');
        }
    } catch (error) {
        console.error('Error checking users:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
