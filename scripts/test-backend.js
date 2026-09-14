const http = require('http');
const https = require('https');
const { execSync } = require('child_process');

console.log('=== NETWORK & BACKEND DIAGNOSTIC ===\n');

// 1. IPConfig to find LAN IP
try {
  const ipconfig = execSync('ipconfig', { encoding: 'utf8' });
  console.log('--- IPCONFIG OUTPUT ---');
  const lines = ipconfig.split('\n');
  lines.forEach(l => {
    if (l.includes('IPv4 Address') || l.includes('Wireless LAN') || l.includes('Ethernet adapter')) {
      console.log(l.trim());
    }
  });
} catch (e) {
  console.error('Failed to run ipconfig:', e.message);
}

console.log('\n--- TESTING ENDPOINTS FROM DEV MACHINE ---\n');

function testUrl(urlStr) {
  return new Promise((resolve) => {
    const url = new URL(urlStr);
    const client = url.protocol === 'https:' ? https : http;
    const req = client.request(urlStr, { method: 'GET', timeout: 5000 }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        resolve({
          url: urlStr,
          status: res.statusCode,
          headers: res.headers,
          body: body.substring(0, 300)
        });
      });
    });
    req.on('error', (err) => {
      resolve({
        url: urlStr,
        error: err.message,
        code: err.code
      });
    });
    req.on('timeout', () => {
      req.destroy();
      resolve({
        url: urlStr,
        error: 'Timeout after 5000ms'
      });
    });
    req.end();
  });
}

async function run() {
  const urlsToTest = [
    'https://voidxarena.gg/api/v1/matches',
    'http://localhost:3000/api/v1/matches',
    'http://127.0.0.1:3000/api/v1/matches',
  ];

  for (const u of urlsToTest) {
    const res = await testUrl(u);
    console.log(`URL: ${res.url}`);
    if (res.error) {
      console.log(`  ERROR: ${res.error} (${res.code || 'N/A'})`);
    } else {
      console.log(`  STATUS: ${res.status}`);
      console.log(`  BODY: ${res.body}`);
    }
    console.log('');
  }
}

run();
