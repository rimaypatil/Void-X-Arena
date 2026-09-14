const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const outFile = path.join(rootDir, 'logcat_verify.txt');

try {
  const output = execSync('adb -s R9ZY808KG5N logcat -d -t 150', { cwd: rootDir, maxBuffer: 10 * 1024 * 1024 });
  fs.writeFileSync(outFile, output);
  console.log('✓ Logcat dumped successfully to logcat_verify.txt');
} catch (err) {
  console.error('✗ Failed to dump logcat:', err.message);
}
