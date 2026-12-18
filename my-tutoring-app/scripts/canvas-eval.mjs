// Canvas QA sweep (/canvas-eval). Free: no model call. Needs Chromium.
// For each canvas spec it runs the gate (scripts/canvas-check.mjs, unchanged), then probes every problem on the real
// stage (layout: overflow, small or overlapping or dim words, small touch targets, a success colour or word only the
// proof shows; shortcuts: tap every control once, random play), and records the result in a ledger keyed by a hash of
// program + spec, so an unchanged canvas is not re-run and a changed one loses its read.
//
// Usage:
//   node scripts/canvas-eval.mjs                    every spec whose hash changed since its last sweep
//   node scripts/canvas-eval.mjs --all              every spec
//   node scripts/canvas-eval.mjs --spec=a,b         these specs
//   node scripts/canvas-eval.mjs --pilot            every spec in the pilot tier
//   node scripts/canvas-eval.mjs --sheet            only rebuild the contact sheet
//   node scripts/canvas-eval.mjs --read=<id> --verdict=ready|heal|reject --notes="..."   record the agent's screenshot read
//   node scripts/canvas-eval.mjs --heal=<id> --notes="..."                               record a heal (one line per change)
//   node scripts/canvas-eval.mjs --play=<id> --problem=2 --steps='[{"do":"click","target":"#a"}]'   one play: goal, scene, boxes, screenshot
//   node scripts/canvas-eval.mjs --blind=<id> --problem=2 [--steps='[...]'] [--check]   blind play: the ask, the screen and what can be touched; never the goal, scene, proof or program. --check gives the verdict the child would get
//   node scripts/canvas-eval.mjs --blind-result=<id> --json='{"problems":[{"n":1,"solved":true,"actions":4,"wrongTries":0,"fit":"right","said":"3","alsoRight":[],"givenAway":"","note":""}],"notes":""}'   record a blind player's run (fit: easy | right | hard | too-hard). said/alsoRight/givenAway answer the said question of a problem whose --blind output has `say`; code checks said against the key the gate recorded
//   node scripts/canvas-eval.mjs --judge=<id> --verdict=ready|heal|reject --fit=right|hard|too-hard --notes="..."   record the independent judge's read
//   node scripts/canvas-eval.mjs --promote-cleared [--yes]     list (or, with --yes, promote to the library) every cleared canvas
//   add --no-gate to skip canvas-check (probes only), --runs=N for random plays per problem (default 8)
//
// Writes qa/canvas/eval/ledger.json (one row per canvas), qa/canvas/eval/runs/<id>.json (the findings) and
// qa/canvas/eval/sheet.html (every canvas's screens, findings and status, for the user to pick what to play).
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as vite from 'vite';

const arg = (name) => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const flag = (name) => process.argv.includes(`--${name}`);
const root = process.cwd();
const specsDir = resolve(root, 'qa/canvas/specs');
const evalDir = resolve(root, 'qa/canvas/eval');
const runsDir = resolve(evalDir, 'runs');
const libDir = resolve(root, 'src/components/lumina/service/core/agent-canvas/library');
mkdirSync(runsDir, { recursive: true });
const ledgerPath = resolve(evalDir, 'ledger.json');
const readLedger = () => existsSync(ledgerPath) ? JSON.parse(readFileSync(ledgerPath, 'utf8')) : {};
const ledger = readLedger();
/** Write one row onto the ledger as it is on disk now, so a sweep and a read recorded meanwhile do not overwrite each other. */
const saveRow = (id) => {
  const disk = readLedger();
  const keep = disk[id] ?? {};
  disk[id] = { ...ledger[id], ...(keep.read && !ledger[id].read ? { read: keep.read } : {}), ...(keep.heals && !ledger[id].heals ? { heals: keep.heals } : {}), ...(keep.blind && !ledger[id].blind ? { blind: keep.blind } : {}), ...(keep.judge && !ledger[id].judge ? { judge: keep.judge } : {}) };
  disk[id].status = statusOf(disk[id]);
  Object.assign(ledger, disk);
  writeFileSync(ledgerPath, JSON.stringify(Object.fromEntries(Object.entries(disk).sort()), null, 2));
};
const now = () => new Date().toISOString();
/** One TS module through vite, for a path that starts no browser. */
const importTs = async (path) => {
  const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
  try { return await vite.createServerModuleRunner(server.environments.ssr, { hmr: false }).import(path); } finally { await server.close(); }
};
/** Each problem's said key (`spoken`) as the gate recorded it from the page, in spec order; null when the gate never passed. */
const spokenKeysOf = async (id) => {
  const file = [resolve(root, 'qa/canvas', `${id}.json`), resolve(libDir, 'pilot', `${id}.json`), resolve(libDir, `${id}.json`)].find(f => existsSync(f));
  return file ? JSON.parse(readFileSync(file, 'utf8')).problems.map(p => p.spoken ?? null) : null;
};

const allIds = readdirSync(specsDir).filter(d => existsSync(resolve(specsDir, d, 'spec.json'))).sort();
// The hash is what the child meets: the program and every spec field but `serves` (USER 11-23). `serves` is lesson
// metadata (grades, subject, mechanism, summary) that never reaches the stage, so tagging a cleared canvas keeps its
// read, blind play and judge. The spec is hashed as canonical JSON, so formatting alone does not reopen a canvas.
const hashOf = (id) => {
  const { serves, ...spec } = JSON.parse(readFileSync(resolve(specsDir, id, 'spec.json'), 'utf8'));
  const program = spec.program ?? 'program.tsx';
  return createHash('sha1').update(JSON.stringify(spec)).update(readFileSync(resolve(specsDir, id, program), 'utf8')).digest('hex').slice(0, 12);
};
const tierOf = (id) => existsSync(resolve(libDir, `${id}.json`)) ? 'library' : existsSync(resolve(libDir, 'pilot', `${id}.json`)) ? 'pilot' : 'none';
const votes = () => {
  const p = process.env.CANVAS_VOTES_PATH || resolve(root, 'qa/canvas/votes.jsonl'); // the env path is for testing the hold
  if (!existsSync(p)) return {};
  const out = {};
  for (const line of readFileSync(p, 'utf8').split('\n')) { try { const v = JSON.parse(line); (out[v.canvasId] ??= []).push(v); } catch { /* blank line */ } }
  return out;
};

/** Status from the gate, the probes and the read. The read counts only for the hash it was made on. */
function statusOf(row) {
  if (!row) return 'new';
  if (row.held) return 'held';
  if (row.gate === 'fail' || row.counts?.blocking) return 'blocked';
  // A read on this hash outranks a major probe finding: the reader judged the finding (a monkey hit on a 3-zone control,
  // a world colour as the first rect) and says why in the notes. It never outranks a blocking one.
  if (row.read?.hash === row.hash) {
    if (row.read.verdict !== 'ready') return row.read.verdict === 'reject' ? 'reject' : 'heal';
    // Cleared (USER 11-22): a blind player solved every problem from the screen alone and a judge who did not write
    // the canvas read it ready and not too hard for its age, both on this hash. A fail from either sends it to heal.
    const blind = row.blind?.hash === row.hash ? row.blind : null, judge = row.judge?.hash === row.hash ? row.judge : null;
    if ((blind && !blind.pass) || (judge && (judge.verdict !== 'ready' || judge.fit === 'too-hard'))) return judge?.verdict === 'reject' ? 'reject' : 'heal';
    return blind && judge ? 'cleared' : 'ready';
  }
  if (row.counts?.major) return 'heal';
  return 'read';
}

// ── Record a read or a heal (no browser) ──
if (arg('blind-result') || arg('judge')) {
  const id = arg('blind-result') ?? arg('judge');
  const row = ledger[id];
  if (!row) throw new Error(`${id} has no sweep yet: run --spec=${id} first`);
  if (row.hash !== hashOf(id)) throw new Error(`${id} changed since its sweep: run --spec=${id} again`);
  if (arg('judge')) {
    const verdict = arg('verdict'), fit = arg('fit');
    if (!['ready', 'heal', 'reject'].includes(verdict)) throw new Error('--verdict must be ready, heal or reject');
    if (!['right', 'hard', 'too-hard'].includes(fit)) throw new Error('--fit must be right, hard or too-hard');
    row.judge = { verdict, fit, notes: arg('notes') ?? '', hash: row.hash, at: now() };
  } else {
    const r = JSON.parse(arg('json') ?? (arg('file') ? readFileSync(arg('file'), 'utf8') : '{}'));
    const problems = Array.isArray(r.problems) ? r.problems : [];
    // An explain item (`teach`, canvasPractice.ts) is said to the tutor, so a blind player cannot play it: only the
    // problems the child builds are counted.
    const built = JSON.parse(readFileSync(resolve(specsDir, id, 'spec.json'), 'utf8')).problems.filter(p => p.teach == null).length;
    if (problems.length !== built) throw new Error(`${id} has ${built} problems to play; the result has ${problems.length}`);
    // The blind answer (USER 12-18): a problem whose page reported lumina.answer has a said question. The player answered
    // it without the key; code checks that answer against the key the gate recorded, so no model call and no judge.
    const keys = await spokenKeysOf(id);
    const { blindSaidIssues } = await importTs('/src/components/lumina/service/agent-kit/canvas/canvasSpoken.ts');
    for (const p of problems) {
      const key = keys?.[Number(p.n) - 1];
      if (key) Object.assign(p, { sayCheck: blindSaidIssues(key, p) });
      else delete p.sayCheck;
    }
    if (!keys && problems.some(p => p.said != null)) console.log(`${id}: no gate record (qa/canvas/${id}.json or a tier entry) to check the said answers against: run --spec=${id}`);
    for (const p of problems) for (const issue of p.sayCheck?.issues ?? []) console.log(`problem ${p.n}: ${issue}`);
    const pass = problems.every(p => p.solved === true && p.fit !== 'too-hard' && !(p.sayCheck?.issues.length));
    row.blind = { pass, problems, notes: r.notes ?? '', hash: row.hash, at: now() };
  }
  saveRow(id); buildSheet();
  console.log(`${id}: ${ledger[id].status}`);
  process.exit(0);
}
if (flag('promote-cleared')) {
  const cleared = allIds.filter(id => ledger[id] && ledger[id].hash === hashOf(id) && statusOf(ledger[id]) === 'cleared' && tierOf(id) !== 'library');
  if (!flag('yes')) { console.log(`cleared, not in the library (${cleared.length}): ${cleared.join(', ') || 'none'}\nadd --yes to promote them`); process.exit(0); }
  for (const id of cleared) {
    const g = spawnSync(process.execPath, ['scripts/canvas-check.mjs', `--spec=${id}`, '--promote'], { cwd: root, encoding: 'utf8', timeout: 300000 });
    console.log(`${id}: ${g.status === 0 ? 'promoted' : 'NOT promoted'}`);
    if (g.status === 0) { ledger[id].tier = tierOf(id); saveRow(id); }
  }
  buildSheet();
  process.exit(0);
}
if (arg('read') || arg('heal')) {
  const id = arg('read') ?? arg('heal');
  const row = ledger[id];
  if (!row) throw new Error(`${id} has no sweep yet: run --spec=${id} first`);
  if (arg('read')) {
    const verdict = arg('verdict');
    if (!['ready', 'heal', 'reject'].includes(verdict)) throw new Error('--verdict must be ready, heal or reject');
    if (row.hash !== hashOf(id)) throw new Error(`${id} changed since its sweep: run --spec=${id} again, then read the new screenshots`);
    row.read = { verdict, notes: arg('notes') ?? '', hash: row.hash, at: now() };
  } else {
    (row.heals ??= []).push({ notes: arg('notes') ?? '', fromHash: row.hash, at: now() });
  }
  saveRow(id); buildSheet();
  console.log(`${id}: ${ledger[id].status}`);
  process.exit(0);
}
if (flag('sheet')) { buildSheet(); process.exit(0); }

// ── One ad-hoc play: try an alternative solution or aim a drag while healing ──
if (arg('play') || arg('blind')) {
  const blind = !!arg('blind');
  const id = arg('play') ?? arg('blind'), n = Number(arg('problem')) || 1;
  const spec = JSON.parse(readFileSync(resolve(specsDir, id, 'spec.json'), 'utf8'));
  const steps = arg('steps') ? JSON.parse(arg('steps')) : [];
  const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
  try {
    const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
    const { compileDisplay, MAX_SPEC_SOURCE } = await runner.import('/src/components/lumina/service/gen-display/compile.ts');
    const { displayDocument } = await runner.import('/src/components/lumina/service/gen-display/document.ts');
    const { CanvasStage } = await runner.import('/src/components/lumina/service/agent-kit/canvas/stage.ts');
    const compiled = compileDisplay(readFileSync(resolve(specsDir, id, spec.program ?? 'program.tsx'), 'utf8'), { maxSource: MAX_SPEC_SOURCE });
    if (!compiled.ok) throw new Error(compiled.errors.join('; '));
    const stage = new CanvasStage();
    try {
      const r = await stage.play(displayDocument(compiled.js, spec.problems[n - 1].params ?? {}), steps);
      const png = resolve(runsDir, `${id}-${blind ? `blind-p${n}` : 'play'}.png`);
      writeFileSync(png, r.png);
      if (blind) {
        // Only what a child has: the grade, the ask, the words on screen and what can be touched. --check is the lesson's Check.
        // A said question (lumina.answer): the player is told there is one, and the choices when the ask offers them
        // (the ask says every choice anyway). Never the answer or the misrules.
        const { readSpoken } = await runner.import('/src/components/lumina/service/agent-kit/canvas/canvasSpoken.ts');
        const spoken = readSpoken(r.rest?.answer ?? r.after.answer);
        const say = !spoken ? undefined : spoken.open ? ('use' in spoken.open ? 'a sentence' : 'any word that fits the ask') : spoken.choices?.length ? { choices: spoken.choices } : 'one number or a few words';
        console.log(JSON.stringify({ grades: spec.serves?.grades ?? spec.request?.grade, problem: n, of: spec.problems.length, ask: spec.problems[n - 1].ask, ...(say ? { say } : {}), onScreen: r.after.text.slice(0, 600), canTouch: r.boxes, stepErrors: r.stepErrors, ...(flag('check') ? { check: r.after.goal === true ? 'right' : 'not yet' } : {}) }, null, 1));
        console.log(`screenshot: ${png}`);
        process.exit(0);
      }
      console.log(JSON.stringify({ goal: r.after.goal, scene: r.after.scene, stepErrors: r.stepErrors, errors: r.after.errors, text: r.after.text.slice(0, 300), boxes: r.boxes }, null, 1));
      console.log(`screenshot: ${png}`);
    } finally { await stage.close(); }
  } finally { await server.close(); }
  process.exit(0);
}

// ── Which specs ──
let ids;
if (arg('spec')) ids = arg('spec').split(',').filter(Boolean);
else if (flag('all')) ids = allIds;
else if (flag('pilot')) ids = allIds.filter(id => tierOf(id) === 'pilot');
else ids = allIds.filter(id => ledger[id]?.hash !== hashOf(id));
for (const id of ids) if (!allIds.includes(id)) throw new Error(`no spec ${id}`);
if (!ids.length) { console.log('every spec is unchanged since its last sweep (use --all or --spec=<id>)'); buildSheet(); process.exit(0); }
console.log(`sweeping ${ids.length} canvas(es)`);

const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
let anyBlocked = false;
try {
  const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
  const { compileDisplay, MAX_SPEC_SOURCE } = await runner.import('/src/components/lumina/service/gen-display/compile.ts');
  const { displayDocument } = await runner.import('/src/components/lumina/service/gen-display/document.ts');
  const { CanvasStage } = await runner.import('/src/components/lumina/service/agent-kit/canvas/stage.ts');
  const probes = await runner.import('/src/components/lumina/service/agent-kit/canvas/canvasProbes.ts');
  const runs = Number(arg('runs')) || 8;

  for (const id of ids) {
    const t0 = Date.now();
    const hash = hashOf(id);
    const spec = JSON.parse(readFileSync(resolve(specsDir, id, 'spec.json'), 'utf8'));
    const source = readFileSync(resolve(specsDir, id, spec.program ?? 'program.tsx'), 'utf8');
    const run = { id, hash, at: now(), gate: null, gateLog: '', problems: [] };
    const band = probes.bandOf(spec.serves?.grades ?? [String(spec.request?.grade ?? '')], String(spec.request?.grade ?? ''));

    // 1. The gate, unchanged. It also refreshes the canvas's tier entry on a pass, which releases a canvas the user
    // voted down. So a canvas whose last down vote is newer than its last edit is probed but not gated: it stays held.
    const lastEdit = Math.max(...[resolve(specsDir, id, 'spec.json'), resolve(specsDir, id, spec.program ?? 'program.tsx')].map(f => statSync(f).mtimeMs));
    const downs = (votes()[id] ?? []).filter(v => v.vote === 'down').map(v => Date.parse(v.at));
    run.held = downs.length > 0 && Math.max(...downs) > lastEdit;
    if (run.held) console.log(`${id}: HELD by a down vote newer than its last edit; probing only`);
    if (!flag('no-gate') && !run.held) {
      const gate = () => spawnSync(process.execPath, ['scripts/canvas-check.mjs', `--spec=${id}`], { cwd: root, encoding: 'utf8', timeout: 300000 });
      let g = gate(), out = `${g.stdout ?? ''}${g.stderr ?? ''}`;
      // A Windows file lock on the tier index (a dev server reading it) is the host, not the canvas: try once more.
      if (g.status !== 0 && /Error: (UNKNOWN|EBUSY|EPERM)/.test(out)) { g = gate(); out = `${g.stdout ?? ''}${g.stderr ?? ''}`; }
      run.gate = g.status === 0 ? 'pass' : 'fail';
      run.gateLog = out.split('\n').filter(l => /FAIL|BLOCKED|^ - |^   - |advisory|Error/.test(l)).join('\n').slice(0, 3000);
    }

    // 2. Probes, per problem.
    const compiled = compileDisplay(source, { maxSource: MAX_SPEC_SOURCE });
    const stage = new CanvasStage();
    try {
      if (!compiled.ok) run.problems.push({ n: 0, findings: [{ severity: 'blocking', probe: 'compile', detail: compiled.errors.join('; ') }] });
      else for (let i = 0; i < spec.problems.length; i++) {
        const p = spec.problems[i], n = i + 1;
        const html = displayDocument(compiled.js, p.params ?? {});
        const inspect = probes.readLayout;
        const [rest, proof, miss] = await Promise.all([stage.play(html, [], { inspect }), stage.play(html, p.proof ?? [], { inspect }), stage.play(html, p.miss ?? [], { inspect })]);
        const findings = probes.layoutFindings(rest.inspected, proof.inspected, miss.inspected, proof.after.text, miss.after.text);
        const named = rest.boxes.map(b => b.id);
        const len = Math.max(4, Math.min(24, 2 * (p.proof ?? []).length));
        const sc = await probes.shortcuts(stage, html, rest.inspected.interactive, named, len, runs, 7 + n);
        findings.push(...probes.shortcutFindings(sc));
        findings.push(...probes.ageFitFindings(band, p, rest.inspected.interactive));
        findings.push(...probes.preschoolFindings(band, p, rest.inspected, source));
        const aim = await probes.precision(stage, html, p.proof ?? [], probes.AGE_BUDGET[band].jitter);
        findings.push(...probes.precisionFindings(aim, probes.AGE_BUDGET[band].jitter));
        run.problems.push({ n, params: p.params ?? {}, findings, shortcuts: sc, layout: { rootW: rest.inspected.rootW, rootH: rest.inspected.rootH, interactive: rest.inspected.interactive.length } });
      }
    } finally {
      await stage.close();
    }

    const all = run.problems.flatMap(p => p.findings.map(f => ({ ...f, problem: p.n })));
    const counts = { blocking: all.filter(f => f.severity === 'blocking').length, major: all.filter(f => f.severity === 'major').length, minor: all.filter(f => f.severity === 'minor').length };
    writeFileSync(resolve(runsDir, `${id}.json`), JSON.stringify(run, null, 2));
    const prev = ledger[id] ?? {};
    ledger[id] = {
      id, title: spec.title, grades: spec.serves?.grades ?? [], band, tier: tierOf(id), problems: spec.problems.length, hash, sweptAt: run.at,
      gate: run.gate ?? prev.gate ?? null, held: run.held, counts, top: all.filter(f => f.severity !== 'minor').slice(0, 6).map(f => `p${f.problem} ${f.probe}: ${f.detail}`),
      ...(prev.read ? { read: prev.read } : {}), ...(prev.heals ? { heals: prev.heals } : {}), ...(prev.blind ? { blind: prev.blind } : {}), ...(prev.judge ? { judge: prev.judge } : {}),
    };
    saveRow(id);
    if (ledger[id].status === 'blocked') anyBlocked = true;
    console.log(`${id}: ${ledger[id].status.toUpperCase()} gate=${ledger[id].gate} blocking=${counts.blocking} major=${counts.major} minor=${counts.minor} (${Math.round((Date.now() - t0) / 1000)}s)${ledger[id].top.map(t => `\n   - ${t}`).join('')}${run.gate === 'fail' ? `\n   gate:\n${run.gateLog.split('\n').map(l => `     ${l}`).join('\n')}` : ''}`);
  }
} finally {
  await server.close();
}
buildSheet();
if (anyBlocked) process.exitCode = 1;

// ── Contact sheet ──
function buildSheet() {
  const v = votes();
  const order = ['blocked', 'heal', 'read', 'ready', 'cleared', 'held', 'reject', 'new'];
  const label = { blocked: 'Blocked: gate or a blocking probe fails', heal: 'Heal: probe or read findings to fix', read: 'Probes clean: screenshots not yet read', ready: 'Author read it ready: blind play and the judge still to run', cleared: 'Cleared: solved blind and judged ready and age-fit; play only a sample', held: 'Held by your thumbs-down: heal the vote reasons, then re-sweep', reject: 'Rejected by the read', new: 'Never swept' };
  const rows = allIds.map(id => ledger[id] ? { ...ledger[id], status: ledger[id].hash === hashOf(id) ? statusOf(ledger[id]) : 'stale' } : { id, status: 'new', title: id });
  const groups = [...order, 'stale'].map(s => [s, rows.filter(r => r.status === s)]).filter(([, r]) => r.length);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const card = (r) => {
    const plays = resolve(specsDir, r.id, 'plays');
    const shots = existsSync(plays) ? readdirSync(plays).filter(f => /^\d+-(rest|proof|miss)\.png$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b) || ['rest', 'proof', 'miss'].indexOf(a.split('-')[1].replace('.png', '')) - ['rest', 'proof', 'miss'].indexOf(b.split('-')[1].replace('.png', ''))) : [];
    const vs = (v[r.id] ?? []).map(x => `${x.vote === 'up' ? '👍' : '👎'} ${esc((x.reasons ?? []).join(', '))} ${esc(x.note ?? '')}`).join('<br>');
    return `<section class="card ${r.status}"><header><h3>${esc(r.title)} <code>${esc(r.id)}</code></h3><span class="pill">${esc(r.status)}</span><span class="meta">${esc(r.tier ?? '')} · grades ${esc((r.grades ?? []).join(', '))} · ${r.problems ?? '?'} problems · gate ${esc(r.gate ?? '-')}${r.counts ? ` · ${r.counts.blocking}/${r.counts.major}/${r.counts.minor} b/M/m` : ''}</span></header>
${r.top?.length ? `<ul class="find">${r.top.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${r.read ? `<p class="read"><b>read ${esc(r.read.verdict)}</b> ${esc(r.read.notes)}</p>` : ''}${r.blind ? `<p class="read"><b>blind ${r.blind.pass ? 'pass' : 'fail'}</b> ${r.blind.problems.map(p => `p${p.n} ${p.solved ? 'solved' : 'stuck'} in ${p.actions} (${esc(p.fit)})${p.sayCheck ? ` said ${esc(p.said ?? '-')} (${esc(p.sayCheck.verdict)})${p.sayCheck.issues.length ? ': ' + esc(p.sayCheck.issues.join('; ')) : ''}` : ''}${p.note ? ' ' + esc(p.note) : ''}`).join(' · ')} ${esc(r.blind.notes)}</p>` : ''}${r.judge ? `<p class="read"><b>judge ${esc(r.judge.verdict)}, fit ${esc(r.judge.fit)}</b> ${esc(r.judge.notes)}</p>` : ''}${r.heals?.length ? `<p class="heal"><b>heals</b> ${r.heals.map(h => esc(h.notes)).join(' · ')}</p>` : ''}${vs ? `<p class="votes">${vs}</p>` : ''}
<div class="shots">${shots.map(f => `<figure><a href="../specs/${r.id}/plays/${f}" target="_blank"><img loading="lazy" src="../specs/${r.id}/plays/${f}"></a><figcaption>${f.replace('.png', '')}</figcaption></figure>`).join('')}</div></section>`;
  };
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Canvas QA sheet</title>
<style>:root{--bg:#0b1020;--card:#151c2f;--line:#2a3550;--text:#e2e8f0;--muted:#94a3b8}body{margin:0;padding:16px;background:var(--bg);color:var(--text);font:14px/1.45 system-ui,sans-serif}h1{font-size:20px}h2{font-size:16px;margin:28px 0 8px;color:var(--muted)}
.card{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--line);border-radius:10px;padding:12px;margin:10px 0}.card.blocked{border-left-color:#fb7185}.card.heal{border-left-color:#fbbf24}.card.read{border-left-color:#818cf8}.card.ready{border-left-color:#22d3ee}.card.cleared{border-left-color:#34d399}.card.stale{border-left-color:#94a3b8}
header{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}h3{margin:0;font-size:15px}code{color:var(--muted);font-size:12px}.pill{font-size:12px;padding:1px 8px;border-radius:99px;border:1px solid var(--line)}.meta{color:var(--muted);font-size:12px}
.find{margin:8px 0;padding-left:18px;color:#fcd34d;font-size:13px}.read,.heal,.votes{margin:6px 0;font-size:13px;color:var(--muted)}.shots{display:flex;gap:8px;overflow-x:auto;padding-top:8px}figure{margin:0;flex:0 0 auto}img{width:220px;border:1px solid var(--line);border-radius:6px;display:block}figcaption{font-size:11px;color:var(--muted);text-align:center}
nav a{color:var(--muted);margin-right:12px}</style>
<h1>Canvas QA sheet</h1><p class="meta">Built ${esc(now())} by scripts/canvas-eval.mjs. ${rows.length} specs. Play a Ready canvas from the dev panel "Canvas (agent)" saved list.</p>
<nav>${groups.map(([s, r]) => `<a href="#${s}">${esc(s)} (${r.length})</a>`).join('')}</nav>
${groups.map(([s, r]) => `<h2 id="${s}">${esc(label[s] ?? 'Changed since its sweep')} (${r.length})</h2>${r.map(card).join('\n')}`).join('\n')}`;
  writeFileSync(resolve(evalDir, 'sheet.html'), html);
  const tally = Object.fromEntries(groups.map(([s, r]) => [s, r.length]));
  console.log(`sheet: ${resolve(evalDir, 'sheet.html')} ${JSON.stringify(tally)}`);
}
