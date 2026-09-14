const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'verify_logcat_dump.txt');
const outFile = path.join(__dirname, '..', 'parsed_verify.txt');

if (!fs.existsSync(file)) {
  console.log('verify_logcat_dump.txt not found');
  process.exit(1);
}

const content = fs.readFileSync(file, 'utf8');
const lines = content.split('\n');

const keywords = ['192.168.1.36', 'matches', 'fetch', 'Capacitor', 'Console', 'HTTP', '200', '500', '404', 'ERR_', 'voidxarena'];

const filtered = lines.filter(l => {
  const lineLower = l.toLowerCase();
  return keywords.some(k => lineLower.includes(k.toLowerCase()));
});

fs.writeFileSync(outFile, `Found ${filtered.length} relevant lines in verify_logcat_dump.txt:\n\n` + filtered.join('\n'));
console.log(`Saved ${filtered.length} lines to parsed_verify.txt`);
