const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function seed() {
    console.log('--- Seeding Roles & Users ---');

    const hashedPassword = await bcrypt.hash('password123', 12);

    // 1. Create SUPERVISOR
    const supervisorEmail = 'supervisor@gmail.com';
    const existingSupervisor = await prisma.user.findUnique({ where: { email: supervisorEmail } });

    if (!existingSupervisor) {
        const emp = await prisma.employee.create({
            data: {
                employeeNumber: `DGTCIP-${new Date().getFullYear()}-SUP`,
                firstName: 'Jean',
                lastName: 'Supervisor',
                email: supervisorEmail,
                department: 'Operations',
                position: 'Department Manager',
                status: 'ACTIVE',
                hireDate: new Date(),
                coordination: 'Operational Coordination'
            }
        });

        await prisma.user.create({
            data: {
                email: supervisorEmail,
                password: hashedPassword,
                role: 'SUPERVISOR',
                employeeId: emp.id
            }
        });
        console.log('✓ Created SUPERVISOR user: supervisor@gmail.com');
    } else {
        console.log('! SUPERVISOR user already exists');
    }

    // 2. Create IT_ASSISTANCE
    const itEmail = 'it@gmail.com';
    const existingIT = await prisma.user.findUnique({ where: { email: itEmail } });

    if (!existingIT) {
        const empIT = await prisma.employee.create({
            data: {
                employeeNumber: `DGTCIP-${new Date().getFullYear()}-IT`,
                firstName: 'Mahamat',
                lastName: 'IT',
                email: itEmail,
                department: 'IT',
                position: 'Technical Support',
                status: 'ACTIVE',
                hireDate: new Date(),
                coordination: 'Digital Transformation'
            }
        });

        await prisma.user.create({
            data: {
                email: itEmail,
                password: hashedPassword,
                role: 'IT_ASSISTANCE',
                employeeId: empIT.id
            }
        });
        console.log('✓ Created IT_ASSISTANCE user: it@gmail.com');
    } else {
        console.log('! IT_ASSISTANCE user already exists');
    }

    console.log('--- Seeding Complete ---');
    await prisma.$disconnect();
}

seed().catch(err => {
    console.error(err);
    process.exit(1);
});
