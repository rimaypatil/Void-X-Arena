const { execSync } = require('child_process');
const fs = require('fs');

try {
  const adbPath = 'C:\\Users\\rimay\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe';
  console.log('Capturing logcat from R9ZY808KG5N...');
  const rawLog = execSync(`"${adbPath}" -s R9ZY808KG5N logcat -d -t 3000`, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
  fs.writeFileSync('logcat-dump.txt', rawLog, 'utf8');
  console.log(`Saved ${rawLog.length} bytes of logcat data to logcat-dump.txt.`);
} catch (err) {
  console.error('Error dumping logcat:', err.message);
}
