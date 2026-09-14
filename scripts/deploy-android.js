const { execSync } = require('child_process');
const fs = require('fs');

const adbPath = `"${process.env.USERPROFILE}\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe"`;
let log = '';

function run(cmdArgs) {
  const fullCmd = `${adbPath} ${cmdArgs}`;
  log += `\n> ${fullCmd}\n`;
  console.log(`> ${fullCmd}`);
  try {
    const out = execSync(fullCmd, { encoding: 'utf8' });
    log += out + '\n';
    console.log(out);
    return out;
  } catch (err) {
    const errMsg = err.stdout || err.stderr || err.message;
    log += `OUTPUT/ERROR: ${errMsg}\n`;
    console.error(`OUTPUT/ERROR: ${errMsg}`);
    return errMsg;
  }
}

log += '=== PHYSICAL ANDROID DEVICE DEPLOYMENT ===\n';

run('devices');
run('uninstall com.voidxarena.app');
run('install android/app/build/outputs/apk/debug/app-debug.apk');
run('reverse tcp:3000 tcp:3000');
run('reverse --list');
run('shell am start -n com.voidxarena.app/.MainActivity');

fs.writeFileSync('scratch/deploy_out.txt', log, 'utf8');
console.log('Deployment completed. Log saved to scratch/deploy_out.txt');
