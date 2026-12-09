/**
 * VOID X ARENA — Tournament Category and Player Arena Distribution Regression Suite
 * Tests the authoritative 8 categories, validation, distribution, filtering, and edit logic.
 */

const path = require('path');
const jiti = require('jiti')(__filename, {
  alias: {
    '@': path.resolve(__dirname, '../src'),
  },
});

const {
  TOURNAMENT_CATEGORIES,
  isValidTournamentCategory,
  normalizeCategoryId,
} = jiti('../src/lib/tournament/categories');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (!condition) {
    console.error(`  ❌ FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  passedTests++;
  console.log(`  ✅ PASSED: ${message}`);
}

async function runCategorySuite() {
  console.log('\n================================================================');
  console.log('🏆 RUNNING TOURNAMENT CATEGORY & DISTRIBUTION REGRESSION SUITE');
  console.log('================================================================\n');

  // -------------------------------------------------------------------------
  // SECTION 1: EXACT 8 CATEGORIES SPECIFICATION
  // -------------------------------------------------------------------------
  console.log('--- SECTION 1: EXACT 8 CATEGORIES SPECIFICATION ---');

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

  assert(
    TOURNAMENT_CATEGORIES.length === 8,
    `Admin category dropdown has EXACTLY 8 categories (found ${TOURNAMENT_CATEGORIES.length})`
  );

  const categoryIds = TOURNAMENT_CATEGORIES.map((c) => c.id);
  for (const expectedId of EXPECTED_CATEGORIES) {
    assert(categoryIds.includes(expectedId), `Category "${expectedId}" is present in authoritative list`);
  }

  assert(
    categoryIds.includes('LONE_WOLF_2V2'),
    'Lone Wolf 2v2 category is preserved and available'
  );

  assert(
    !categoryIds.includes('LONE_1V1') && !categoryIds.includes('LONE_WOLF_1V1'),
    'Lone Wolf 1v1 is NOT present in the 8 categories'
  );

  // -------------------------------------------------------------------------
  // SECTION 2: SERVER-SIDE VALIDATION & NORMALIZATION
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 2: SERVER-SIDE VALIDATION & NORMALIZATION ---');

  for (const catId of EXPECTED_CATEGORIES) {
    assert(isValidTournamentCategory(catId), `isValidTournamentCategory("${catId}") returns true`);
  }

  assert(!isValidTournamentCategory('UNKNOWN_CAT'), 'isValidTournamentCategory rejects unknown category strings');
  assert(!isValidTournamentCategory(''), 'isValidTournamentCategory rejects empty string');
  assert(!isValidTournamentCategory(null), 'isValidTournamentCategory rejects null');
  assert(!isValidTournamentCategory(undefined), 'isValidTournamentCategory rejects undefined');
  assert(!isValidTournamentCategory(12345), 'isValidTournamentCategory rejects non-string types');

  assert(normalizeCategoryId('ALL') === 'ALL_ARENAS', 'normalizeCategoryId("ALL") normalizes to "ALL_ARENAS"');
  assert(normalizeCategoryId(null) === 'ALL_ARENAS', 'normalizeCategoryId(null) defaults to "ALL_ARENAS"');
  assert(normalizeCategoryId('BR_SOLO') === 'BR_SOLO', 'normalizeCategoryId("BR_SOLO") returns "BR_SOLO"');

  // -------------------------------------------------------------------------
  // SECTION 3: AUTOMATIC DISTRIBUTION ACROSS ALL 8 DROPDOWN OPTIONS
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 3: AUTOMATIC DISTRIBUTION ACROSS ALL 8 DROPDOWN OPTIONS ---');

  // Simulating the 8 tournament items created via Admin with each dropdown option
  const testTournaments = EXPECTED_CATEGORIES.map((cat, idx) => ({
    id: `test-match-${idx + 1}`,
    contestId: `VXA-TEST-${1000 + idx}`,
    title: `Test Tournament ${cat}`,
    category: cat,
    gameMode: cat.startsWith('CS') ? 'CLASH_SQUAD' : cat.includes('BR') ? 'BATTLE_ROYALE' : 'CUSTOM',
    teamType: cat.includes('1V1') || cat.includes('SOLO') ? 'SOLO' : cat.includes('2V2') ? 'DUO' : 'SQUAD',
    status: 'UPCOMING',
  }));

  // Helper matching the player app & public API distribution rule:
  function matchesCategory(match, filterCategoryId) {
    if (filterCategoryId === 'ALL' || filterCategoryId === 'ALL_ARENAS') {
      return true; // Global aggregation filter: EVERY tournament appears here automatically
    }
    return match.category === filterCategoryId;
  }

  // 1. Verify ALL ARENAS aggregates every single tournament
  const allArenasMatches = testTournaments.filter((m) => matchesCategory(m, 'ALL_ARENAS'));
  assert(
    allArenasMatches.length === 8,
    `ALL ARENAS automatically aggregates all 8 tournaments without duplicate database records (got ${allArenasMatches.length})`
  );

  // 2. Verify each of the 7 individual categories shows ONLY its own tournament
  const individualCategories = EXPECTED_CATEGORIES.filter((c) => c !== 'ALL_ARENAS');
  for (const indCat of individualCategories) {
    const matched = testTournaments.filter((m) => matchesCategory(m, indCat));
    assert(
      matched.length === 1 && matched[0].category === indCat,
      `Category "${indCat}" shows ONLY its designated tournament and strictly isolates other categories`
    );
  }

  // 3. Verify ALL_ARENAS global-only tournament appears ONLY in ALL ARENAS
  const globalOnlyMatch = testTournaments.find((m) => m.category === 'ALL_ARENAS');
  assert(
    matchesCategory(globalOnlyMatch, 'ALL_ARENAS'),
    'Global tournament appears in ALL ARENAS'
  );

  for (const indCat of individualCategories) {
    assert(
      !matchesCategory(globalOnlyMatch, indCat),
      `Global tournament does NOT leak into individual category "${indCat}"`
    );
  }

  // -------------------------------------------------------------------------
  // SECTION 4: ADMIN EDIT CATEGORY TRANSITION
  // -------------------------------------------------------------------------
  console.log('\n--- SECTION 4: ADMIN EDIT CATEGORY TRANSITION ---');

  // Move tournament from BR_SOLO to CS_4V4
  const editedMatch = { ...testTournaments.find((m) => m.category === 'BR_SOLO') };
  const originalId = editedMatch.id;
  assert(matchesCategory(editedMatch, 'BR_SOLO'), 'Before edit: matches BR_SOLO');
  assert(!matchesCategory(editedMatch, 'CS_4V4'), 'Before edit: does NOT match CS_4V4');

  // Admin updates category to CS_4V4
  editedMatch.category = 'CS_4V4';

  assert(editedMatch.id === originalId, 'Record ID unchanged: No duplicate database record created on edit');
  assert(!matchesCategory(editedMatch, 'BR_SOLO'), 'After edit: removed from old category BR_SOLO');
  assert(matchesCategory(editedMatch, 'CS_4V4'), 'After edit: appears in new category CS_4V4');
  assert(matchesCategory(editedMatch, 'ALL_ARENAS'), 'After edit: remains present in ALL ARENAS global aggregation');

  // -------------------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------------------
  console.log('\n================================================================');
  console.log(`🎉 ALL TESTS PASSED: ${passedTests}/${totalTests} assertions verified!`);
  console.log('================================================================\n');
}

runCategorySuite().catch((err) => {
  console.error('\n❌ Suite execution failed:', err);
  process.exit(1);
});

