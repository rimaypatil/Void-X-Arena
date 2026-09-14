const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const rootDir = path.resolve(__dirname, '..');
const androidDir = path.join(rootDir, 'android');
const capBin = path.join(rootDir, 'node_modules', '@capacitor', 'cli', 'bin', 'capacitor');

console.log('=== SYNCING CAPACITOR AND REBUILDING APK ===');

// 1. Capacitor sync using node directly
console.log('[1/2] Running capacitor sync android...');
try {
  const syncOut = execSync(`"${process.execPath}" "${capBin}" sync android`, { cwd: rootDir, encoding: 'utf8' });
  console.log('Sync output:\n' + syncOut.trim());
} catch (e) {
  console.error('Capacitor sync error:', e.message);
  process.exit(1);
}

// 2. Gradle build with JAVA_HOME
console.log('[2/2] Running gradlew assembleDebug...');
const javaHome = 'C:\\Program Files\\Android\\Android Studio\\jbr';
const env = { ...process.env, JAVA_HOME: javaHome, PATH: `${path.join(javaHome, 'bin')};${process.env.PATH}` };

try {
  const buildOut = execSync('.\\gradlew.bat assembleDebug', { cwd: androidDir, env, encoding: 'utf8' });
  console.log('Build output:\n' + buildOut.trim());
  console.log('✓ FRESH APK SUCCESSFULLY BUILT AND SYNCED!');
} catch (e) {
  console.error('Gradle build error:', e.message);
  process.exit(1);
}
