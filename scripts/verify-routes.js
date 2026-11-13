const http = require('http');

async function checkRoute(port, path) {
  return new Promise((resolve, reject) => {
    http.get(`http://localhost:${port}${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, length: data.length }));
    }).on('error', reject);
  });
}

async function run() {
  const routes = ['/', '/app', '/invoice/inv_1793908554081_f228b7', '/design'];
  for (const r of routes) {
    const res = await checkRoute(3005, r);
    console.log(`Route ${r}: HTTP ${res.status} (${res.length} bytes)`);
  }
}

run();

