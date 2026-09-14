const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const adbPath = 'C:\\Users\\rimay\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe';
const deviceId = 'R9ZY808KG5N';
const rootDir = path.resolve(__dirname, '..');
const apkPath = path.join(rootDir, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const outFile = path.join(rootDir, 'verify_logcat_dump.txt');

console.log(`=== INSTALLING & VERIFYING ON PHYSICAL DEVICE ${deviceId} ===`);

try {
  // Step 1: Install APK
  console.log(`Installing fresh APK on physical phone ${deviceId}...`);
  const installOutput = execSync(`"${adbPath}" -s ${deviceId} install -r "${apkPath}"`, { encoding: 'utf8', timeout: 90000 });
  console.log('Install result:\n' + installOutput.trim());

  // Step 2: Clear logcat
  console.log('Clearing logcat buffer...');
  execSync(`"${adbPath}" -s ${deviceId} logcat -c`, { encoding: 'utf8' });

  // Step 3: Launch MainActivity
  console.log('Launching com.voidxarena.app/.MainActivity on physical phone...');
  const launchOutput = execSync(`"${adbPath}" -s ${deviceId} shell am start -n com.voidxarena.app/.MainActivity`, { encoding: 'utf8' });
  console.log('Launch result:\n' + launchOutput.trim());

  // Step 4: Wait 6 seconds for app startup & match API fetch
  console.log('Waiting 6 seconds for app startup and API network request...');
  execSync('node -e "setTimeout(() => {}, 6000)"');

  // Step 5: Capture Logcat
  console.log('Fetching logcat dump from physical device...');
  const logcatRaw = execSync(`"${adbPath}" -s ${deviceId} logcat -d -t 4000`, { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
  fs.writeFileSync(outFile, logcatRaw);
  console.log(`Saved ${logcatRaw.length} bytes of logcat to verify_logcat_dump.txt`);

} catch (err) {
  console.error('Device verification failed:', err.message);
  if (err.stdout) console.log('stdout:', err.stdout);
  if (err.stderr) console.log('stderr:', err.stderr);
}
