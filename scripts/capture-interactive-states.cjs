const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');
const fs = require('fs');

class MinimalCdpClient {
  constructor(wsUrl) {
    this.wsUrl = new URL(wsUrl);
    this.id = 1;
    this.callbacks = new Map();
  }

  connect() {
    return new Promise((resolve, reject) => {
      const key = crypto.randomBytes(16).toString('base64');
      const req = http.request({
        hostname: this.wsUrl.hostname,
        port: this.wsUrl.port,
        path: this.wsUrl.pathname,
        headers: {
          'Connection': 'Upgrade',
          'Upgrade': 'websocket',
          'Sec-WebSocket-Version': '13',
          'Sec-WebSocket-Key': key
        }
      });

      req.on('upgrade', (res, socket) => {
        this.socket = socket;
        this.buffer = Buffer.alloc(0);

        socket.on('data', chunk => {
          this.buffer = Buffer.concat([this.buffer, chunk]);
          this.processFrames();
        });

        resolve();
      });

      req.on('error', reject);
      req.end();
    });
  }

  processFrames() {
    while (this.buffer.length >= 2) {
      const secondByte = this.buffer[1];
      const lengthType = secondByte & 0x7f;
      let offset = 2;
      let payloadLength = lengthType;

      if (lengthType === 126) {
        if (this.buffer.length < 4) return;
        payloadLength = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (lengthType === 127) {
        if (this.buffer.length < 10) return;
        payloadLength = Number(this.buffer.readBigUInt64BE(2));
        offset = 10;
      }

      if (this.buffer.length < offset + payloadLength) return;

      const payload = this.buffer.subarray(offset, offset + payloadLength).toString('utf8');
      this.buffer = this.buffer.subarray(offset + payloadLength);

      try {
        const msg = JSON.parse(payload);
        if (msg.id && this.callbacks.has(msg.id)) {
          const cb = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          cb(msg);
        }
      } catch (e) {}
    }
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.id++;
      this.callbacks.set(id, (msg) => {
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      });

      const jsonStr = JSON.stringify({ id, method, params });
      const payloadBuf = Buffer.from(jsonStr, 'utf8');
      const maskKey = crypto.randomBytes(4);

      let header;
      if (payloadBuf.length < 126) {
        header = Buffer.alloc(6);
        header[0] = 0x81;
        header[1] = 0x80 | payloadBuf.length;
        maskKey.copy(header, 2);
      } else if (payloadBuf.length < 65536) {
        header = Buffer.alloc(8);
        header[0] = 0x81;
        header[1] = 0x80 | 126;
        header.writeUInt16BE(payloadBuf.length, 2);
        maskKey.copy(header, 4);
      }

      const masked = Buffer.alloc(payloadBuf.length);
      for (let i = 0; i < payloadBuf.length; i++) {
        masked[i] = payloadBuf[i] ^ maskKey[i % 4];
      }

      this.socket.write(Buffer.concat([header, masked]));
    });
  }

  close() {
    if (this.socket) this.socket.destroy();
  }
}

async function captureInteractive() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const port = 9230;
  const child = spawn(edgePath, [
    '--headless',
    '--disable-gpu',
    '--remote-debugging-port=' + port,
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 1500));

  function cdpGet(path) {
    return new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}${path}`, res => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve(JSON.parse(data)));
      }).on('error', reject);
    });
  }

  const artDir = 'C:/Users/emirs/.gemini/antigravity/brain/1d023441-3f9b-4e17-a61a-97910f0c0d05';

  try {
    const list = await cdpGet('/json/list');
    const target = list.find(t => t.type === 'page') || list[0];
    const client = new MinimalCdpClient(target.webSocketDebuggerUrl);
    await client.connect();

    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('DOM.enable');

    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true
    });

    // 1. Landing page with Mobile Menu OPEN
    console.log('Capturing Landing Page with Mobile Menu OPEN (390px)...');
    await client.send('Page.navigate', { url: 'http://localhost:3000/' });
    await new Promise(r => setTimeout(r, 1000));
    // Click hamburger button
    await client.send('Runtime.evaluate', {
      expression: `document.querySelector('button[aria-label="Toggle navigation menu"]')?.click()`
    });
    await new Promise(r => setTimeout(r, 500));
    const shot1 = await client.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('public/landing-390-menu-open.png', Buffer.from(shot1.data, 'base64'));
    fs.writeFileSync(`${artDir}/landing-390-menu-open.png`, Buffer.from(shot1.data, 'base64'));
    console.log('Saved landing-390-menu-open.png');

    // 2. Dashboard with New Invoice Modal OPEN
    console.log('Capturing Dashboard with New Invoice Modal OPEN (390px)...');
    await client.send('Page.navigate', { url: 'http://localhost:3000/app' });
    await new Promise(r => setTimeout(r, 1000));
    // Click "New invoice" button
    await client.send('Runtime.evaluate', {
      expression: `(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const newBtn = btns.find(b => b.innerText.includes('New invoice'));
        newBtn?.click();
      })()`
    });
    await new Promise(r => setTimeout(r, 600));
    const shot2 = await client.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('public/dashboard-390-modal-open.png', Buffer.from(shot2.data, 'base64'));
    fs.writeFileSync(`${artDir}/dashboard-390-modal-open.png`, Buffer.from(shot2.data, 'base64'));
    console.log('Saved dashboard-390-modal-open.png');

    // 3. Invoice page with Verification/Audit Tab active
    console.log('Capturing Invoice Page with Audit Tab OPEN (390px)...');
    await client.send('Page.navigate', { url: 'http://localhost:3000/invoice/inv_1793908554081_f228b7' });
    await new Promise(r => setTimeout(r, 1000));
    await client.send('Runtime.evaluate', {
      expression: `(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const auditBtn = btns.find(b => b.innerText.includes('Verification record'));
        auditBtn?.click();
      })()`
    });
    await new Promise(r => setTimeout(r, 600));
    const shot3 = await client.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('public/payment-390-audit-tab.png', Buffer.from(shot3.data, 'base64'));
    fs.writeFileSync(`${artDir}/payment-390-audit-tab.png`, Buffer.from(shot3.data, 'base64'));
    console.log('Saved payment-390-audit-tab.png');

    client.close();
    console.log('All interactive state screenshots captured!');
  } catch(e) {
    console.error('Interactive capture error:', e);
  } finally {
    child.kill();
  }
}

captureInteractive();

