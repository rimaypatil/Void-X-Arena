const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const logFile = path.join(__dirname, '..', 'server.log');
const outStream = fs.createWriteStream(logFile, { flags: 'a' });

console.log('Starting Next.js dev server on 0.0.0.0:8000...');

const rootDir = path.resolve(__dirname, '..');
const nextBin = path.join(rootDir, 'node_modules', 'next', 'dist', 'bin', 'next');

const child = spawn(process.execPath, [nextBin, 'dev', '-H', '0.0.0.0', '-p', '8000'], {
  cwd: rootDir,
  env: process.env
});

child.stdout.on('data', (data) => {
  const str = data.toString();
  console.log('[NEXT]', str);
  outStream.write(str);
});

child.stderr.on('data', (data) => {
  const str = data.toString();
  console.error('[NEXT ERR]', str);
  outStream.write(str);
});

child.on('exit', (code) => {
  console.log(`Server exited with code ${code}`);
});
