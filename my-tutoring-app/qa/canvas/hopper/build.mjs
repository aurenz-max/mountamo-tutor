// Builds hopper.html from hopper.json (config) + entries/*.json + template.html, and reports coverage.
//   node qa/canvas/hopper/build.mjs                    validate, build, print the next cell to fill
//   node qa/canvas/hopper/build.mjs --have=science:2-3 list what exists for a curriculum cell (subject:band)
//   node qa/canvas/hopper/build.mjs --have=dinosaurs   list what exists for an interest topic
//   node qa/canvas/hopper/build.mjs --demand=math-k     list the audited subskills of a scope that no entry covers
//   node qa/canvas/hopper/build.mjs --demand=math-k:30  the same, 30 families instead of 12
// Demand joins entries (covers) to the audits in qa/curriculum-coverage/*/audit.json. It is a QA record: nothing
// here is read when a lesson is served.
// Status is derived from the spec folders and the library, never stored in an entry.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { loadDemand, auditedFor, printScope } from '../../curriculum-coverage/demand.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const canvasDir = join(dir, '..');
const libDir = join(dir, '../../../src/components/lumina/service/core/agent-canvas/library');
const cfg = JSON.parse(readFileSync(join(dir, 'hopper.json'), 'utf8'));
const have = (process.argv.find(a => a.startsWith('--have=')) || '').slice(7);
const want = (process.argv.find(a => a.startsWith('--demand=')) || '').slice(9);
// Entries added from this date must say which audited subskills they cover, where an audit exists for their scope.
const COVERS_FROM = '2026-11-28';

const REQUIRED = ['id', 'title', 'lane', 'subject', 'grades', 'modality', 'idea', 'hands', 'draws', 'ladder', 'miss', 'goal', 'nearest', 'size'];
const GRADES = Object.values(cfg.bands).flat();
const errors = [];
const entries = [];
const ids = new Map();
const titles = new Map();

for (const file of readdirSync(join(dir, 'entries')).filter(f => f.endsWith('.json')).sort()) {
  let list;
  try { list = JSON.parse(readFileSync(join(dir, 'entries', file), 'utf8')); }
  catch (e) { errors.push(`${file}: ${e.message}`); continue; }
  for (const e of list) {
    const at = `${file} ${e.id}`;
    const bad = m => errors.push(`${at}: ${m}`);
    for (const k of REQUIRED) if (e[k] === undefined || e[k] === '') bad(`missing ${k}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id || '')) bad('id must be kebab-case');
    if (ids.has(e.id)) bad(`duplicate id (also in ${ids.get(e.id)})`);
    ids.set(e.id, file);
    const t = (e.title || '').toLowerCase();
    if (titles.has(t)) bad(`title repeats ${titles.get(t)}`);
    titles.set(t, e.id);
    if (!cfg.subjects[e.subject]) bad(`unknown subject ${e.subject}`);
    if (!cfg.modalities[e.modality]) bad(`unknown modality ${e.modality} (add it to hopper.json first)`);
    if (!['curriculum', 'interest'].includes(e.lane)) bad(`unknown lane ${e.lane}`);
    if (e.lane === 'interest') {
      if (!cfg.topics[e.topic]) bad(`unknown topic ${e.topic} (add it to hopper.json first)`);
      if (!e.hook) bad('an interest entry needs hook: the question a child would ask');
    }
    if (!Array.isArray(e.grades) || !e.grades.length || e.grades.some(g => !GRADES.includes(g))) bad(`grades must be from ${GRADES.join(' ')}`);
    if (!Array.isArray(e.ladder) || e.ladder.length < 3 || e.ladder.length > 5) bad('ladder must have 3-5 problems');
    if (!['S', 'M', 'L'].includes(e.size)) bad('size must be S, M or L');
    // A preschool entry names its shared interaction pattern and what the world does on a wrong move.
    if ((e.grades || []).includes('PK')) {
      if (!cfg.patterns[e.pattern]) bad(`a PK entry needs pattern: one of ${Object.keys(cfg.patterns).join(' ')}`);
      if (!e.react) bad('a PK entry needs react: what the world does on a wrong move');
      if (!e.skill) bad('a PK entry needs skill');
    }
    // An Apply practice entry: the child uses a rule they were already taught, in a case the screen does not label.
    if (e.bloom !== undefined) {
      if (e.bloom !== 'apply') bad("bloom must be 'apply' (the only level marked so far)");
      if (!e.knows) bad('an apply entry needs knows: the rule the child was already taught and uses here');
      if (Array.isArray(e.ladder) && e.ladder.length < 4) bad('an apply entry needs a ladder of 4-5 problems (practice is the point)');
    }
    if (e.sketch !== undefined) {
      const s = e.sketch;
      if (!/^<svg[^>]*viewBox=["']0 0 240 160["']/.test(s) || !/<\/svg>$/.test(s)) bad("sketch must be one <svg viewBox='0 0 240 160'>...</svg>");
      if (s.length > 2500) bad(`sketch is ${s.length} chars (limit 2500)`);
      if (/<script|foreignObject|href|<image|<style|\son\w+=|url\(/i.test(s)) bad('sketch may hold shapes and text only');
    } else if (e.added && e.added >= '2026-11-22') bad('missing sketch');
    entries.push(e);
  }
}

// Status from what exists on disk.
const specIds = existsSync(join(canvasDir, 'specs')) ? readdirSync(join(canvasDir, 'specs')) : [];
const has = (d, id) => existsSync(join(d, `${id}.json`));
for (const e of entries) {
  e.status = has(libDir, e.id) ? 'library'
    : has(join(libDir, 'pilot'), e.id) ? 'pilot'
    : has(canvasDir, e.id) ? 'checked'
    : specIds.includes(e.id) ? 'spec' : 'idea';
}

// Demand: every audited subskill and what covers it. not-canvas.json holds the families the sandbox cannot hold.
const notCanvasFile = join(dir, 'not-canvas.json');
const notFit = existsSync(notCanvasFile) ? JSON.parse(readFileSync(notCanvasFile, 'utf8')) : {};
const statusOfId = id => has(libDir, id) ? 'library' : has(join(libDir, 'pilot'), id) ? 'pilot' : has(canvasDir, id) ? 'checked' : specIds.includes(id) ? 'spec' : 'idea';
// Built canvases that are not hopper entries say what they cover in canvas-covers.json ({ "<spec id>": [tokens] }).
const builtCoversFile = join(dir, 'canvas-covers.json');
const builtCovers = existsSync(builtCoversFile) ? JSON.parse(readFileSync(builtCoversFile, 'utf8')) : {};
for (const id of Object.keys(builtCovers)) {
  if (!specIds.includes(id)) errors.push(`canvas-covers.json: ${id} has no spec folder`);
  if (ids.has(id)) errors.push(`canvas-covers.json: ${id} is a hopper entry; put covers on the entry`);
}
const demand = loadDemand({ entries: entries.concat(Object.entries(builtCovers).map(([id, covers]) => ({ id, covers }))), builtIds: specIds, statusOf: statusOfId, notFit, subjects: Object.keys(cfg.subjects) });
errors.push(...demand.errors);
for (const e of entries) {
  if (e.lane !== 'curriculum' || e.covers !== undefined || !e.added || e.added < COVERS_FROM) continue;
  const scopes = auditedFor(demand, e);
  if (scopes.length) errors.push(`${e.id}: missing covers (audited: ${scopes.join(', ')}). Use [] when no audited subskill asks for it`);
}

// Coverage: a curriculum entry counts in every band its grades touch; an interest entry counts in its topic.
const bandsOf = e => Object.entries(cfg.bands).filter(([, gs]) => e.grades.some(g => gs.includes(g))).map(([b]) => b);
const cells = [];
for (const s of Object.keys(cfg.subjects)) for (const b of Object.keys(cfg.bands)) {
  const inCell = entries.filter(e => e.lane === 'curriculum' && e.subject === s && bandsOf(e).includes(b));
  cells.push({ kind: 'curriculum', key: `${s}:${b}`, target: cfg.target.cell, n: inCell.length, apply: inCell.filter(e => e.bloom === 'apply').length });
}
for (const t of Object.keys(cfg.topics)) {
  cells.push({ kind: 'interest', key: t, target: cfg.topics[t].target || cfg.target.topic, n: entries.filter(e => e.lane === 'interest' && e.topic === t).length });
}

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} problem(s). hopper.html not written.`); process.exit(1); }

if (have) {
  const cell = cells.find(c => c.key === have);
  if (!cell) { console.error(`no cell ${have}. Cells: ${cells.map(c => c.key).join(' ')}`); process.exit(1); }
  const [s, b] = have.split(':');
  const inCell = entries.filter(e => cell.kind === 'interest' ? e.lane === 'interest' && e.topic === have
    : e.lane === 'curriculum' && e.subject === s && bandsOf(e).includes(b));
  console.log(`${have}: ${cell.n}/${cell.target}\n\nIn the hopper for this cell:`);
  for (const e of inCell) console.log(`  ${e.id} [${e.status}] ${e.title}: ${e.idea}`);
  console.log('\nEvery hopper id and title (an id or title may not repeat):');
  console.log('  ' + entries.map(e => e.id).join(' '));
  console.log('\nBuilt canvases not in the hopper (do not re-propose the same idea; a different idea on the topic is fine):');
  for (const id of specIds.filter(i => !ids.has(i))) {
    try {
      const sp = JSON.parse(readFileSync(join(canvasDir, 'specs', id, 'spec.json'), 'utf8'));
      console.log(`  ${id}: ${sp.title || ''}${sp.serves ? ` (G${sp.serves.grades.join(',')})` : ''}${sp.request?.topic ? ` · ${sp.request.topic}` : ''}`);
    } catch { console.log(`  ${id}`); }
  }
  process.exit(0);
}

if (want) {
  const [name, n] = want.split(':');
  const sc = demand.scopes.find(s => s.scope === name);
  if (!sc) { console.error(`no audit for ${name}. Audited: ${demand.scopes.map(s => s.scope).join(' ')}. Run /curriculum-lumina-audit first.`); process.exit(1); }
  printScope(sc, Number(n) || 12);
  process.exit(0);
}

const data = { ...cfg, entries, cells, demand: demand.scopes, unaudited: demand.unaudited, built: new Date().toISOString().slice(0, 10) };
const json = JSON.stringify(data).replace(/</g, '\\u003c');
writeFileSync(join(dir, 'hopper.html'), readFileSync(join(dir, 'template.html'), 'utf8').replace('/*HOPPER*/null', json));

// Next cell: the lane with the lower fill, then its emptiest cell (listed order breaks ties).
const fill = k => { const cs = cells.filter(c => c.kind === k); return cs.reduce((a, c) => a + Math.min(c.n, c.target), 0) / cs.reduce((a, c) => a + c.target, 0); };
const kind = fill('interest') < fill('curriculum') ? 'interest' : 'curriculum';
// Bands in cfg.deferBands (no published curriculum yet) are filled only after every other cell of the lane.
const late = c => (cfg.deferBands || []).some(d => c.key.endsWith(':' + d)) ? 1 : 0;
const open = cells.filter(c => c.kind === kind && c.n < c.target).sort((a, b) => late(a) - late(b) || a.n / a.target - b.n / b.target);
const anyOpen = cells.filter(c => c.n < c.target).sort((a, b) => a.n / a.target - b.n / b.target);
const next = open[0] || anyOpen[0];
const count = k => entries.filter(e => e.lane === k).length;
console.log(`${entries.length} entries (${count('curriculum')} curriculum, ${count('interest')} interest), ${entries.filter(e => e.status !== 'idea').length} past idea, ${entries.filter(e => !e.sketch).length} without a sketch`);
console.log(`cells full: ${cells.filter(c => c.n >= c.target).length}/${cells.length}`);
// Apply practice has its own target per curriculum cell (cfg.target.apply), in cfg.applyOrder's subject order.
const applyOpen = cells.filter(c => c.kind === 'curriculum' && !late(c) && c.apply < (cfg.target.apply || 0))
  .sort((a, b) => (cfg.applyOrder || []).indexOf(a.key.split(':')[0]) - (cfg.applyOrder || []).indexOf(b.key.split(':')[0]));
console.log(`apply practice: ${entries.filter(e => e.bloom === 'apply').length} entries; ${applyOpen[0] ? `NEXT APPLY: ${applyOpen[0].key} (${applyOpen[0].apply}/${cfg.target.apply})` : 'every curriculum cell is at its apply target'}`);
console.log(next ? `NEXT:${next.key} (${next.kind}, ${next.n}/${next.target})` : 'NEXT: none. Every cell is at its target: add topics or raise target in hopper.json.');
const pk = entries.filter(e => e.grades.includes('PK'));
console.log(`preschool: ${pk.length} entries; ${Object.keys(cfg.patterns).map(p => `${p} ${pk.filter(e => e.pattern === p).length}`).join(', ')}`);
// Demand: audited subskills with nothing in the hopper. This outranks cell counts for the curriculum lane.
for (const sc of demand.scopes) console.log(`demand ${sc.scope}: ${sc.total} subskills · ${sc.totals.built} built · ${sc.totals.entry} entry only · ${sc.totals.notfit} not a canvas · ${sc.totals.open} open (${sc.untaught} below level 2)`);
console.log(`no audit (not counted): ${demand.unaudited.join(' ') || 'none'}`);
console.log(demand.next ? `NEXT DEMAND:${demand.next}` : 'NEXT DEMAND: none. Every audited subskill has an entry, a canvas or a reason.');
