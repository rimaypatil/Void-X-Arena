const fs = require('fs');
const path = require('path');

const srcDir = `C:\\Users\\rimay\\.gemini\\antigravity-ide\\brain\\c842fac4-b1e3-4db3-85cd-4c9570f8b418`;
const dstDir = path.join(__dirname, '..', 'public', 'assets', 'images', 'categories');

if (!fs.existsSync(dstDir)) {
  fs.mkdirSync(dstDir, { recursive: true });
}

const files = fs.readdirSync(srcDir);
console.log('Total files in brain dir:', files.length);

const mappings = {
  'all_arenas_category': 'all-arenas.jpg',
  'br_solo_category': 'br-solo.jpg',
  'br_perkill_category': 'br-perkill.jpg',
  'no_auto_aim_category': 'no-auto-aim.jpg',
  'cs_1v1_category': 'cs-1v1.jpg',
  'cs_2v2_category': 'cs-2v2.jpg',
  'cs_4v4_category': 'cs-4v4.jpg',
  'lone_wolf_1v1_category': 'lone-1v1.jpg',
  'lone_wolf_2v2_category': 'lone-2v2.jpg'
};

for (const [prefix, targetName] of Object.entries(mappings)) {
  const match = files.find(f => f.startsWith(prefix) && f.endsWith('.jpg'));
  if (match) {
    const srcPath = path.join(srcDir, match);
    const dstPath = path.join(dstDir, targetName);
    fs.copyFileSync(srcPath, dstPath);
    console.log(`Copied ${match} -> ${targetName}`);
  } else {
    console.log(`NOT FOUND: ${prefix}`);
  }
}
