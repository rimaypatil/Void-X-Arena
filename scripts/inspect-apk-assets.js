const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'assets', 'public');
const outFile = path.join(__dirname, '..', 'inspect_out.txt');

function walk(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(fullPath));
    } else {
      if (file.endsWith('.js') || file.endsWith('.html') || file.endsWith('.json')) {
        results.push(fullPath);
      }
    }
  });
  return results;
}

let out = [];
out.push('=== INSPECTING COMPILED APK ASSETS ===\n');

const files = walk(publicDir);
out.push(`Found ${files.length} compiled assets in ${publicDir}\n`);

let matchesFound = [];

files.forEach(f => {
  const content = fs.readFileSync(f, 'utf8');
  const rel = path.relative(publicDir, f);
  
  // Search for any occurrence of getApiUrl or http or 192.168 or api/v1
  if (content.includes('api/v1') || content.includes('192.168') || content.includes('voidxarena') || content.includes('http')) {
    const regex = /(https?:\/\/[^\s"'`<>]+|\/api\/v1\/[a-zA-Z0-9/_-]+)/g;
    let match;
    while ((match = regex.exec(content)) !== null) {
      matchesFound.push({ file: rel, match: match[0] });
    }
  }
});

out.push('Matches in compiled assets:');
out.push(JSON.stringify(matchesFound, null, 2));

const capConfigJson = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'assets', 'capacitor.config.json');
if (fs.existsSync(capConfigJson)) {
  out.push('\n--- capacitor.config.json ---');
  out.push(fs.readFileSync(capConfigJson, 'utf8'));
}

fs.writeFileSync(outFile, out.join('\n'));
console.log('Saved to inspect_out.txt');
