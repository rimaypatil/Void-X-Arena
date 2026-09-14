const { execSync } = require('child_process');
const fs = require('fs');

const adbPath = `"${process.env.USERPROFILE}\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe"`;

let logcat = '';
try {
  logcat = execSync(`${adbPath} logcat -d -t 200`, { encoding: 'utf8' });
} catch (e) {
  logcat = e.message;
}

fs.writeFileSync('scratch/runtime_logcat.txt', logcat, 'utf8');

console.log('--- LOGCAT SUMMARY ---');
const lines = logcat.split('\n').filter(l => l.includes('Console') || l.includes('Capacitor') || l.includes('chromium') || l.includes('com.voidxarena.app') || l.includes('FATAL'));
console.log(lines.slice(-30).join('\n'));
