const { execFileSync } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const env = {
  ...process.env,
  BUILD_MOBILE_ADB: 'true',
};

execFileSync(process.execPath, [path.join(__dirname, 'build-mobile.js')], {
  cwd: rootDir,
  stdio: 'inherit',
  env,
});

const capBin = require.resolve('@capacitor/cli/bin/capacitor');
execFileSync(process.execPath, [capBin, 'sync', 'android'], {
  cwd: rootDir,
  stdio: 'inherit',
  env,
});

