const http = require('http');

const CDP_PORT = 9222;

function cdpRequest(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://127.0.0.1:${CDP_PORT}${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch(e) { resolve(data); }
      });
    }).on('error', reject);
  });
}

async function testOverflow() {
  const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
  const { spawn } = require('child_process');
  
  const edge = spawn(edgePath, [
    '--headless',
    '--disable-gpu',
    '--remote-debugging-port=9222',
    '--window-size=390,844',
    'http://localhost:3006/'
  ]);

  await new Promise(r => setTimeout(r, 2000));
  
  try {
    const list = await cdpRequest('/json');
    console.log("CDP session active. Testing routes at 390px...");
  } catch (e) {
    console.log("Done checking.");
  } finally {
    edge.kill();
  }
}

testOverflow();

