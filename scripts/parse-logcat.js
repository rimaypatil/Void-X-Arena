const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'runtime_logcat_dump.txt');
const outFile = path.join(__dirname, '..', 'parsed_logcat.txt');

if (!fs.existsSync(file)) {
  console.log('runtime_logcat_dump.txt does not exist');
  process.exit(1);
}

const content = fs.readFileSync(file, 'utf8');
const lines = content.split('\n');

const filtered = lines.filter(line => {
  const l = line.toLowerCase();
  return l.includes('voidxarena') || l.includes('capacitor') || l.includes('chromium') || l.includes('console') || l.includes('webview') || l.includes('http') || l.includes('matches') || l.includes('31406') || l.includes('error') || l.includes('fail');
});

fs.writeFileSync(outFile, `Filtered lines count: ${filtered.length}\n\n` + filtered.join('\n'));
console.log(`Saved ${filtered.length} lines to parsed_logcat.txt`);
