const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkHealth() {
    console.log('--- DGTCIP SYSTEM DIAGNOSTICS ---');
    console.log('Testing database connection...');

    try {
        // Test connection
        await prisma.$connect();
        console.log('✅ DATABASE CONNECTION: SUCCESS');

        // Check tables
        const userCount = await prisma.user.count();
        console.log(`✅ DATABASE TABLES: FOUND`);
        console.log(`✅ TOTAL REGISTERED USERS: ${userCount}`);

        if (userCount === 0) {
            console.log('⚠️  WARNING: No users are registered yet. Please click "Register" on the website first.');
        } else {
            console.log('\nLast 3 Registered Users:');
            const users = await prisma.user.findMany({
                take: 3,
                orderBy: { createdAt: 'desc' },
                select: { email: true, role: true }
            });
            users.forEach(u => console.log(` - ${u.email} (Role: ${u.role})`));
            console.log('\n💡 HINT: To login, you MUST select the exact same Role you used when registering.');
        }

    } catch (error) {
        console.log('❌ DATABASE CONNECTION: FAILED');
        console.log('Error detail:', error.message);
        console.log('\nHOW TO FIX:');
        console.log('1. Ensure PostgreSQL service is running.');
        console.log('2. Ensure database "dgtcip_db" exists.');
        console.log('3. Check DATABASE_URL in Backend/.env file.');
    } finally {
        await prisma.$disconnect();
    }
}

checkHealth();
