// Builds hopper.html from hopper.json (config) + entries/*.json + template.html, and reports coverage.
//   node qa/studio/hopper/build.mjs                  validate, build, print the next cell to fill and the next plan to write
//   node qa/studio/hopper/build.mjs --have=math:2-3  list the cell's entries, every id, and the canvases a plan competes with
// Status is derived from the plans folder and plans/index.ts, never stored in an entry.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const dir = fileURLToPath(new URL('.', import.meta.url));
const app = join(dir, '../../..');
const plansDir = join(app, 'src/components/lumina/service/core/practice-studio/plans');
const libDir = join(app, 'src/components/lumina/service/core/agent-canvas/library');
const canvasHopper = join(app, 'qa/canvas/hopper/entries');
const cfg = JSON.parse(readFileSync(join(dir, 'hopper.json'), 'utf8'));
const have = (process.argv.find(a => a.startsWith('--have=')) || '').slice(7);

const REQUIRED = ['id', 'title', 'subject', 'grades', 'display', 'idea', 'objective', 'model', 'steps', 'varies', 'miss', 'help', 'simplify', 'shadow', 'size', 'added'];
const ROLES = ['setup', 'predict', 'test', 'harder'];
const GRADES = Object.values(cfg.bands).flat();
const jsonIds = d => existsSync(d) ? readdirSync(d).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)) : [];
const canvasIds = new Set([...jsonIds(libDir), ...jsonIds(join(libDir, 'pilot'))]);
const canvasSeeds = new Set();
for (const f of jsonIds(canvasHopper)) for (const e of JSON.parse(readFileSync(join(canvasHopper, f + '.json'), 'utf8'))) canvasSeeds.add(e.id);

const errors = [];
const entries = [];
const ids = new Map();
const titles = new Map();
for (const file of readdirSync(join(dir, 'entries')).filter(f => f.endsWith('.json')).sort()) {
  let list;
  try { list = JSON.parse(readFileSync(join(dir, 'entries', file), 'utf8')); }
  catch (e) { errors.push(`${file}: ${e.message}`); continue; }
  for (const e of list) {
    const bad = m => errors.push(`${file} ${e.id}: ${m}`);
    for (const k of REQUIRED) if (e[k] === undefined || e[k] === '') bad(`missing ${k}`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id || '')) bad('id must be kebab-case');
    if (ids.has(e.id)) bad(`duplicate id (also in ${ids.get(e.id)})`);
    if (canvasIds.has(e.id) || canvasSeeds.has(e.id)) bad('id is a canvas id: a plan on the same idea loses the lesson to the canvas');
    ids.set(e.id, file);
    const t = (e.title || '').toLowerCase();
    if (titles.has(t)) bad(`title repeats ${titles.get(t)}`);
    titles.set(t, e.id);
    if (!cfg.subjects[e.subject]) bad(`unknown subject ${e.subject}`);
    if (!cfg.displays[e.display]) bad(`unknown display ${e.display} (a kit display listed in hopper.json; none fits = a canvas or a new display)`);
    if (!Array.isArray(e.grades) || !e.grades.length || e.grades.some(g => !GRADES.includes(g))) bad(`grades must be from ${GRADES.join(' ')}`);
    if (!e.steps || ROLES.some(r => !e.steps[r])) bad(`steps needs ${ROLES.join(', ')}`);
    if (!Array.isArray(e.varies) || e.varies.length < 3 || e.varies.length > 5) bad('varies must list 3-5 problems');
    if (!['S', 'M', 'L'].includes(e.size)) bad('size must be S, M or L');
    entries.push(e);
  }
}

const index = existsSync(join(plansDir, 'index.ts')) ? readFileSync(join(plansDir, 'index.ts'), 'utf8') : '';
for (const e of entries) {
  e.status = index.includes(`./${e.id}.json`) ? 'registered' : existsSync(join(plansDir, `${e.id}.json`)) ? 'plan' : 'idea';
}

const bandsOf = e => Object.entries(cfg.bands).filter(([, gs]) => e.grades.some(g => gs.includes(g))).map(([b]) => b);
const cells = [];
for (const s of Object.keys(cfg.subjects)) for (const b of Object.keys(cfg.bands)) {
  cells.push({ key: `${s}:${b}`, target: cfg.target.cell, n: entries.filter(e => e.subject === s && bandsOf(e).includes(b)).length });
}

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} problem(s). hopper.html not written.`); process.exit(1); }

if (have) {
  const cell = cells.find(c => c.key === have);
  if (!cell) { console.error(`no cell ${have}. Cells: ${cells.map(c => c.key).join(' ')}`); process.exit(1); }
  const [s, b] = have.split(':');
  console.log(`${have}: ${cell.n}/${cell.target}\n\nIn the hopper for this cell:`);
  for (const e of entries.filter(e => e.subject === s && bandsOf(e).includes(b))) console.log(`  ${e.id} [${e.status}] ${e.display}: ${e.idea}`);
  console.log('\nEvery studio hopper id: ' + entries.map(e => e.id).join(' '));
  console.log('\nPlans already written:');
  for (const id of jsonIds(plansDir)) {
    const p = JSON.parse(readFileSync(join(plansDir, id + '.json'), 'utf8'));
    console.log(`  ${id} (G${p.serves?.grades?.join(',')}): ${p.serves?.objective || ''}`.slice(0, 220));
  }
  console.log(`\nCanvases a plan competes with for grades ${cfg.bands[b].join(',')} (a canvas matched to the same objective wins):`);
  for (const id of [...canvasIds].sort()) {
    if (id === 'index') continue;
    try {
      const p = existsSync(join(libDir, id + '.json')) ? join(libDir, id + '.json') : join(libDir, 'pilot', id + '.json');
      const sp = JSON.parse(readFileSync(p, 'utf8'));
      const gs = (sp.serves?.grades || []).map(String);
      if (gs.length && !gs.some(g => cfg.bands[b].includes(g))) continue;
      console.log(`  ${id} (G${gs.join(',')}): ${sp.serves?.objective || sp.title || ''}`.slice(0, 220));
    } catch { console.log(`  ${id}`); }
  }
  process.exit(0);
}

const data = { ...cfg, entries, cells, built: new Date().toISOString().slice(0, 10) };
writeFileSync(join(dir, 'hopper.html'), readFileSync(join(dir, 'template.html'), 'utf8').replace('/*HOPPER*/null', JSON.stringify(data).replace(/</g, '\\u003c')));

const next = cells.filter(c => c.n < c.target).sort((a, b) => a.n / a.target - b.n / b.target)[0];
const st = s => entries.filter(e => e.status === s).length;
console.log(`${entries.length} entries: ${st('idea')} idea, ${st('plan')} plan, ${st('registered')} registered · models used: ${[...new Set(entries.map(e => e.display))].join(' ') || 'none'}`);
console.log(`cells full: ${cells.filter(c => c.n >= c.target).length}/${cells.length}`);
// The next plan to write: smallest first, then the order entries were added.
const queue = entries.filter(e => e.status === 'idea').sort((a, b) => 'SML'.indexOf(a.size) - 'SML'.indexOf(b.size));
console.log(queue[0] ? `NEXT PLAN: ${queue[0].id} (${queue[0].subject} G${queue[0].grades.join(',')}, ${queue[0].display}, ${queue[0].size})` : 'NEXT PLAN: none');
console.log(next ? `NEXT: ${next.key} (${next.n}/${next.target})` : 'NEXT: none. Every cell is at its target: raise target.cell in hopper.json.');
