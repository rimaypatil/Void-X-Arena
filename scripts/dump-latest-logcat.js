const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'verify_logcat_dump.txt');
const outFile = path.join(__dirname, '..', 'latest_pid_log.txt');
const content = fs.readFileSync(file, 'utf8');
const lines = content.split('\n');

let pids = new Set();
lines.forEach(l => {
  if (l.includes('com.voidxarena.app')) {
    const match = l.match(/\s+(\d+)\s+\d+\s+[I|D|V|W|E]\s+/);
    if (match) pids.add(match[1]);
  }
});

const pidArray = Array.from(pids);
const latestPid = pidArray[pidArray.length - 1];

const pidLines = lines.filter(l => l.includes(latestPid) || (l.includes('Capacitor') && l.includes(latestPid)));

fs.writeFileSync(outFile, `Detected PIDs: ${pidArray.join(', ')}\nLatest PID: ${latestPid}\n\n` + pidLines.join('\n'));
console.log(`Saved ${pidLines.length} lines for PID ${latestPid} to latest_pid_log.txt`);
