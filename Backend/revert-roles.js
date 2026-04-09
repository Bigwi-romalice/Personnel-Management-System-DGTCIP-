const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function revert() {
    try {
        const result = await prisma.user.updateMany({
            where: { role: 'MANAGER' },
            data: { role: 'SUPERVISOR' }
        });
        console.log(`Reverted ${result.count} users from MANAGER to SUPERVISOR`);
    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}
revert();
