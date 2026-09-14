const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const appApi = path.join(rootDir, 'src', 'app', 'api');
const appApiDisabled = path.join(rootDir, 'src', 'app', 'app_api_disabled');
const backupApi = path.join(rootDir, 'api_routes_backup');

console.log('=== VOID X ARENA MOBILE STATIC BUILD ===');

// Step 1: Backup API routes out of src/app
let sourceApi = null;
if (fs.existsSync(appApi)) {
  sourceApi = appApi;
} else if (fs.existsSync(appApiDisabled)) {
  sourceApi = appApiDisabled;
}

if (sourceApi) {
  console.log(`[1/4] Copying & removing ${path.basename(sourceApi)} -> api_routes_backup...`);
  if (fs.existsSync(backupApi)) {
    fs.rmSync(backupApi, { recursive: true, force: true });
  }
  fs.cpSync(sourceApi, backupApi, { recursive: true });
  fs.rmSync(sourceApi, { recursive: true, force: true });
} else {
  console.log('[1/4] API directory already backed up.');
}

// Step 2: Clean previous out directory
const outDir = path.join(rootDir, 'out');
if (fs.existsSync(outDir)) {
  console.log('[2/4] Cleaning previous out/ directory...');
  fs.rmSync(outDir, { recursive: true, force: true });
}

// Step 3: Run Next.js static export build
console.log('[3/4] Running npx next build...');
try {
  execSync('npx next build', { 
    cwd: rootDir, 
    stdio: 'inherit',
    env: { ...process.env, BUILD_MOBILE: 'true' }
  });
  console.log('✓ Next.js static build successful!');
} catch (err) {
  console.error('✗ Next.js build failed:', err.message);
} finally {
  // Step 4: Restore API routes
  if (fs.existsSync(backupApi)) {
    console.log('[4/4] Restoring API routes back to src/app/api...');
    const restoreTarget = path.join(rootDir, 'src', 'app', 'api');
    if (fs.existsSync(restoreTarget)) {
      fs.rmSync(restoreTarget, { recursive: true, force: true });
    }
    fs.cpSync(backupApi, restoreTarget, { recursive: true });
    fs.rmSync(backupApi, { recursive: true, force: true });
    console.log('✓ API routes restored.');
  }
}
