const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Altering enum columns to TEXT...');
    const queries = [
        `ALTER TABLE "User" ALTER COLUMN "role" SET DATA TYPE text USING "role"::text`,
        `ALTER TABLE "Employee" ALTER COLUMN "gender" SET DATA TYPE text USING "gender"::text`,
        `ALTER TABLE "Employee" ALTER COLUMN "status" SET DATA TYPE text USING "status"::text`,
        `ALTER TABLE "Attendance" ALTER COLUMN "status" SET DATA TYPE text USING "status"::text`,
        `ALTER TABLE "LeaveRequest" ALTER COLUMN "type" SET DATA TYPE text USING "type"::text`,
        `ALTER TABLE "LeaveRequest" ALTER COLUMN "status" SET DATA TYPE text USING "status"::text`,
        `ALTER TABLE "PerformanceEvaluation" ALTER COLUMN "status" SET DATA TYPE text USING "status"::text`,
        `ALTER TABLE "Goal" ALTER COLUMN "status" SET DATA TYPE text USING "status"::text`,
        `ALTER TABLE "Document" ALTER COLUMN "type" SET DATA TYPE text USING "type"::text`,
        `ALTER TABLE "CoordinationTask" ALTER COLUMN "status" SET DATA TYPE text USING "status"::text`,
        `ALTER TABLE "CoordinationTask" ALTER COLUMN "priority" SET DATA TYPE text USING "priority"::text`,

        // Let's also set default values as text.
        `ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'STAFF'`,
        `ALTER TABLE "Employee" ALTER COLUMN "status" SET DEFAULT 'ACTIVE'`,
        `ALTER TABLE "Attendance" ALTER COLUMN "status" SET DEFAULT 'PRESENT'`,
        `ALTER TABLE "LeaveRequest" ALTER COLUMN "status" SET DEFAULT 'PENDING'`,
        `ALTER TABLE "PerformanceEvaluation" ALTER COLUMN "status" SET DEFAULT 'DRAFT'`,
        `ALTER TABLE "Goal" ALTER COLUMN "status" SET DEFAULT 'NOT_STARTED'`,
        `ALTER TABLE "CoordinationTask" ALTER COLUMN "status" SET DEFAULT 'PENDING'`,
        `ALTER TABLE "CoordinationTask" ALTER COLUMN "priority" SET DEFAULT 'MEDIUM'`
    ];

    for (const q of queries) {
        try {
            await prisma.$executeRawUnsafe(q);
            console.log(`Successfully executed: ${q}`);
        } catch (e) {
            console.error(`Error on query: ${q}`);
            console.error(e.message);
        }
    }
    console.log('Done.');
}
main().finally(() => prisma.$disconnect());
