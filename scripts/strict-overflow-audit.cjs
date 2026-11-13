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

async function runFindStrict() {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const port = 9226;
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
  const width = 390;

  try {
    const list = await cdpGet('/json/list');
    const target = list.find(t => t.type === 'page') || list[0];
    const client = new MinimalCdpClient(target.webSocketDebuggerUrl);
    await client.connect();

    await client.send('Page.enable');
    await client.send('Runtime.enable');

    console.log('=== STRICT AUDIT AT 390px (NO OVERFLOW-X HIDDEN, right > innerWidth) ===');

    let totalViolations = 0;

    for (const r of routes) {
      await client.send('Emulation.setDeviceMetricsOverride', {
        width,
        height: 844,
        deviceScaleFactor: 1,
        mobile: true
      });

      await client.send('Page.navigate', { url: `http://localhost:3008${r}` });
      await new Promise(res => setTimeout(res, 800));

      const evalRes = await client.send('Runtime.evaluate', {
        expression: `(() => {
          const offending = [];
          const all = document.querySelectorAll('*');
          const winWidth = window.innerWidth;
          for (const el of all) {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) continue;
            // Strict: even 0.5px beyond innerWidth
            if (rect.right > winWidth + 0.1) {
              offending.push({
                tag: el.tagName.toLowerCase(),
                id: el.id || '',
                className: typeof el.className === 'string' ? el.className.slice(0, 80) : '',
                right: rect.right,
                width: rect.width,
                overflow: rect.right - winWidth,
                text: (el.innerText || '').slice(0, 30).replace(/\\s+/g, ' ')
              });
            }
          }
          return JSON.stringify({
            winWidth,
            docScrollWidth: document.documentElement.scrollWidth,
            bodyScrollWidth: document.body ? document.body.scrollWidth : 0,
            offending
          });
        })()`,
        returnByValue: true
      });

      const res = JSON.parse(evalRes.result.value);
      console.log(`\nRoute: ${r.padEnd(38)} | innerWidth: ${res.winWidth} | docScrollWidth: ${res.docScrollWidth} | bodyScrollWidth: ${res.bodyScrollWidth}`);
      console.log(`Offenders count: ${res.offending.length}`);
      if (res.offending.length > 0) {
        totalViolations += res.offending.length;
        res.offending.forEach((o, i) => {
          console.log(`  [${i+1}] <${o.tag}> width=${o.width.toFixed(1)}px right=${o.right.toFixed(1)}px (+${o.overflow.toFixed(1)}px) | class="${o.className}" | text="${o.text}"`);
        });
      } else {
        console.log(`  ✅ Clean! No element overflows viewport.`);
      }
    }

    client.close();
    console.log(`\nAudit finished with ${totalViolations} total violations.`);
    if (totalViolations > 0) process.exit(1);
  } catch (err) {
    console.error('Audit script error:', err);
    process.exit(1);
  } finally {
    child.kill();
  }
}

runFindStrict();

