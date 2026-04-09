const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        await prisma.$executeRawUnsafe(`ALTER TABLE "Goal" ADD COLUMN "comment" TEXT;`);
        console.log("Successfully added comment column to Goal table.");
    } catch (error) {
        console.error("Error adding comment column:", error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
