const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seed() {
    const employee = await prisma.employee.create({
        data: {
            employeeNumber: 'DGTCIP-2026-1001',
            firstName: 'Moussa',
            lastName: 'Ibrahim',
            email: 'moussa.ib@dgtcip.gov.td',
            phone: '+235 66 12 34 56',
            department: 'Finance',
            position: 'Senior Accountant',
            hireDate: new Date('2024-01-15'),
        }
    });
    console.log('Test employee created:', employee.id);

    const user = await prisma.user.create({
        data: {
            email: 'moussa.ib@dgtcip.gov.td',
            password: 'password123', // In a real app this should be hashed
            role: 'STAFF',
            employeeId: employee.id
        }
    });
    console.log('Test user created:', user.id);
}

seed().catch(e => {
    console.error(e);
    process.exit(1);
}).finally(async () => {
    await prisma.$disconnect();
});
