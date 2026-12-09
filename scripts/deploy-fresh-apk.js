const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const ADB = `C:\\Users\\rimay\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe`;
const DEVICE = 'R9ZY808KG5N';
const outLog = path.join(rootDir, 'deploy_status.txt');

fs.writeFileSync(outLog, '=== STARTING FRESH APK BUILD AND REINSTALL CYCLE ===\n\n');

function log(msg) {
  console.log(msg);
  fs.appendFileSync(outLog, msg + '\n');
}

try {
  // Step 1: Run build-mobile.js
  log('[1/7] Building mobile static bundle (node scripts/build-mobile.js)...');
  const buildMob = execSync('node scripts/build-mobile.js', { cwd: rootDir, encoding: 'utf8' });
  log(buildMob);

  // Step 2: Capacitor sync android
  log('[2/7] Syncing Capacitor android project...');
  const capSync = execSync('node node_modules/@capacitor/cli/bin/capacitor sync android', { cwd: rootDir, encoding: 'utf8' });
  log(capSync);

  // Step 3: Build Gradle APK (sync-and-build.js)
  log('[3/7] Building debug APK with Gradle (node scripts/sync-and-build.js)...');
  const gradBuild = execSync('node scripts/sync-and-build.js', { cwd: rootDir, encoding: 'utf8' });
  log(gradBuild);

  // Step 4: Verify APK file
  const apkPath = path.join(rootDir, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  if (fs.existsSync(apkPath)) {
    const stats = fs.statSync(apkPath);
    log(`✓ APK verified at: ${apkPath} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
  } else {
    throw new Error('APK not found after Gradle build!');
  }

  // Step 5: Check connected physical devices
  let connectedDevice = null;
  try {
    const devOut = execSync(`"${ADB}" devices -l`, { encoding: 'utf8' });
    log('Connected ADB devices:\n' + devOut.trim());
    if (devOut.includes(DEVICE)) {
      connectedDevice = DEVICE;
    } else {
      const match = devOut.match(/^([a-zA-Z0-9_-]+)\s+device\s/m);
      if (match && match[1]) {
        connectedDevice = match[1];
      }
    }
  } catch (e) {
    log('ADB device check notice: ' + e.message);
  }

  if (connectedDevice) {
    log(`[5/7] Uninstalling old package com.voidxarena.app from device (${connectedDevice})...`);
    try {
      const uninst = execSync(`"${ADB}" -s ${connectedDevice} uninstall com.voidxarena.app`, { encoding: 'utf8' });
      log('Uninstall output: ' + uninst);
    } catch (e) {
      log('Uninstall notice: ' + e.message);
    }

    // Step 6: Install fresh APK on physical phone
    log(`[6/7] Installing fresh APK onto physical device (${connectedDevice})...`);
    const inst = execSync(`"${ADB}" -s ${connectedDevice} install -r "${apkPath}"`, { encoding: 'utf8' });
    log('Install output: ' + inst);

    // Step 7: Configure ADB reverse & Launch
    log('[7/7] Configuring ADB reverse port forwarding & launching MainActivity...');
    try {
      execSync(`"${ADB}" -s ${connectedDevice} reverse tcp:8000 tcp:8000`, { encoding: 'utf8' });
      log('✓ ADB reverse tcp:8000 tcp:8000 configured.');
      execSync(`"${ADB}" -s ${connectedDevice} reverse tcp:3000 tcp:3000`, { encoding: 'utf8' });
      log('✓ ADB reverse tcp:3000 tcp:3000 configured.');
    } catch (e) {
      log('ADB reverse notice: ' + e.message);
    }

    const launchOut = execSync(`"${ADB}" -s ${connectedDevice} shell am start -n com.voidxarena.app/.MainActivity`, { encoding: 'utf8' });
    log('Launch output: ' + launchOut);
    log('\n=== BUILD AND REINSTALL ON PHYSICAL DEVICE COMPLETED SUCCESSFULLY ===');
  } else {
    log('\n[INFO] No physical Android device is currently connected via USB.');
    log(`✓ Debug APK ready at: ${apkPath}`);
    log('When connected, install with:');
    log(`"${ADB}" install -r "${apkPath}"`);
    log(`"${ADB}" reverse tcp:8000 tcp:8000`);
    log('\n=== BUILD AND SYNC COMPLETED SUCCESSFULLY ===');
  }
} catch (err) {
  log('✗ DEPLOY ERROR: ' + (err.stdout || err.stderr || err.message));
}
