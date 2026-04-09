const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
    try {
        const users = await prisma.user.findMany({
            where: { role: 'SUPERVISOR' },
            include: { employee: true }
        });
        console.log('Supervisors Found:', users.length);
        users.forEach(u => {
            console.log(`User: ${u.email}, Role: ${u.role}, EmpId: ${u.employeeId}, Coordination: ${u.employee?.coordination}, Dept: ${u.employee?.department}`);
        });

        const allEmps = await prisma.employee.findMany({ select: { id: true, firstName: true, coordination: true, department: true } });
        console.log('\nAll Employees:');
        allEmps.forEach(e => {
            console.log(`Emp: ${e.firstName}, Dept: ${e.department}, Coordination: ${e.coordination}`);
        });

    } catch (e) {
        console.error(e);
    } finally {
        await prisma.$disconnect();
    }
}
check();
