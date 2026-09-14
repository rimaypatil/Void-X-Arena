const fs = require('fs');
const path = require('path');

const brainDir = 'C:\\Users\\rimay\\.gemini\\antigravity-ide\\brain\\fb202a10-49b6-41a9-bafb-57a02e939b98';
const targetDir = path.resolve(__dirname, '..', 'public', 'assets', 'images', 'categories');

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

const mappings = [
  { prefix: 'all_arenas_cat_', file: 'all-arenas.jpg' },
  { prefix: 'br_solo_cat_', file: 'br-solo.jpg' },
  { prefix: 'br_perkill_cat_', file: 'br-perkill.jpg' },
  { prefix: 'no_auto_aim_cat_', file: 'no-auto-aim.jpg' },
  { prefix: 'cs_1v1_cat_', file: 'cs-1v1.jpg' },
  { prefix: 'cs_2v2_cat_', file: 'cs-2v2.jpg' },
  { prefix: 'cs_4v4_cat_', file: 'cs-4v4.jpg' },
  { prefix: 'lone_1v1_cat_', file: 'lone-1v1.jpg' },
  { prefix: 'lone_2v2_cat_', file: 'lone-2v2.jpg' },
];

const brainFiles = fs.readdirSync(brainDir);

for (const map of mappings) {
  const matchedFile = brainFiles.find(f => f.startsWith(map.prefix) && f.endsWith('.jpg'));
  if (matchedFile) {
    const src = path.join(brainDir, matchedFile);
    const dest = path.join(targetDir, map.file);
    fs.copyFileSync(src, dest);
    console.log(`Copied ${matchedFile} -> ${map.file}`);
  } else {
    console.error(`Missing image for prefix: ${map.prefix}`);
  }
}

console.log('All category images copied successfully.');
