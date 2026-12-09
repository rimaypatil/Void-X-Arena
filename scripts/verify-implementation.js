const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const rootDir = path.resolve(__dirname, '..');

function run(cmd, desc, retries = 0) {
  console.log(`\n=============================================================`);
  console.log(`▶ STEP: ${desc}`);
  console.log(`  COMMAND: ${cmd}`);
  console.log(`=============================================================`);
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      execSync(cmd, { cwd: rootDir, encoding: 'utf8', stdio: 'inherit' });
      console.log(`✓ PASSED: ${desc}`);
      return true;
    } catch (error) {
      if (attempt <= retries) {
        console.warn(`⚠️ Attempt ${attempt} failed with ${error.message}. Retrying in 2 seconds...`);
        const pause = Date.now() + 2000;
        while (Date.now() < pause) {}
      } else {
        console.error(`❌ FAILED: ${desc}`);
        console.error(error.message);
        process.exit(1);
      }
    }
  }
}

console.log('Starting full verification of Prisma schema, build, and tournament creation...');

// 0. Ensure old server is stopped so query_engine-windows.dll.node is not locked
try {
  require('./clean-dev.js');
} catch (_) {}

// 1. Prisma Validate
run('npx prisma validate', 'Prisma Schema Validation');

// 2. Prisma Generate (regenerates official client, overwriting any manual edits)
run('npx prisma generate', 'Official Prisma Client Generation', 2);

// 3. Database schema synchronization
run('npx prisma db push --accept-data-loss --skip-generate', 'Prisma Database Schema Verification (Push)');

// 4. TypeScript Validation
run('npx tsc --noEmit', 'TypeScript Compilation Check');

// 5. Next.js Production Build
run('npm run build', 'Next.js Production Build');

// 6. Regression & API Execution Test
run('node test/tournament-category-creation.test.js', 'Tournament Creation & Category Verification Test');

console.log('\n=============================================================');
console.log('🎉 ALL VERIFICATION CHECKS AND TESTS PASSED SUCCESSFULLY!');
console.log('=============================================================\n');

