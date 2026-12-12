// Real distiller on fictional evidence for one registry scope: does it pick the named
// misconception the evidence shows, and leave the id out when none fits?
// Expected ids are fixed in scripts/misconception-registry-cases/<scope>.mjs before any model call.
// No account, no store write. Run from my-tutoring-app: node scripts/misconception-registry-probe.mjs [scope] (default math-g1)
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const nextEnv = await import('@next/env');
(nextEnv.loadEnvConfig ?? nextEnv.default.loadEnvConfig)(ROOT);
const vite = await import(pathToFileURL(join(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await vite.createServer({ configFile: false, root: ROOT, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  resolve: { alias: { '@': resolve(ROOT, 'src'), 'server-only': resolve(ROOT, 'vitest.stubs/server-only.ts') } } });
const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
const { distillMisconception } = await runner.import('/src/components/lumina/evaluation/diagnosis/distillMisconception.ts');

const scope = process.argv[2] ?? 'math-g1';
const { CASES, subject, grade } = await import(pathToFileURL(join(ROOT, 'scripts/misconception-registry-cases', `${scope}.mjs`)).href);

let failed = 0;
for (const [subskillId, want, evidence] of CASES) {
  const r = await distillMisconception(evidence, { score: 0, success: false, gradeLevel: grade, subject, subskillId });
  const got = r.abstain ? null : r.misconceptionId ?? null;
  const ok = got === want;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${subskillId} want ${want ?? '(no id)'} got ${got ?? '(no id)'} | ${r.abstain ? `abstained: ${r.reason}` : r.misconceptionText}`);
}
await server.close();
console.log(failed ? `${failed} of ${CASES.length} failed` : `all ${CASES.length} as expected`);
process.exit(failed ? 1 : 0);
