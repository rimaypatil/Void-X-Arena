const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Testing Prisma database connection...');
  try {
    const matchCount = await prisma.match.count();
    console.log(`Successfully connected! Found ${matchCount} matches in DB.`);
    const matches = await prisma.match.findMany({ take: 2 });
    console.log('Sample match titles:', matches.map(m => m.title));
  } catch (err) {
    console.error('DB Connection error:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
