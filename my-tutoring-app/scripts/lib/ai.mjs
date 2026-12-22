// The app's own AI client for a script: OpenAI, priced into the day's ledger and under the same cap (service/spend/spendMeter.ts).
//   import { ai, Type, ThinkingLevel } from './lib/ai.mjs';
// Needs OPENAI_API_KEY in the environment or .env.local. Scripts send made-up content, never a real child's.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as vite from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
process.env.LUMINA_HOME_SERVER ??= 'yes';
const envFile = join(root, '.env.local');
if (!process.env.OPENAI_API_KEY && existsSync(envFile)) {
  const line = readFileSync(envFile, 'utf8').match(/^OPENAI_API_KEY=(.*)$/m);
  if (line) process.env.OPENAI_API_KEY = line[1].trim().replace(/^["']|["']$/g, '');
}
const server = await vite.createServer({ root, configFile: false, appType: 'custom', logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
export const { ai } = await runner.import('/src/components/lumina/service/geminiClient.ts');
export const { Type, ThinkingLevel } = await runner.import('/src/components/lumina/service/aiProvider/aiTypes.ts');
// Both files are loaded whole by now, so the server is no longer needed.
await server.close();
