// Runs the canvas gate (scripts/canvas-check.mjs, unchanged) over many specs and exits 1 if any fails.
// Free: no model call. Needs Chromium. Used by .github/workflows/lumina-gates.yml and runnable by hand.
//
// Usage (from my-tutoring-app/):
//   node scripts/canvas-ci.mjs <id> [<id> ...]            these specs
//   node scripts/canvas-ci.mjs --all                      every spec folder
//   node scripts/canvas-ci.mjs --changed=<base>..<head>   specs whose files changed in that range; every spec when
//                                                         the shared canvas code changed (SHARED below)
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const specsDir = resolve(root, 'qa/canvas/specs');
const SPEC = /qa\/canvas\/specs\/([^/]+)\//;
// A change here can break a canvas that did not change itself.
const SHARED = [
  'src/components/lumina/service/agent-kit/canvas/',
  'src/components/lumina/service/core/agent-canvas/',
  'scripts/canvas-check.mjs',
];
const allIds = () => readdirSync(specsDir, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort();
const git = (...a) => spawnSync('git', a, { encoding: 'utf8' });

const args = process.argv.slice(2);
const range = args.find(a => a.startsWith('--changed='))?.slice('--changed='.length);
let ids;
let why = '';
if (args.includes('--all')) { ids = allIds(); why = 'every spec (--all)'; }
else if (range) {
  let [base, head = 'HEAD'] = range.split(/\.{2,3}/);
  // A first push to a branch reports an all-zero base; compare with the previous commit instead.
  if (!base || /^0+$/.test(base) || git('rev-parse', '--verify', '--quiet', `${base}^{commit}`).status !== 0) base = `${head}~1`;
  const diff = git('diff', '--name-only', base, head);
  if (diff.status !== 0) { console.error(`git diff ${base} ${head} failed:\n${diff.stderr}`); process.exit(2); }
  const files = diff.stdout.split('\n').filter(Boolean);
  const shared = files.filter(f => SHARED.some(s => f.includes(s)));
  if (shared.length) { ids = allIds(); why = `every spec: shared canvas code changed (${shared[0]}${shared.length > 1 ? `, +${shared.length - 1}` : ''})`; }
  else {
    ids = [...new Set(files.map(f => f.match(SPEC)?.[1]).filter(Boolean))].filter(id => existsSync(resolve(specsDir, id))).sort();
    why = `specs changed in ${base}..${head}`;
  }
} else { ids = args.filter(a => !a.startsWith('-')); why = 'named specs'; }

console.log(`canvas gate: ${ids.length} spec(s), ${why}`);
if (!ids.length) process.exit(0);

const failed = [];
const t0 = Date.now();
for (const id of ids) {
  if (!existsSync(resolve(specsDir, id, 'spec.json'))) {
    failed.push(id); console.log(`FAIL ${id}: no spec.json in this checkout (is it committed?)`); continue;
  }
  const r = spawnSync(process.execPath, ['scripts/canvas-check.mjs', `--spec=${id}`], { cwd: root, encoding: 'utf8' });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  if (r.status === 0) { console.log(`pass ${id}`); continue; }
  failed.push(id);
  console.log(`FAIL ${id} (exit ${r.status})\n${out.trim().split('\n').slice(-25).join('\n')}\n`);
}
console.log(`\n${ids.length - failed.length}/${ids.length} passed in ${Math.round((Date.now() - t0) / 1000)} s`);
if (failed.length) { console.log(`failed: ${failed.join(', ')}`); process.exit(1); }
