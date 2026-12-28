// The local gate: what must pass before a push. Free: no model call. The canvas step needs Chromium.
// Run by .githooks/pre-push and by hand:
//   npm run gates                 against the branch's upstream (or origin/main), including uncommitted work
//   npm run gates -- <base-ref>   against another base
//   npm run gates -- --all        every step, and every canvas spec
//   npm run gates -- --committed  canvas specs from commits only (the hook: another session's unfinished spec
//                                 in the working tree must not block a push)
// Steps: typecheck:lumina · guard and agent-kit tests · canvas-check on each changed spec (plus a sample of 12
// when the shared canvas code changed; --all for the full sweep, about 45 minutes). Nothing runs when no file under my-tutoring-app/ changed.
import { spawn, spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const all = args.includes('--all');
const committed = args.includes('--committed');
const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' });
const ok = (r) => r.status === 0;

let base = args.find(a => !a.startsWith('-'));
if (!base) {
  const up = git('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}');
  base = ok(up) ? up.stdout.trim() : 'origin/main';
}

if (!all) {
  // By hand: committed since the base, uncommitted and untracked all count, since the gates test the working tree.
  // --committed (the hook): only what the push carries.
  const changed = (committed
    ? git('diff', '--name-only', base, 'HEAD').stdout.split('\n')
    : [...git('diff', '--name-only', base).stdout.split('\n'),
       ...git('ls-files', '--others', '--exclude-standard', '--full-name', '.').stdout.split('\n')]
  ).filter(f => f.startsWith('my-tutoring-app/'));
  if (!changed.length) { console.log(`gates: nothing under my-tutoring-app/ changed since ${base}; skipped`); process.exit(0); }
  console.log(`gates: ${changed.length} file(s) under my-tutoring-app/ changed since ${base}`);
}

const steps = [
  ['typecheck:lumina', 'npm', ['run', '--silent', 'typecheck:lumina']],
  ['guard and agent-kit tests', 'npm', ['test', '--silent', '--',
    'src/components/lumina/service/agent-kit',
    'src/components/lumina/service/director/beta/tutorWiring.test.ts',
    'src/components/lumina/service/director/beta/leave.test.ts',
    'src/components/lumina/service/director/beta/next.test.ts',
    'src/components/lumina/service/director/beta/lessonPlan.test.ts',
    'src/components/lumina/components/director/useActivityNotes.test.tsx',
    'src/components/lumina/components/director/readyLines.test.ts',
    'src/components/lumina/components/live-activity/boss.test.ts',
    'src/components/lumina/service/componentMastery/registry.guard.test.ts',
    'src/components/lumina/things/pictures.guard.test.ts',
    'src/components/lumina/fileNames.guard.test.ts',
    'src/components/lumina/service/manifest/catalog/openings.guard.test.ts',
    'src/components/lumina/service/manifest/catalog/frameThenAsk.guard.test.ts']],
  ['canvas gate', process.execPath, ['scripts/canvas-ci.mjs', ...(all ? ['--all'] : [`--changed=${base}${committed ? '..HEAD' : ''}`, '--smoke=12'])]],
];

// The three steps share nothing, so they run side by side; each prints as one block when it ends.
const t0 = Date.now();
const run = ([name, cmd, cmdArgs]) => new Promise((done) => {
  const t = Date.now();
  // shell:true so npm resolves on Windows (npm.cmd); the node step passes an absolute path, quoted for spaces.
  const child = spawn(cmd === process.execPath ? `"${cmd}"` : cmd, cmdArgs, { cwd: root, shell: true });
  let out = '';
  child.stdout.on('data', d => { out += d; });
  child.stderr.on('data', d => { out += d; });
  child.on('close', (status) => {
    const secs = Math.round((Date.now() - t) / 1000);
    console.log(`
=== ${name}
${out.trimEnd()}
--- ${name}: ${status === 0 ? 'pass' : `FAIL (exit ${status})`} (${secs} s)`);
    done({ name, status });
  });
});
const results = await Promise.all(steps.map(run));
const failed = results.filter(r => r.status !== 0).map(r => r.name);
console.log(`
gates: ${steps.length - failed.length}/${steps.length} passed in ${Math.round((Date.now() - t0) / 1000)} s`);
if (failed.length) { console.log(`failed: ${failed.join(', ')}`); process.exit(1); }
