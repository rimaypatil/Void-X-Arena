const fs = require('fs');
const path = require('path');

const possiblePaths = [
  path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
  path.join(process.env.USERPROFILE || '', 'AppData', 'Local', 'Android', 'Sdk', 'platform-tools', 'adb.exe'),
  'C:\\Android\\platform-tools\\adb.exe',
  'C:\\Program Files\\Android\\Android Studio\\platform-tools\\adb.exe',
];

let foundAdb = null;
for (const p of possiblePaths) {
  if (fs.existsSync(p)) {
    foundAdb = p;
    break;
  }
}

console.log('Found ADB Path:', foundAdb || 'NOT FOUND');
if (foundAdb) {
  fs.writeFileSync('scratch/adb_path.txt', foundAdb, 'utf8');
}
