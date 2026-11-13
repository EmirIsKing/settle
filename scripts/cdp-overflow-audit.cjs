const http = require('http');
const crypto = require('crypto');
const { spawn } = require('child_process');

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

      req.on('upgrade', (res, socket, head) => {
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
        header[0] = 0x81; // FIN + text
        header[1] = 0x80 | payloadBuf.length; // MASK = 1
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

async function runAudit() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const port = 9223;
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

  const routes = ['/', '/app', '/invoice/inv_1793908554081_f228b7'];
  const widths = [390, 768, 1440];

  try {
    const list = await cdpGet('/json/list');
    const target = list.find(t => t.type === 'page') || list[0];
    const client = new MinimalCdpClient(target.webSocketDebuggerUrl);
    await client.connect();

    await client.send('Page.enable');
    await client.send('Runtime.enable');

    console.log('=== PRECISE CDP HORIZONTAL OVERFLOW VERIFICATION ===');
    let allPass = true;

    for (const w of widths) {
      for (const r of routes) {
        // Set device metrics
        await client.send('Emulation.setDeviceMetricsOverride', {
          width: w,
          height: 900,
          deviceScaleFactor: 1,
          mobile: w < 768
        });

        await client.send('Page.navigate', { url: `http://localhost:3000${r}` });
        // wait 800ms
        await new Promise(res => setTimeout(res, 800));

        // Evaluate scrollWidth vs innerWidth
        const evalRes = await client.send('Runtime.evaluate', {
          expression: `JSON.stringify({
            scrollWidth: document.documentElement.scrollWidth,
            bodyScrollWidth: document.body ? document.body.scrollWidth : 0,
            clientWidth: document.documentElement.clientWidth,
            innerWidth: window.innerWidth
          })`,
          returnByValue: true
        });

        const data = JSON.parse(evalRes.result.value);
        const maxScroll = Math.max(data.scrollWidth, data.bodyScrollWidth);
        const overflow = maxScroll > data.innerWidth;

        if (overflow) allPass = false;
        const status = overflow ? 'FAIL ❌' : 'PASS ✅';
        console.log(`[${status}] Width: ${String(w).padStart(4)}px | Route: ${r.padEnd(38)} | scrollWidth: ${maxScroll}px | window: ${data.innerWidth}px`);
      }
    }

    client.close();
    if (allPass) {
      console.log('\n🎉 ALL 9 COMBINATIONS PASSED! ZERO HORIZONTAL OVERFLOW CONFIRMED.');
    } else {
      console.error('\n⚠️ OVERFLOW DETECTED ON ONE OR MORE ROUTES.');
      process.exit(1);
    }
  } catch (err) {
    console.error('Audit failed:', err);
    process.exit(1);
  } finally {
    child.kill();
  }
}

runAudit();
