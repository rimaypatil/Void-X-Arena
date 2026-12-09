const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const appApi = path.join(rootDir, 'src', 'app', 'api');
const appApiDisabled = path.join(rootDir, 'src', 'app', 'app_api_disabled');
const backupApi = path.join(rootDir, 'api_routes_backup');
const middlewareFile = path.join(rootDir, 'src', 'middleware.ts');
const backupMiddleware = path.join(rootDir, 'middleware_backup.ts');
const wellKnownDir = path.join(rootDir, 'src', 'app', '.well-known');
const backupWellKnown = path.join(rootDir, 'well_known_backup');

console.log('=== VOID X ARENA MOBILE STATIC BUILD ===');

function restoreIsolatedFiles() {
  if (fs.existsSync(backupApi)) {
    console.log('[RECOVERY] Restoring API routes back to src/app/api...');
    const restoreTarget = path.join(rootDir, 'src', 'app', 'api');
    if (fs.existsSync(restoreTarget)) {
      fs.rmSync(restoreTarget, { recursive: true, force: true });
    }
    fs.cpSync(backupApi, restoreTarget, { recursive: true });
    fs.rmSync(backupApi, { recursive: true, force: true });
    console.log('✓ API routes restored successfully.');
  }

  if (fs.existsSync(backupMiddleware)) {
    console.log('[RECOVERY] Restoring src/middleware.ts...');
    fs.cpSync(backupMiddleware, middlewareFile);
    fs.rmSync(backupMiddleware, { force: true });
    console.log('✓ src/middleware.ts restored successfully.');
  }

  if (fs.existsSync(backupWellKnown)) {
    console.log('[RECOVERY] Restoring src/app/.well-known...');
    if (fs.existsSync(wellKnownDir)) {
      fs.rmSync(wellKnownDir, { recursive: true, force: true });
    }
    fs.cpSync(backupWellKnown, wellKnownDir, { recursive: true });
    fs.rmSync(backupWellKnown, { recursive: true, force: true });
    console.log('✓ src/app/.well-known restored successfully.');
  }
}

process.on('SIGINT', () => {
  restoreIsolatedFiles();
  process.exit(1);
});
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION]', err);
  restoreIsolatedFiles();
  process.exit(1);
});

// Step 1: Backup API routes and middleware out of src/ for static export
let sourceApi = null;
if (fs.existsSync(appApi)) {
  sourceApi = appApi;
} else if (fs.existsSync(appApiDisabled)) {
  sourceApi = appApiDisabled;
}

if (sourceApi) {
  console.log(`[1/4] Copying & isolating ${path.basename(sourceApi)} -> api_routes_backup...`);
  if (fs.existsSync(backupApi)) {
    fs.rmSync(backupApi, { recursive: true, force: true });
  }
  fs.cpSync(sourceApi, backupApi, { recursive: true });
  fs.rmSync(sourceApi, { recursive: true, force: true });
} else {
  console.log('[1/4] API directory already isolated.');
}

if (fs.existsSync(middlewareFile)) {
  console.log('      Isolating src/middleware.ts -> middleware_backup.ts...');
  if (fs.existsSync(backupMiddleware)) {
    fs.rmSync(backupMiddleware, { force: true });
  }
  fs.cpSync(middlewareFile, backupMiddleware);
  fs.rmSync(middlewareFile, { force: true });
}

if (fs.existsSync(wellKnownDir)) {
  console.log('      Isolating src/app/.well-known -> well_known_backup...');
  if (fs.existsSync(backupWellKnown)) {
    fs.rmSync(backupWellKnown, { recursive: true, force: true });
  }
  fs.cpSync(wellKnownDir, backupWellKnown, { recursive: true });
  fs.rmSync(wellKnownDir, { recursive: true, force: true });
}

// Step 2: Clean previous out and .next-mobile directories (NEVER delete .next which belongs to dev server)
const outDir = path.join(rootDir, 'out');
if (fs.existsSync(outDir)) {
  console.log('[2/4] Cleaning previous out/ directory...');
  fs.rmSync(outDir, { recursive: true, force: true });
}
const mobileNextDir = path.join(rootDir, '.next-mobile');
if (fs.existsSync(mobileNextDir)) {
  console.log('      Cleaning previous .next-mobile/ directory...');
  fs.rmSync(mobileNextDir, { recursive: true, force: true });
}

// Step 3: Run Next.js static export build
// Load optional .env.mobile overrides
const mobileEnvOverrides = {};
const mobileEnvPath = path.join(rootDir, '.env.mobile');
if (fs.existsSync(mobileEnvPath)) {
  const lines = fs.readFileSync(mobileEnvPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match && !line.trim().startsWith('#')) {
      let val = (match[2] || '').trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      mobileEnvOverrides[match[1]] = val;
    }
  }
}

const hasAdbFlag = process.argv.includes('--adb');
const useAdbDebug = hasAdbFlag || process.env.BUILD_MOBILE_ADB === 'true' || mobileEnvOverrides.BUILD_MOBILE_ADB === 'true';

const explicitMobileApi = process.env.MOBILE_API_URL || mobileEnvOverrides.MOBILE_API_URL || '';
const explicitProdApi =
  process.env.PROD_API_URL ||
  mobileEnvOverrides.PROD_API_URL ||
  mobileEnvOverrides.NEXT_PUBLIC_API_URL ||
  mobileEnvOverrides.NEXT_PUBLIC_SITE_URL ||
  '';

let resolvedMode = 'PRODUCTION_FALLBACK';
let rawResolvedApi = 'https://voidxarena.gg';

// Strict priority order:
// 1. MOBILE_API_URL (process.env or .env.mobile)
// 2. BUILD_MOBILE_ADB === 'true' -> http://127.0.0.1:8000
// 3. PROD_API_URL (process.env or .env.mobile)
// 4. Fallback -> https://voidxarena.gg
if (explicitMobileApi) {
  resolvedMode = 'MOBILE_API_OVERRIDE';
  rawResolvedApi = explicitMobileApi;
} else if (useAdbDebug) {
  resolvedMode = 'ADB_REVERSE_DEBUG';
  rawResolvedApi = process.env.ADB_API_URL || 'http://127.0.0.1:8085';
} else if (explicitProdApi) {
  resolvedMode = 'PROD_API_URL';
  rawResolvedApi = explicitProdApi;
}

const targetBaseUrl = rawResolvedApi.trim().replace(/\/+$/, '').replace(/\/api\/v1$/, '');
const isAdbTarget =
  useAdbDebug && (targetBaseUrl.includes('127.0.0.1') || targetBaseUrl.includes('localhost'));

const buildEnv = {
  ...process.env,
  ...mobileEnvOverrides,
  BUILD_MOBILE: 'true',
  NEXT_PUBLIC_USE_ADB_REVERSE: isAdbTarget ? 'true' : 'false',
  NEXT_PUBLIC_SITE_URL: targetBaseUrl,
  NEXT_PUBLIC_API_URL: `${targetBaseUrl}/api/v1`,
  NEXT_PUBLIC_MOBILE_API_URL: targetBaseUrl,
};

console.log(
  `[3/4] Running next build (BUILD_MOBILE=true, mode=${resolvedMode}, api=${targetBaseUrl})...`
);
if (resolvedMode === 'PRODUCTION_FALLBACK') {
  console.warn(
    '====================================================================\n' +
      '[WARNING] No MOBILE_API_URL, BUILD_MOBILE_ADB=true, or PROD_API_URL\n' +
      '          was specified. Falling back to https://voidxarena.gg!\n' +
      '          For USB ADB testing, run: npm run build:mobile:adb\n' +
      '          For Wi-Fi LAN testing, set MOBILE_API_URL=http://<LAN_IP>:8000\n' +
      '===================================================================='
  );
}
let buildSucceeded = false;
try {
  const nextBin = require.resolve('next/dist/bin/next');
  execFileSync(process.execPath, [nextBin, 'build'], {
    cwd: rootDir,
    stdio: 'inherit',
    env: buildEnv,
  });
  const outIndex = path.join(outDir, 'index.html');
  if (!fs.existsSync(outIndex)) {
    throw new Error(`Static export did not produce ${outIndex}. Verify next.config.js output: 'export'.`);
  }
  buildSucceeded = true;
  console.log('✓ Next.js static export successful! Generated out/index.html');
} catch (err) {
  console.error('✗ Next.js build failed:', err.message);
  process.exitCode = 1;
} finally {
  // Step 4: Restore API routes & middleware
  restoreIsolatedFiles();
}
if (!buildSucceeded) {
  process.exit(1);
}
