/**
 * Creates the app's settings folder (%APPDATA%\com.lumina.desktop) from this checkout's dev settings: backend/.env, the
 * credential files it names, and the server-side keys of my-tutoring-app/.env.local. Existing files are kept unless
 * `--force` is given. Never prints a value.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { backend, config, parseEnv, web } from './paths.mjs';

const force = process.argv.includes('--force');
function put(file, write) {
  if (existsSync(file) && !force) return console.log(`kept     ${file}`);
  mkdirSync(dirname(file), { recursive: true });
  write(file);
  console.log(`written  ${file}`);
}

const env = readFileSync(join(backend, '.env'), 'utf8');
const values = parseEnv(env);
put(join(config, 'backend', '.env'), f => writeFileSync(f, env));
for (const key of ['GOOGLE_APPLICATION_CREDENTIALS', 'FIREBASE_ADMIN_CREDENTIALS_PATH']) {
  const path = values[key];
  // An absolute path keeps working from the app; a relative one is resolved against the settings folder.
  if (path && resolve(backend, path) !== resolve(path)) put(join(config, 'backend', path), f => cpSync(join(backend, path), f));
}

// NEXT_PUBLIC_* is built into the pages, and the app sets its own backend address.
const server = readFileSync(join(web, '.env.local'), 'utf8').split(/\r?\n/)
  .filter(l => !/^\s*(#\s*)?(NEXT_PUBLIC_|LUMINA_BACKEND_URL)/.test(l)).join('\n');
// The canvas screen lists the canvases of this checkout, so new ones show up without a rebuild.
const canvases = `LUMINA_CANVAS_DIR="${join(web, 'qa', 'canvas').replaceAll('\\', '/')}"`;
put(join(config, 'frontend.env'), f => writeFileSync(f, `${server}\n${canvases}\n`));

const displays = join(web, 'data', 'gen-display');
if (existsSync(displays)) put(join(config, 'data', 'gen-display'), f => cpSync(displays, f, { recursive: true }));
