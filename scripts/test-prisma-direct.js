const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: "postgresql://postgres.zhnbautpbxawlbctqhwy:RIMAY13579246801@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres"
    }
  }
});

async function main() {
  try {
    console.log('Querying Supabase PostgreSQL match data...');
    const matches = await prisma.match.findMany({
      include: { game: true }
    });
    console.log(`Found ${matches.length} matches in Supabase DB.`);
    matches.forEach((m, idx) => {
      console.log(`[${idx + 1}] ID: ${m.id} | Title: ${m.title} | Status: ${m.status} | Mode: ${m.gameMode} | Entry: ₹${m.entryFee} | Prize: ₹${m.prizeAmount}`);
    });
  } catch (err) {
    console.error('Prisma Direct Query Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
