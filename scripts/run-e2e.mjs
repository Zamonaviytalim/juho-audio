import { spawn, spawnSync } from 'node:child_process';
import { createConnection } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const node = process.execPath;
const vite = join(root, 'node_modules', 'vite', 'bin', 'vite.js');
const playwright = join(root, 'node_modules', '@playwright', 'test', 'cli.js');
const port = Number(process.env.E2E_PORT ?? 4173);
const baseURL = `http://127.0.0.1:${port}`;

function isReady() {
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(500);
    socket.on('connect', () => { socket.destroy(); resolve(true); });
    socket.on('error', () => resolve(false));
    socket.on('timeout', () => { socket.destroy(); resolve(false); });
  });
}

async function waitForServer() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await isReady()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('E2E test serveri ishga tushmadi.');
}

if (await isReady()) {
  console.error(`${port}-port band. Uni bo‘shatib, testni qayta ishga tushiring.`);
  process.exit(1);
}

const server = spawn(node, [vite, '--mode', 'e2e', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
  cwd: root,
  stdio: 'ignore',
  windowsHide: true,
});

let exitCode = 1;
try {
  await waitForServer();
  const result = spawnSync(node, [playwright, 'test'], {
    cwd: root,
    env: { ...process.env, E2E_BASE_URL: baseURL },
    stdio: 'inherit',
    windowsHide: true,
  });
  exitCode = result.status ?? 1;
} finally {
  if (process.platform === 'win32' && server.pid) {
    spawnSync('taskkill', ['/pid', String(server.pid), '/t', '/f'], { stdio: 'ignore', windowsHide: true });
  } else {
    server.kill('SIGTERM');
  }
}

process.exit(exitCode);
