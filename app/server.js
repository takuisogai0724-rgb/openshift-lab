const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = parseInt(process.env.PORT || '8080', 10);
const APP_ENV = process.env.APP_ENV || 'local';
const APP_VERSION = process.env.APP_VERSION || '1.0.0';
const WELCOME_MESSAGE = process.env.WELCOME_MESSAGE || 'Welcome to OpenShift Hands-On Lab!';
const API_KEY = process.env.API_KEY || '';
const DATA_DIR = process.env.DATA_DIR || '/tmp/taskboard-data';
const DATA_FILE = path.join(DATA_DIR, 'tasks.json');

let isHealthy = true;
let isReady = true;

function ensureDataStorage() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) {
      const initialTasks = [
        { id: 1, title: 'OpenShift Developer Sandbox にログインする', done: true },
        { id: 2, title: 'TaskBoard アプリをデプロイして Route で公開する', done: false }
      ];
      fs.writeFileSync(DATA_FILE, JSON.stringify(initialTasks, null, 2), 'utf8');
    }
    // 書き込み権限チェック
    fs.accessSync(DATA_DIR, fs.constants.R_OK | fs.constants.W_OK);
    return { ok: true, path: DATA_FILE };
  } catch (err) {
    console.error(`[STORAGE ERROR] Cannot access DATA_DIR=${DATA_DIR}: ${err.message}`);
    return { ok: false, path: DATA_FILE, error: err.message };
  }
}

const storageStatus = ensureDataStorage();

function loadTasks() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    return [];
  }
}

function saveTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2), 'utf8');
}

function getRuntimeInfo() {
  return {
    app: 'taskboard',
    version: APP_VERSION,
    env: APP_ENV,
    hostname: os.hostname(),
    uid: typeof process.getuid === 'function' ? process.getuid() : 'n/a (windows)',
    gid: typeof process.getgid === 'function' ? process.getgid() : 'n/a (windows)',
    welcomeMessage: WELCOME_MESSAGE,
    apiKeyConfigured: Boolean(API_KEY),
    dataDir: DATA_DIR,
    storageWritable: storageStatus.ok,
    healthy: isHealthy,
    ready: isReady,
    timestamp: new Date().toISOString()
  };
}

function renderHtml() {
  const info = getRuntimeInfo();
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TaskBoard | OpenShift Lab (${info.env})</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; max-width: 760px; margin: 2rem auto; padding: 0 1rem; background: #0f172a; color: #e2e8f0; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 1.25rem; margin-bottom: 1rem; }
    h1 { margin: 0 0 .5rem; font-size: 1.5rem; color: #f8fafc; }
    .badge { display: inline-block; padding: .2rem .6rem; border-radius: 999px; font-size: .8rem; font-weight: 600; background: #dc2626; color: #fff; margin-right: .4rem; }
    .badge.env { background: #2563eb; }
    .meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: .5rem; font-size: .88rem; color: #cbd5e1; margin-top: .75rem; }
    .meta code { color: #38bdf8; }
    form { display: flex; gap: .5rem; margin-bottom: 1rem; }
    input[type=text] { flex: 1; padding: .6rem .8rem; border-radius: 8px; border: 1px solid #475569; background: #0f172a; color: #f8fafc; }
    button { padding: .6rem 1rem; border-radius: 8px; border: none; background: #ef4444; color: #fff; font-weight: 600; cursor: pointer; }
    button.secondary { background: #475569; }
    ul { list-style: none; padding: 0; margin: 0; }
    li { display: flex; align-items: center; justify-content: space-between; padding: .6rem .2rem; border-bottom: 1px solid #334155; }
    li:last-child { border-bottom: none; }
    .done { text-decoration: line-through; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="card">
    <h1>TaskBoard <span class="badge">v${info.version}</span><span class="badge env">${info.env}</span></h1>
    <p>${info.welcomeMessage}</p>
    <div class="meta">
      <div>Pod (Hostname): <code>${info.hostname}</code></div>
      <div>UID / GID: <code>${info.uid} / ${info.gid}</code></div>
      <div>Data Dir: <code>${info.dataDir}</code> (${info.storageWritable ? 'OK' : 'ERROR'})</div>
      <div>Secret (API_KEY): <code>${info.apiKeyConfigured ? 'Configured' : 'Not set'}</code></div>
    </div>
  </div>

  <div class="card">
    <form id="task-form">
      <input id="task-title" type="text" placeholder="新しいタスクを入力..." required />
      <button type="submit">追加</button>
    </form>
    <ul id="task-list"><li>読み込み中...</li></ul>
  </div>

  <script>
    async function refresh() {
      const res = await fetch('/api/tasks');
      const tasks = await res.json();
      const ul = document.getElementById('task-list');
      ul.innerHTML = '';
      if (!tasks.length) {
        ul.innerHTML = '<li>タスクはまだありません</li>';
        return;
      }
      for (const t of tasks) {
        const li = document.createElement('li');
        li.innerHTML = \`
          <span class="\${t.done ? 'done' : ''}">#\${t.id} \${t.title}</span>
          <div>
            <button class="secondary" onclick="toggleTask(\${t.id})">\${t.done ? '戻す' : '完了'}</button>
            <button onclick="deleteTask(\${t.id})">削除</button>
          </div>
        \`;
        ul.appendChild(li);
      }
    }
    document.getElementById('task-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('task-title');
      if (!input.value.trim()) return;
      await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: input.value.trim() })
      });
      input.value = '';
      refresh();
    });
    async function toggleTask(id) {
      await fetch('/api/tasks/' + id + '/toggle', { method: 'POST' });
      refresh();
    }
    async function deleteTask(id) {
      await fetch('/api/tasks/' + id, { method: 'DELETE' });
      refresh();
    }
    refresh();
  </script>
</body>
</html>`;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload, null, 2));
}

function createServer() {
  return http.createServer(async (req, res) => {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/healthz') {
      if (!isHealthy) return sendJson(res, 500, { status: 'unhealthy' });
      return sendJson(res, 200, { status: 'ok' });
    }

    if (req.method === 'GET' && urlPath === '/readyz') {
      if (!isReady || !storageStatus.ok) return sendJson(res, 503, { status: 'not_ready' });
      return sendJson(res, 200, { status: 'ready' });
    }

    if (req.method === 'POST' && urlPath === '/api/simulate/unhealthy') {
      isHealthy = false;
      console.warn('[SIMULATION] App marked UNHEALTHY (LivenessProbe will fail)');
      return sendJson(res, 200, { message: 'Marked unhealthy. Liveness probe will restart this Pod.' });
    }

    if (req.method === 'POST' && urlPath === '/api/simulate/not-ready') {
      isReady = !isReady;
      console.warn(`[SIMULATION] App ready state toggled to ${isReady}`);
      return sendJson(res, 200, { ready: isReady });
    }

    if (req.method === 'GET' && urlPath === '/api/info') {
      return sendJson(res, 200, getRuntimeInfo());
    }

    if (req.method === 'GET' && urlPath === '/api/tasks') {
      return sendJson(res, 200, loadTasks());
    }

    if (req.method === 'POST' && urlPath === '/api/tasks') {
      try {
        const body = await readJsonBody(req);
        if (!body.title) return sendJson(res, 400, { error: 'title is required' });
        const tasks = loadTasks();
        const nextId = tasks.length ? Math.max(...tasks.map(t => t.id)) + 1 : 1;
        const created = { id: nextId, title: String(body.title), done: false };
        tasks.push(created);
        saveTasks(tasks);
        return sendJson(res, 201, created);
      } catch (err) {
        return sendJson(res, 400, { error: err.message });
      }
    }

    const toggleMatch = urlPath.match(/^\/api\/tasks\/(\d+)\/toggle$/);
    if (req.method === 'POST' && toggleMatch) {
      const id = parseInt(toggleMatch[1], 10);
      const tasks = loadTasks();
      const target = tasks.find(t => t.id === id);
      if (!target) return sendJson(res, 404, { error: 'not found' });
      target.done = !target.done;
      saveTasks(tasks);
      return sendJson(res, 200, target);
    }

    const deleteMatch = urlPath.match(/^\/api\/tasks\/(\d+)$/);
    if (req.method === 'DELETE' && deleteMatch) {
      const id = parseInt(deleteMatch[1], 10);
      const tasks = loadTasks();
      const filtered = tasks.filter(t => t.id !== id);
      if (filtered.length === tasks.length) return sendJson(res, 404, { error: 'not found' });
      saveTasks(filtered);
      return sendJson(res, 200, { deleted: id });
    }

    if (req.method === 'GET' && urlPath === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(renderHtml());
    }

    sendJson(res, 404, { error: 'Not Found', path: urlPath });
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[TaskBoard] v${APP_VERSION} (${APP_ENV}) listening on port ${PORT} (uid=${typeof process.getuid === 'function' ? process.getuid() : 'n/a'})`);
  });

  process.on('SIGTERM', () => {
    console.log('[TaskBoard] SIGTERM received, shutting down gracefully...');
    server.close(() => process.exit(0));
  });
}

module.exports = { createServer };
