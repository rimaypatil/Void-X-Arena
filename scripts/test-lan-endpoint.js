const http = require('http');

console.log('Testing LAN endpoint http://192.168.1.36:3000/api/v1/matches...');

http.get('http://192.168.1.36:3000/api/v1/matches', (res) => {
  let body = '';
  res.on('data', chunk => body += chunk);
  res.on('end', () => {
    console.log(`Status: ${res.statusCode}`);
    console.log(`Body (first 500 chars):\n${body.substring(0, 500)}`);
  });
}).on('error', (err) => {
  console.error('Fetch error:', err.message);
});
