const { execSync } = require('child_process');

function run(cmd) {
  console.log(`> ${cmd}`);
  try {
    const out = execSync(cmd, { encoding: 'utf8' });
    console.log(out);
    return out;
  } catch (err) {
    const msg = err.stdout || err.stderr || err.message;
    console.error(`Error: ${msg}`);
    return msg;
  }
}

console.log('=== GIT COMMIT & PUSH WORKFLOW ===');
run('git status');
run('git add src/lib/tournament/adminMatchService.ts src/lib/audit/adminAudit.ts src/app/api/v1/matches/featured/route.ts src/app/api/v1/admin/matches/featured/route.ts src/components/arena/FeaturedTournamentSection.tsx src/app/arena/page.tsx src/app/admin/matches/page.tsx');
run('git commit -m "Add admin-controlled featured tournament section and APIs"');
run('git log -n 2');
