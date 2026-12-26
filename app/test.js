const assert = require('assert');
const http = require('http');
const os = require('os');
const path = require('path');

process.env.DATA_DIR = path.join(os.tmpdir(), `taskboard-test-${Date.now()}`);
const { createServer } = require('./server');

function request(port, method, reqPath, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers: payload
          ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
          : {}
      },
      res => {
        let raw = '';
        res.on('data', chunk => { raw += chunk; });
        res.on('end', () => {
          resolve({ status: res.statusCode, body: raw ? JSON.parse(raw) : null });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function run() {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const health = await request(port, 'GET', '/healthz');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.body.status, 'ok');

    const ready = await request(port, 'GET', '/readyz');
    assert.strictEqual(ready.status, 200);

    const created = await request(port, 'POST', '/api/tasks', { title: 'CIテストを実行する' });
    assert.strictEqual(created.status, 201);
    assert.strictEqual(created.body.title, 'CIテストを実行する');

    const list = await request(port, 'GET', '/api/tasks');
    assert.strictEqual(list.status, 200);
    assert.ok(list.body.some(t => t.id === created.body.id));

    console.log('ALL TESTS PASSED');
  } finally {
    server.close();
  }
}

run().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
