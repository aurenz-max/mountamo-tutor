// Runs the canvas gate (scripts/canvas-check.mjs --verify: plays every problem, writes no tier file, and fails a
// spec whose tier entry is missing or stale) over many specs and exits 1 if any fails.
// Free: no model call. Needs Chromium. Used by scripts/gates.mjs (the pre-push gate) and runnable by hand.
//
// Usage (from my-tutoring-app/):
//   node scripts/canvas-ci.mjs <id> [<id> ...]            these specs
//   node scripts/canvas-ci.mjs --all                      every spec folder
//   node scripts/canvas-ci.mjs --changed=<base>..<head>   specs whose files changed in that range; every spec when
//                                                         the shared canvas code changed (SHARED below)
//   add --jobs=N to run N specs side by side (default: half the cores, at most 6)
//   add --smoke=N to --changed: when shared code changed, check the changed specs plus an even sample of N
import { spawn, spawnSync } from 'node:child_process';
import { cpus } from 'node:os';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const specsDir = resolve(root, 'qa/canvas/specs');
const PROGRAM = /qa\/canvas\/programs\/([^/]+\.tsx)$/;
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
const smoke = Number(args.find(a => a.startsWith('--smoke='))?.slice('--smoke='.length)) || 0;
let ids;
let why = '';
if (args.includes('--all')) { ids = allIds(); why = 'every spec (--all)'; }
else if (range) {
  // "<base>..<head>" compares two commits. "<base>" alone compares with the working tree, untracked files included.
  const tree = !/\.{2,3}/.test(range);
  let [base, head = 'HEAD'] = range.split(/\.{2,3}/);
  // A first push to a branch reports an all-zero base; compare with the previous commit instead.
  if (!base || /^0+$/.test(base) || git('rev-parse', '--verify', '--quiet', `${base}^{commit}`).status !== 0) base = `${head}~1`;
  const diff = tree ? git('diff', '--name-only', base) : git('diff', '--name-only', base, head);
  if (diff.status !== 0) { console.error(`git diff ${base} ${tree ? '(working tree)' : head} failed:\n${diff.stderr}`); process.exit(2); }
  const files = diff.stdout.split('\n').filter(Boolean);
  if (tree) { files.push(...git('ls-files', '--others', '--exclude-standard', '--full-name', '.').stdout.split('\n').filter(Boolean)); head = 'working tree'; }
  const shared = files.filter(f => SHARED.some(s => f.includes(s)));
  // A small-step family shares one program (qa/canvas/programs/<name>.tsx): a change to it changes every spec that names it.
  const programs = files.map(f => f.match(PROGRAM)?.[1]).filter(Boolean);
  const users = programs.length ? allIds().filter(id => { const f = resolve(specsDir, id, 'spec.json'); return existsSync(f) && programs.some(p => readFileSync(f, 'utf8').includes(`programs/${p}`)); }) : [];
  const touched = [...new Set([...files.map(f => f.match(SPEC)?.[1]).filter(Boolean), ...users])].filter(id => existsSync(resolve(specsDir, id))).sort();
  const sharedWhy = `shared canvas code changed (${shared[0]}${shared.length > 1 ? `, +${shared.length - 1}` : ''})`;
  if (shared.length && smoke) {
    // A full sweep is about 45 minutes; before a push, play the changed specs plus an even sample of the rest.
    const every = allIds(); const step = Math.max(1, Math.floor(every.length / smoke));
    ids = [...new Set([...touched, ...every.filter((_, i) => i % step === 0).slice(0, smoke)])].sort();
    why = `changed specs plus a sample of ${smoke}: ${sharedWhy}. Full sweep: node scripts/canvas-ci.mjs --all`;
  }
  else if (shared.length) { ids = allIds(); why = `every spec: ${sharedWhy}`; }
  else { ids = touched; why = `specs changed in ${base}..${head}`; }
} else { ids = args.filter(a => !a.startsWith('-')); why = 'named specs'; }

console.log(`canvas gate: ${ids.length} spec(s), ${why}`);
if (!ids.length) process.exit(0);

const jobs = Math.max(1, Number(args.find(a => a.startsWith('--jobs='))?.slice('--jobs='.length)) || Math.min(6, Math.floor(cpus().length / 2) || 1));
const check = (id) => new Promise((done) => {
  if (!existsSync(resolve(specsDir, id, 'spec.json'))) return done({ id, status: 1, out: 'no spec.json in this checkout (is it committed?)' });
  const child = spawn(process.execPath, ['scripts/canvas-check.mjs', `--spec=${id}`, '--verify'], { cwd: root });
  let out = '';
  child.stdout.on('data', d => { out += d; });
  child.stderr.on('data', d => { out += d; });
  child.on('close', status => done({ id, status, out }));
});

const t0 = Date.now();
const queue = [...ids];
let firstFails = [];
// Each spec is its own process (Vite + Chromium), so they run side by side.
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
  for (let id = queue.shift(); id; id = queue.shift()) {
    const r = await check(id);
    if (r.status === 0) console.log(`pass ${id}`); else firstFails.push(r);
  }
}));
// --verify writes no tier file, so side-by-side runs share nothing but the CPU. A failure is still played again
// alone before it counts, so a timing miss under load is not reported as a broken canvas.
const failed = [];
for (const first of firstFails.sort((a, b) => a.id.localeCompare(b.id))) {
  const r = jobs > 1 && existsSync(resolve(specsDir, first.id, 'spec.json')) ? await check(first.id) : first;
  if (r.status === 0) { console.log(`pass ${first.id} (alone, after a failure beside others)`); continue; }
  failed.push(first.id);
  const NL = String.fromCharCode(10);
  console.log(`FAIL ${first.id} (exit ${r.status})${NL}${r.out.trim().split(NL).slice(-25).join(NL)}${NL}`);
}
console.log(`
${ids.length - failed.length}/${ids.length} passed in ${Math.round((Date.now() - t0) / 1000)} s (${jobs} at a time)`);
if (failed.length) { console.log(`failed: ${failed.join(', ')}`); process.exit(1); }
