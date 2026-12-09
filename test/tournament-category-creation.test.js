/**
 * Regression Test: Verify Tournament Creation and 8-Category Architecture
 * Confirms that Match model and creation logic work without game/gameId relation.
 */

const path = require('path');
const jiti = require('jiti')(__filename, {
  alias: {
    '@': path.resolve(__dirname, '../src'),
  },
});

const { prisma } = jiti('../src/lib/db/prisma');
const { AdminMatchService } = jiti('../src/lib/tournament/adminMatchService');

async function runTest() {
  console.log('\n=============================================================');
  console.log('🧪 VERIFYING PRISMA TOURNAMENT CREATION WITHOUT GAME RELATION');
  console.log('=============================================================\n');

  const testContestId = `VXA-VERIFY-${Date.now()}`;
  let createdMatchId = null;

  try {
    // 1. Direct Prisma Match Create test without game / gameId
    console.log('[1/4] Testing direct prisma.match.create() without game/gameId...');
    const directMatch = await prisma.match.create({
      data: {
        contestId: testContestId,
        title: 'Prisma Direct Create Verification Match',
        category: 'BR_PER_KILL',
        bannerImage: '/assets/images/categories/br-per-kill.jpg',
        gameMode: 'BATTLE_ROYALE_SOLO',
        teamType: 'SOLO',
        map: 'Bermuda',
        matchDate: new Date(Date.now() + 86400000),
        matchTime: '08:00 PM IST',
        registrationStart: new Date(),
        registrationEnd: new Date(Date.now() + 86400000),
        entryFee: 30,
        prizeAmount: 1200,
        prizeDistribution: [{ rank: 1, prize: 1200 }],
        totalSlots: 48,
      },
    });

    createdMatchId = directMatch.id;
    console.log(`  ✅ prisma.match.create() SUCCEEDED! ID: ${directMatch.id}, Category: ${directMatch.category}`);

    // 2. Verify match retrieved from DB
    console.log('[2/4] Verifying created match in database...');
    const retrieved = await prisma.match.findUnique({
      where: { id: createdMatchId },
    });
    if (!retrieved || retrieved.category !== 'BR_PER_KILL') {
      throw new Error(`Retrieved match category mismatch: expected BR_PER_KILL, got ${retrieved?.category}`);
    }
    console.log('  ✅ Database record verified with category BR_PER_KILL and no game relation.');

    // 3. Test AdminMatchService.createMatch
    console.log('[3/4] Testing AdminMatchService.createMatch()...');
    const serviceContestId = `VXA-SVC-${Date.now()}`;
    const serviceMatch = await AdminMatchService.createMatch({
      contestId: serviceContestId,
      title: 'Service Create Verification Match',
      category: 'CS_4V4',
      bannerImage: '/assets/images/categories/cs-4v4.jpg',
      gameMode: 'CLASH_SQUAD',
      teamType: 'SQUAD',
      map: 'Bermuda',
      matchDate: new Date(Date.now() + 86400000).toISOString(),
      matchTime: '09:00 PM IST',
      registrationStart: new Date().toISOString(),
      registrationEnd: new Date(Date.now() + 86400000).toISOString(),
      entryFee: 50,
      prizeAmount: 2000,
      prizeDistribution: [{ rank: 1, prize: 2000 }],
      totalSlots: 8,
      rules: ['Default CS tournament rules'],
    });

    console.log(`  ✅ AdminMatchService.createMatch() SUCCEEDED! ID: ${serviceMatch.id}, Category: ${serviceMatch.category}`);

    // Clean up service match
    await prisma.slot.deleteMany({ where: { matchId: serviceMatch.id } });
    await prisma.matchRule.deleteMany({ where: { matchId: serviceMatch.id } });
    await prisma.match.delete({ where: { id: serviceMatch.id } });
    console.log('  ✅ Service match cleaned up.');

    // 4. Test Category Distribution & Listing
    console.log('[4/4] Testing AdminMatchService.listMatches() with category filter...');
    const matchesList = await AdminMatchService.listMatches({
      category: 'BR_PER_KILL',
      page: 1,
      limit: 10,
    });
    const found = matchesList.matches.some((m) => m.id === createdMatchId);
    if (!found) {
      throw new Error('Created match was not returned by listMatches with category BR_PER_KILL');
    }
    console.log('  ✅ AdminMatchService.listMatches() returned match under BR_PER_KILL filter.');

    console.log('\n🎉 ALL REGRESSION TESTS PASSED: "Argument game is missing" is completely resolved!\n');
  } finally {
    if (createdMatchId) {
      await prisma.slot.deleteMany({ where: { matchId: createdMatchId } });
      await prisma.matchRule.deleteMany({ where: { matchId: createdMatchId } });
      await prisma.match.delete({ where: { id: createdMatchId } }).catch(() => {});
    }
    await prisma.$disconnect();
  }
}

runTest().catch((err) => {
  console.error('\n❌ TEST FAILED:', err);
  process.exit(1);
});

