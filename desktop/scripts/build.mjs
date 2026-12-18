/**
 * Builds the Windows installer: Next server + Python backend + node.exe into src-tauri/payload, then `tauri build`.
 *   node scripts/build.mjs             everything
 *   node scripts/build.mjs --install   then install it over the current one and start it
 *   node scripts/build.mjs --skip-web --skip-backend   reuse that part of the last build
 *   node scripts/build.mjs --web-only  stop after the frontend
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';
import { backend, desktop, parseEnv, repo, web } from './paths.mjs';

const has = flag => process.argv.includes(flag);
const payload = join(desktop, 'src-tauri', 'payload');
const work = join(desktop, '.build');
const API = '127.0.0.1:34180'; // API_PORT in src-tauri/src/main.rs

function run(what, file, args, opts = {}) {
  console.log(`\n== ${what}`);
  const r = spawnSync(file, args, { stdio: 'inherit', ...opts, env: { ...process.env, ...opts.env } });
  if (r.status !== 0) { console.error(`${what} failed (${r.error?.message ?? `exit ${r.status}`})`); process.exit(1); }
}
const fresh = dir => { rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); };

function buildWeb() {
  // `next build` writes the desktop distDir into tsconfig.json; put the file back.
  const tsconfig = join(web, 'tsconfig.json');
  const before = readFileSync(tsconfig);
  try {
    run('Next build', process.execPath, [join(web, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build'], {
      cwd: web,
      env: {
        LUMINA_DESKTOP: '1', NEXT_TELEMETRY_DISABLED: '1',
        NEXT_PUBLIC_API_BASE_URL: `http://${API}`, NEXT_PUBLIC_BACKEND_URL: `http://${API}`, NEXT_PUBLIC_WS_URL: `ws://${API}`,
      },
    });
  } finally { writeFileSync(tsconfig, before); }
}

function stageWeb() {
  const dist = join(web, '.next-desktop');
  const out = join(payload, 'web');
  fresh(out);
  // Next copies .env files and whatever server code might read (qa/, logs/) into standalone. The app needs neither.
  const from = join(dist, 'standalone');
  for (const name of readdirSync(from)) {
    if (name.startsWith('.env') || ['qa', 'logs', 'data', 'src', 'scripts'].includes(name)) continue;
    cpSync(join(from, name), join(out, name), { recursive: true });
  }
  cpSync(join(dist, 'static'), join(out, '.next-desktop', 'static'), { recursive: true });
  cpSync(join(web, 'public'), join(out, 'public'), { recursive: true });
  // Read or imported by path at run time, so Next's file trace can miss them.
  for (const path of ['katex/dist/katex.min.js', 'react/umd', 'react-dom/umd', 'playwright-core', '@resvg']) {
    cpSync(join(web, 'node_modules', path), join(out, 'node_modules', path), { recursive: true });
  }
}

function buildBackend() {
  const python = join(backend, 'venv', 'Scripts', 'python.exe');
  // PyInstaller lives in desktop/.tools, so the dev venv is not changed. --no-deps: its own setuptools and packaging
  // would shadow the venv's, and the frozen backend then fails on pkg_resources.
  const tools = join(desktop, '.tools', 'pyinstaller');
  if (!existsSync(join(tools, 'PyInstaller'))) run('Install PyInstaller', python, ['-m', 'pip', 'install', '--no-deps', '--target', tools,
    'pyinstaller', 'pyinstaller-hooks-contrib', 'altgraph', 'pefile', 'pywin32-ctypes']);
  run('Backend build', python, ['-m', 'PyInstaller', '--noconfirm', '--log-level', 'WARN',
    '--distpath', join(work, 'dist'), '--workpath', join(work, 'pyinstaller'), join(desktop, 'backend', 'lumina-backend.spec')],
  // Run from the backend: importing app modules reads its .env.
  { cwd: backend, env: { PYTHONPATH: [tools, backend].join(delimiter) } });
  const out = join(payload, 'lumina-backend');
  rmSync(out, { recursive: true, force: true });
  cpSync(join(work, 'dist', 'lumina-backend'), out, { recursive: true });
}

/** Stops the build if a key from the dev settings ended up in the bundle. */
function checkNoSecrets() {
  const secrets = new Map();
  for (const file of [join(backend, '.env'), join(web, '.env.local')]) {
    for (const [key, value] of Object.entries(parseEnv(readFileSync(file, 'utf8')))) {
      // The Firebase web key is public: every page of the web build carries it.
      if (/KEY|SECRET|CONNECTION_STRING|TOKEN/i.test(key) && !/^NEXT_PUBLIC_|FIREBASE_WEB_API_KEY/.test(key) && value.length >= 16) secrets.set(value, key);
    }
  }
  const publicKey = parseEnv(readFileSync(join(web, '.env.local'), 'utf8')).NEXT_PUBLIC_FIREBASE_API_KEY;
  secrets.delete(publicKey);
  const bad = [];
  const walk = dir => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, e.name);
      if (e.isDirectory()) { walk(path); continue; }
      if (/^\.env|service-account|firebase-admin\.json|google-credentials/.test(e.name)) bad.push(path);
      if (statSync(path).size > 60e6) continue;
      const body = readFileSync(path);
      for (const [value, key] of secrets) if (body.includes(value)) bad.push(`${path} (${key})`);
    }
  };
  walk(payload);
  if (bad.length) { console.error(`\nKeys found in the bundle, build stopped:\n${bad.join('\n')}`); process.exit(1); }
  console.log(`\n== No keys in the bundle (${secrets.size} checked)`);
}

mkdirSync(payload, { recursive: true });
if (!has('--skip-web')) buildWeb();
stageWeb();
if (has('--web-only')) process.exit(0);
if (!has('--skip-backend')) buildBackend();
cpSync(process.execPath, join(payload, 'node.exe'));
checkNoSecrets();

// 0.1.<commit count>, so a rebuild of newer code is a newer version.
const count = spawnSync('git', ['rev-list', '--count', 'HEAD'], { cwd: repo, encoding: 'utf8' }).stdout.trim();
const version = `0.1.${count}`;
const cli = join(desktop, 'node_modules', '@tauri-apps', 'cli', 'tauri.js');
if (!existsSync(cli)) run('Install the Tauri command line tool', 'npm install --no-audit --no-fund', [], { cwd: desktop, shell: true });
run(`Installer ${version}`, process.execPath, [cli, 'build', '--config', JSON.stringify({ version })], {
  cwd: desktop, env: { PATH: [join(homedir(), '.cargo', 'bin'), process.env.PATH].join(delimiter) },
});
const installer = join(desktop, 'src-tauri', 'target', 'release', 'bundle', 'nsis', `Lumina_${version}_x64-setup.exe`);
console.log(`\nInstaller: ${installer} (${Math.round(statSync(installer).size / 1e6)} MB)`);

if (has('--install')) {
  run('Install', installer, ['/P']); // a progress bar, no questions
  // Started by Explorer, so closing this terminal does not close the app. Explorer's exit code means nothing.
  spawnSync('explorer.exe', [join(process.env.LOCALAPPDATA, 'Lumina', 'lumina.exe')]);
}
