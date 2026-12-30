// Try the lesson's canvas finder (`practiceCandidates`) the way /curriculum-design-review samples curriculum:
//   known: kindergarten subskills a canvas was built for (design-review panels and coverage audits); does the finder
//          return that canvas?
//   sample: kindergarten subskills drawn with a fixed seed, one per skill; what does it offer?
// Each subskill is one lesson of one objective. Times every finder run. Calls the `fast` model (metered); --dry calls none.
//
// Usage: node scripts/canvas-finder-sample.mjs [--sample=20] [--seed=1229] [--no-known] [--ids=A,B] [--dry] [--out=qa/canvas/gaps]
// --ids runs only these subskills (known ones still report a hit or miss).
process.env.LUMINA_HOME_SERVER ??= 'yes';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import * as vite from 'vite';

if (!process.env.OPENAI_API_KEY && existsSync('.env.local')) {
  const match = readFileSync('.env.local', 'utf8').match(/^OPENAI_API_KEY=(.*)$/m);
  if (match) process.env.OPENAI_API_KEY = match[1].trim().replace(/^["']|["']$/g, '');
}
const arg = (n) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=').slice(1).join('=');
const dry = process.argv.includes('--dry');
const root = process.cwd();
const out = resolve(arg('out') ?? 'qa/canvas/gaps');
const K = JSON.parse(readFileSync(resolve(root, 'qa/curriculum-coverage/k-subskills.json'), 'utf8'));

// Known pairs: a canvas built (and checked) for this subskill.
const known = new Map([['MEAS001-04-D', ['which-is-heavier']], ['SCI001-01-F', ['no-touch']], ['SCI003-02-A', ['rock-table']], ['SCI004-02-D', ['tool-table']]]);
for (const f of ['math-k', 'social-studies-k']) {
  for (const c of JSON.parse(readFileSync(resolve(root, `qa/curriculum-coverage/${f}/audit.json`), 'utf8')).canvases ?? []) {
    const id = String(c.canvas).split(' ')[0];
    if (!existsSync(resolve(root, 'qa/canvas/specs', id))) continue;
    for (const s of c.subskillIds ?? []) if (K[s]) known.set(s, [...(known.get(s) ?? []), id]);
  }
}

// Seeded sample: one subskill from each of N skills, never a known one.
let seed = Number(arg('seed') ?? 1229);
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const skillOf = (id) => (id.startsWith('LANGUAGE_ARTS-') ? id.split('-').slice(0, 3).join('-') : id.split('-').slice(0, 2).join('-'));
const bySkill = new Map();
for (const id of Object.keys(K).sort()) if (!known.has(id)) bySkill.set(skillOf(id), [...(bySkill.get(skillOf(id)) ?? []), id]);
const skills = [...bySkill.keys()];
const sample = [];
for (let n = Number(arg('sample') ?? 20); n > 0 && skills.length; n--) {
  const s = skills.splice(Math.floor(rand() * skills.length), 1)[0];
  const ids = bySkill.get(s);
  sample.push(ids[Math.floor(rand() * ids.length)]);
}
const only = (arg('ids') ?? '').split(',').filter(Boolean);
const all = [...(process.argv.includes('--no-known') ? [] : [...known.keys()].map(id => ({ id, set: 'known', expect: known.get(id) }))), ...sample.map(id => ({ id, set: 'sample' }))];
const cases = only.length ? only.map(id => all.find(c => c.id === id) ?? { id, set: 'sample' }) : all;

const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
try {
  const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
  const { practiceCandidates } = await runner.import('/src/components/lumina/service/core/agent-canvas/canvasCandidates.ts');
  const { ai } = await runner.import('/src/components/lumina/service/aiClient.ts');
  if (dry) ai.models.generateContent = async () => ({ text: '{"matches":[]}' });
  const rows = [];
  // Two lessons at a time, as two children would.
  const work = [...cases];
  const lane = async () => {
    for (let c = work.shift(); c; c = work.shift()) {
      const t0 = Date.now();
      const offers = (await practiceCandidates({ topic: K[c.id], gradeLevel: 'kindergarten', objectives: [{ id: c.id, text: K[c.id], grade: 'K' }], several: true })).canvases;
      const ms = Date.now() - t0;
      const got = offers.map(o => ({ id: o.entry.id, title: o.entry.title, grades: o.entry.grades, voted: !o.pilot, summary: o.entry.summary }));
      rows.push({ ...c, text: K[c.id], ms, got, hit: c.expect ? c.expect.some(e => got.some(g => g.id === e)) : undefined });
    }
  };
  await Promise.all([lane(), lane()]);
  const known_ = rows.filter(r => r.set === 'known');
  const ms = rows.map(r => r.ms).sort((a, b) => a - b);
  const pct = (p) => ms[Math.min(ms.length - 1, Math.floor(p * ms.length))];
  console.log(`known: ${known_.filter(r => r.hit).length} of ${known_.length} found their canvas`);
  console.log(`time per lesson: median ${pct(0.5)} ms, slowest ${ms.at(-1)} ms`);
  mkdirSync(out, { recursive: true });
  writeFileSync(resolve(out, `finder-sample${dry ? '-dry' : ''}.json`), JSON.stringify({ ranAt: new Date().toISOString(), seed: Number(arg('seed') ?? 1229), rows }, null, 1));
} finally {
  await server.close();
}
