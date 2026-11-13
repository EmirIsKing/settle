const http = require('http');

async function testCDP() {
  const { execFile, spawn } = require('child_process');
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  
  const port = 9222;
  const child = spawn(edgePath, [
    '--headless',
    '--disable-gpu',
    '--remote-debugging-port=' + port,
    'about:blank'
  ]);

  // wait 1s for browser to initialize
  await new Promise(r => setTimeout(r, 1200));

  function cdpGet(path) {
    return new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}${path}`, res => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve(JSON.parse(data)));
      }).on('error', reject);
    });
  }

  const routes = ['/', '/app', '/invoice/inv_1793908554081_f228b7'];
  const widths = [390, 768, 1440];

  try {
    const version = await cdpGet('/json/version');
    const wsUrl = version.webSocketDebuggerUrl;
    console.log('Edge CDP connected:', version.Browser);

    // Using CDP over WebSocket
    const WebSocket = require('worker_threads'); // check if ws is available or fetch via simple json
  } catch (e) {
    console.log('CDP error:', e.message);
  } finally {
    child.kill();
  }
}

testCDP();

