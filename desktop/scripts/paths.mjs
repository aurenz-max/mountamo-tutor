import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const desktop = dirname(dirname(fileURLToPath(import.meta.url)));
export const repo = dirname(desktop);
export const web = join(repo, 'my-tutoring-app');
export const backend = join(repo, 'backend');
/** Where the installed app reads its settings (Tauri's app_config_dir for `identifier`). */
export const config = join(process.env.APPDATA, 'com.lumina.desktop');

/** KEY -> value of a dotenv file. */
export function parseEnv(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^(['"])(.*)\1.*$/, '$2');
  }
  return out;
}
