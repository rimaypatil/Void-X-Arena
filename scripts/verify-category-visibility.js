const { PrismaClient } = require('@prisma/client');
const path = require('path');
const fs = require('fs');

// Load .env
const envFile = fs.readFileSync(path.resolve(__dirname, '..', '.env'), 'utf8');
for (const line of envFile.split('\n')) {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    const key = match[1];
    let val = match[2] || '';
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    if (val.startsWith("'") && val.endsWith("'")) val = val.slice(1, -1);
    process.env[key] = val.trim();
  }
}

const prisma = new PrismaClient({
  datasources: {
    db: { url: process.env.DATABASE_URL },
  },
});

const EXPECTED_CATEGORIES = [
  'ALL_ARENAS',
  'BR_SOLO',
  'BR_PER_KILL',
  'NO_AUTO_AIM',
  'CS_1V1',
  'CS_2V2',
  'CS_4V4',
  'LONE_WOLF_2V2',
];

// Frontend filter functions as implemented in src/app/arena/page.tsx
const FRONTEND_FILTERS = {
  ALL_ARENAS: () => true,
  BR_SOLO: (m) => m.category === 'BR_SOLO',
  BR_PER_KILL: (m) => m.category === 'BR_PER_KILL',
  NO_AUTO_AIM: (m) => m.category === 'NO_AUTO_AIM',
  CS_1V1: (m) => m.category === 'CS_1V1',
  CS_2V2: (m) => m.category === 'CS_2V2',
  CS_4V4: (m) => m.category === 'CS_4V4',
  LONE_WOLF_2V2: (m) => m.category === 'LONE_WOLF_2V2' || m.category === 'LONE_2V2',
};

// Backend category query builder as implemented in src/app/api/v1/matches/route.ts
function buildBackendWhereClause(categoryQuery) {
  const where = {};
  if (categoryQuery) {
    const normalized = categoryQuery.trim().toUpperCase();
    if (normalized !== 'ALL' && normalized !== 'ALL_ARENAS') {
      where.category = normalized === 'LONE_2V2' ? 'LONE_WOLF_2V2' : normalized;
    }
  }
  return where;
}

async function runTests() {
  console.log('=== VOID X ARENA: CATEGORY VISIBILITY VERIFICATION ===\n');
  let failures = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  [PASS] ${testName}`);
    } else {
      console.error(`  [FAIL] ${testName}`);
      failures++;
    }
  }

  // 1. Verify Expected Categories
  console.log('1. Checking Expected 8 Categories:');
  assert(EXPECTED_CATEGORIES.length === 8, 'Exactly 8 categories defined');

  // 2. Test Strict Frontend Visibility Matrix (Isolation Test)
  console.log('\n2. Testing Frontend Category Isolation (No cross-category leak with misleading titles/rules):');
  
  // Tricky match: Has keywords from MULTIPLE categories in title, rules, gameMode, and perKillPrize
  const trickyMatches = [
    {
      id: 'mock-1',
      title: 'SOLO BOUNTY NO AUTO AIM CLASH SQUAD',
      category: 'CS_4V4',
      gameMode: 'BATTLE_ROYALE_SOLO',
      perKillPrize: 50,
      rules: [{ ruleText: 'No auto aim allowed' }],
    },
    {
      id: 'mock-2',
      title: 'CS 1V1 DUEL LONE WOLF',
      category: 'BR_SOLO',
      gameMode: 'CLASH_SQUAD_1V1',
      perKillPrize: 0,
    },
    {
      id: 'mock-3',
      title: 'LONE WOLF 2V2 PER KILL',
      category: 'NO_AUTO_AIM',
      gameMode: 'LONE_WOLF_2V2',
      perKillPrize: 100,
    },
  ];

  for (const m of trickyMatches) {
    console.log(`\n  Testing match "${m.title}" assigned to category "${m.category}":`);
    
    // Must be visible in ALL_ARENAS
    assert(FRONTEND_FILTERS.ALL_ARENAS(m) === true, `Visible in ALL_ARENAS`);

    // Must be visible in its OWN category
    assert(FRONTEND_FILTERS[m.category](m) === true, `Visible in its assigned category: ${m.category}`);

    // Must NOT be visible in ANY other individual category
    for (const otherCat of EXPECTED_CATEGORIES) {
      if (otherCat === 'ALL_ARENAS' || otherCat === m.category) continue;
      const isVisible = FRONTEND_FILTERS[otherCat](m);
      assert(isVisible === false, `NOT visible in other category ${otherCat} (leak prevented)`);
    }
  }

  // 3. Test Backend Query Where Clause Logic
  console.log('\n3. Testing Backend Query Where Clause Logic:');
  
  const allArenasWhere = buildBackendWhereClause('ALL_ARENAS');
  assert(allArenasWhere.category === undefined, 'ALL_ARENAS query leaves where.category undefined (returns all)');

  const allWhere = buildBackendWhereClause('ALL');
  assert(allWhere.category === undefined, 'ALL alias leaves where.category undefined (returns all)');

  const nullWhere = buildBackendWhereClause(null);
  assert(nullWhere.category === undefined, 'Null category leaves where.category undefined (returns all)');

  for (const cat of EXPECTED_CATEGORIES) {
    if (cat === 'ALL_ARENAS') continue;
    const where = buildBackendWhereClause(cat);
    assert(where.category === cat, `Query for "${cat}" sets where.category = "${cat}"`);
  }

  // 4. Test Remote Database Match Counts and Category Distribution
  console.log('\n4. Verifying Remote Database State via Prisma:');
  try {
    const totalMatches = await prisma.match.count();
    assert(totalMatches > 0, `Database contains ${totalMatches} tournaments (no data wiped)`);

    const categoryDistribution = await prisma.match.groupBy({
      by: ['category'],
      _count: { id: true },
    });

    console.log('\n  Current Tournament Distribution by Category:');
    for (const group of categoryDistribution) {
      console.log(`    - ${group.category}: ${group._count.id} matches`);
    }

    // Verify querying by specific category returns only that category
    const brSoloMatches = await prisma.match.findMany({
      where: { category: 'BR_SOLO' },
      select: { id: true, title: true, category: true },
      take: 5,
    });
    const allAreBrSolo = brSoloMatches.every((m) => m.category === 'BR_SOLO');
    assert(allAreBrSolo, `Prisma query where.category = 'BR_SOLO' returns only BR_SOLO matches`);

    const allMatches = await prisma.match.findMany({
      select: { id: true, category: true },
    });
    const invalidCategories = allMatches.filter((m) => !EXPECTED_CATEGORIES.includes(m.category));
    assert(invalidCategories.length === 0, `All matches in DB have a valid category (invalid: ${invalidCategories.length})`);

  } catch (err) {
    console.error('  Database connection error:', err.message);
    failures++;
  } finally {
    await prisma.$disconnect();
  }

  console.log(`\n=== RESULT: ${failures === 0 ? 'ALL TESTS PASSED' : `${failures} TEST(S) FAILED`} ===`);
  if (failures > 0) process.exit(1);
}

runTests();

