const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        await prisma.$executeRawUnsafe(`ALTER TABLE "InstitutionalDocument" ALTER COLUMN "category" SET DATA TYPE text USING "category"::text`);
        await prisma.$executeRawUnsafe(`ALTER TABLE "InstitutionalDocument" ALTER COLUMN "category" SET DEFAULT 'OTHER'`);
        console.log('Fixed InstitutionalDocument category');
    } catch (e) {
        console.error(e);
    }
}
main().finally(() => prisma.$disconnect());
