const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fixData() {
    try {
        const users = await prisma.user.findMany({
            include: { employee: true }
        });

        console.log('Starting data repair...');

        for (const user of users) {
            let updatedRole = user.role;

            // 1. Standardize Roles
            if (user.role === 'EMPLOYEE') updatedRole = 'STAFF';
            if (user.role === 'HR_OFFICER') updatedRole = 'HR';
            if (user.role === 'SUPERVISOR') updatedRole = 'MANAGER';

            if (updatedRole !== user.role) {
                await prisma.user.update({
                    where: { id: user.id },
                    data: { role: updatedRole }
                });
                console.log(`Updated role for ${user.email}: ${user.role} -> ${updatedRole}`);
            }

            // 2. Create missing Employee records
            if (!user.employee) {
                console.log(`Creating employee record for ${user.email}...`);

                const year = new Date().getFullYear();
                const random = Math.floor(1000 + Math.random() * 9000);
                const employeeNumber = `DGTCIP-${year}-${random}`;

                const nameParts = user.email.split('@')[0].split('.');
                const firstName = nameParts[0].charAt(0).toUpperCase() + nameParts[0].slice(1);
                const lastName = nameParts[1] ? nameParts[1].charAt(0).toUpperCase() + nameParts[1].slice(1) : 'Staff';

                const employee = await prisma.employee.create({
                    data: {
                        employeeNumber,
                        firstName,
                        lastName,
                        email: user.email,
                        department: 'Operations', // Default
                        position: 'Staff',
                        status: 'ACTIVE',
                        hireDate: new Date(),
                    }
                });

                await prisma.user.update({
                    where: { id: user.id },
                    data: { employeeId: employee.id }
                });

                console.log(`Linked ${user.email} to new Employee record: ${employeeNumber}`);
            }
        }

        console.log('Data repair complete.');

    } catch (error) {
        console.error('Repair failed:', error);
    } finally {
        await prisma.$disconnect();
    }
}

fixData();
