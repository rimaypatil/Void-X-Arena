const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function backfill() {
  console.log('--- Ensuring category schema in database ---');
  try {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Match" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'ALL_ARENAS';`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "Match_category_status_idx" ON "Match"("category", "status");`
    );
    console.log('✓ Column "category" and index verified in "Match" table.');
  } catch (err) {
    console.warn('! Schema notice:', err.message);
  }

  console.log('--- Backfilling categories for existing matches ---');
  const matches = await prisma.match.findMany({
    select: { id: true, contestId: true, title: true, gameMode: true, teamType: true, category: true },
  });

  console.log(`Found ${matches.length} matches in database.`);

  for (const m of matches) {
    let assignedCategory = m.category || 'ALL_ARENAS';

    // If currently default, infer from existing gameMode or title
    if (!m.category || m.category === 'ALL_ARENAS') {
      const titleLower = (m.title || '').toLowerCase();
      const mode = (m.gameMode || '').toUpperCase();

      if (titleLower.includes('no auto aim') || mode.includes('NO_AUTO_AIM')) {
        assignedCategory = 'NO_AUTO_AIM';
      } else if (titleLower.includes('per kill') || titleLower.includes('bounty') || mode.includes('PER_KILL')) {
        assignedCategory = 'BR_PER_KILL';
      } else if (mode.includes('BATTLE_ROYALE') || m.teamType === 'SOLO' || titleLower.includes('solo')) {
        assignedCategory = 'BR_SOLO';
      } else if (mode.includes('CLASH_SQUAD') || mode.includes('CS')) {
        if (m.teamType === 'SOLO' || mode.includes('1V1')) assignedCategory = 'CS_1V1';
        else if (m.teamType === 'DUO' || mode.includes('2V2')) assignedCategory = 'CS_2V2';
        else assignedCategory = 'CS_4V4';
      } else if (mode.includes('LONE') || mode.includes('DUEL')) {
        assignedCategory = 'LONE_WOLF_2V2';
      }
    }

    if (assignedCategory !== m.category) {
      await prisma.match.update({
        where: { id: m.id },
        data: { category: assignedCategory },
      });
      console.log(`Updated [${m.contestId}] "${m.title}" -> ${assignedCategory}`);
    } else {
      console.log(`Retained [${m.contestId}] "${m.title}" -> ${assignedCategory}`);
    }
  }

  console.log('✓ Category backfill complete.');
  await prisma.$disconnect();
}

backfill().catch((err) => {
  console.error('Backfill error:', err);
  process.exit(1);
});

