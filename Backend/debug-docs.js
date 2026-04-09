const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDocs() {
    try {
        const docCount = await prisma.document.count();
        const instDocCount = await prisma.institutionalDocument.count();
        console.log(`Document count: ${docCount}`);
        console.log(`Institutional Document count: ${instDocCount}`);

        if (docCount > 0) {
            const lastDoc = await prisma.document.findFirst({ orderBy: { createdAt: 'desc' } });
            console.log('Last Document:', JSON.stringify(lastDoc, null, 2));
        }
    } catch (error) {
        console.error('Error checking database:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkDocs();
