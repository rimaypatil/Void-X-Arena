const fs = require('fs');

const dump = fs.readFileSync('logcat-dump.txt', 'utf8');
const lines = dump.split('\n');

console.log(`Total lines in dump: ${lines.length}`);

// Search for Void X Arena PID / Activity / WebView / Console / Capacitor messages
const relevant = lines.filter(l => 
  l.includes('voidxarena') ||
  l.includes('Capacitor') ||
  l.includes('chromium') ||
  l.includes('console') ||
  l.includes('SplashScreen') ||
  l.includes('FATAL') ||
  l.includes('AndroidRuntime')
);

console.log('\n--- RELEVANT LOGCAT LINES (' + relevant.length + ' lines) ---');
console.log(relevant.slice(-100).join('\n'));
