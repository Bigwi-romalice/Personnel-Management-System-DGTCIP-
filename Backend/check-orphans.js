const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkOrphans() {
    try {
        const users = await prisma.user.findMany({
            include: { employee: true }
        });

        const orphans = users.filter(u => !u.employee);
        console.log(`Found ${orphans.length} users without employee records:`);

        for (const user of orphans) {
            console.log(` - ${user.email} (Role: ${user.role})`);
        }

        // Check if there are employees without users
        const employees = await prisma.employee.findMany({
            include: { user: true }
        });
        const unmatchedEmployees = employees.filter(e => !e.user);
        console.log(`\nFound ${unmatchedEmployees.length} employees without user accounts:`);
        for (const emp of unmatchedEmployees) {
            console.log(` - ${emp.email} (Name: ${emp.firstName} ${emp.lastName})`);
        }

    } catch (error) {
        console.error(error);
    } finally {
        await prisma.$disconnect();
    }
}

checkOrphans();
