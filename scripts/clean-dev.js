const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const nextDir = path.join(rootDir, '.next');

function getProcessCommandLine(pid) {
  try {
    const out = execSync(`powershell -NoProfile -NonInteractive -Command "Get-CimInstance Win32_Process -Filter 'ProcessId = ${pid}' | Select-Object -ExpandProperty CommandLine"`, { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] });
    return out.trim();
  } catch (_) {}
  try {
    const out = execSync(`wmic process where "ProcessId = ${pid}" get CommandLine /value`, { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] });
    const match = out.match(/CommandLine=(.+)/i);
    if (match && match[1]) return match[1].trim();
  } catch (_) {}
  return '';
}

function waitForProcessExit(pid, maxWaitMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    try {
      const check = execSync(`tasklist /FI "PID eq ${pid}"`, { encoding: 'utf8', timeout: 2000 });
      if (!check.includes(String(pid))) {
        return true;
      }
    } catch (_) {
      return true;
    }
    const pauseUntil = Date.now() + 250;
    while (Date.now() < pauseUntil) {}
  }
  return false;
}

// 1. Identify and verify processes listening on Port 8000
try {
  const netstatOutput = execSync('netstat -ano', { encoding: 'utf8', timeout: 5000 });
  const lines = netstatOutput.split('\n');
  const listeningPids = new Set();

  for (const line of lines) {
    if (line.includes(':8000') && line.includes('LISTENING')) {
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && pid !== '0' && pid !== String(process.pid)) {
        listeningPids.add(pid);
      }
    }
  }

  for (const pid of listeningPids) {
    const commandLine = getProcessCommandLine(pid);
    const isVoidXArenaDev =
      (commandLine.toLowerCase().includes('next') && commandLine.toLowerCase().includes('dev')) ||
      (commandLine.toLowerCase().includes('void x arena') && commandLine.toLowerCase().includes('node'));

    if (isVoidXArenaDev) {
      console.log(`[clean-dev] Verified stale Void X Arena server (PID: ${pid}). Terminating...`);
      try {
        execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore', timeout: 3000 });
        const stopped = waitForProcessExit(pid, 5000);
        if (stopped) {
          console.log(`[clean-dev] Successfully stopped process ${pid}.`);
        } else {
          console.warn(`[clean-dev] Process ${pid} did not terminate within timeout.`);
        }
      } catch (err) {
        console.warn(`[clean-dev] Failed to terminate PID ${pid}:`, err.message);
      }
    } else {
      console.log(`[clean-dev] Skipping PID ${pid} on port 8000: command line does not match Void X Arena dev server.`);
    }
  }
} catch (e) {
  // If netstat inspection fails, proceed safely
}

// 2. Clean .next build artifacts only after ensuring old server has stopped
try {
  if (fs.existsSync(nextDir)) {
    fs.rmSync(nextDir, { recursive: true, force: true });
    console.log('[clean-dev] Removed stale .next build artifacts');
  }
} catch (e) {
  try {
    const serverDir = path.join(nextDir, 'server');
    if (fs.existsSync(serverDir)) {
      fs.rmSync(serverDir, { recursive: true, force: true });
    }
    const cacheDir = path.join(nextDir, 'cache');
    if (fs.existsSync(cacheDir)) {
      fs.rmSync(cacheDir, { recursive: true, force: true });
    }
    console.log('[clean-dev] Cleaned .next server and cache directories');
  } catch (err) {
    // Continue if file locked
  }
}
