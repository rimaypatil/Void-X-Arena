const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const adbPath = 'C:\\Users\\rimay\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe';
const deviceId = 'R9ZY808KG5N';
const rootDir = path.resolve(__dirname, '..');
const apkPath = path.join(rootDir, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const outFile = path.join(rootDir, 'runtime_logcat_dump.txt');

console.log(`=== INSTALLING & DIAGNOSING ON DEVICE ${deviceId} ===`);

try {
  // Step 1: Install APK
  console.log(`Installing APK from ${apkPath}...`);
  const installOutput = execSync(`"${adbPath}" -s ${deviceId} install -r "${apkPath}"`, { encoding: 'utf8', timeout: 60000 });
  console.log('Install output:\n' + installOutput);

  // Step 2: Clear logcat
  console.log(`Clearing logcat buffer for ${deviceId}...`);
  execSync(`"${adbPath}" -s ${deviceId} logcat -c`, { encoding: 'utf8' });

  // Step 3: Launch MainActivity
  console.log('Launching com.voidxarena.app/.MainActivity...');
  const launchOutput = execSync(`"${adbPath}" -s ${deviceId} shell am start -n com.voidxarena.app/.MainActivity`, { encoding: 'utf8' });
  console.log('Launch output:\n' + launchOutput);

  // Step 4: Wait 4 seconds for app to initialize & make tournament API request
  console.log('Waiting 4 seconds for app startup & API requests...');
  execSync('node -e "setTimeout(() => {}, 4000)"');

  // Step 5: Read Logcat
  console.log('Fetching logcat dump...');
  const logcatRaw = execSync(`"${adbPath}" -s ${deviceId} logcat -d -t 3000`, { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
  fs.writeFileSync(outFile, logcatRaw);
  console.log(`Saved ${logcatRaw.length} bytes to runtime_logcat_dump.txt`);
} catch (err) {
  console.error('ADB Diagnostic error:', err.message);
  if (err.stdout) console.log('stdout:', err.stdout);
  if (err.stderr) console.log('stderr:', err.stderr);
}
