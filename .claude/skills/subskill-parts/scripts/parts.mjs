// Batches, checks and saves subskill breakdowns for /subskill-parts. No network, no model call.
//   node parts.mjs draw  --input=a.json[,b.json] --n=44|all --agents=4 --seed=7 --out=<run> [--unit=words]
//   node parts.mjs check --dir=<run>
//   node parts.mjs save  --dir=<run>
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

const here = import.meta.dirname;
const store = process.env.SUBSKILL_PARTS_FILE ?? resolve(here, '../../../../my-tutoring-app/qa/subskill-parts/parts.json');
const guide = readFileSync(resolve(here, '../references/guide.md'), 'utf8');
const args = Object.fromEntries(process.argv.slice(3).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=')]; }));
const read = f => JSON.parse(readFileSync(f, 'utf8'));
const write = (f, v) => writeFileSync(f, JSON.stringify(v, null, 1) + '\n');
const stop = why => { console.error(why); process.exit(1); };
const saved = () => (existsSync(store) ? read(store) : []);
const shared = new Set([...guide.split('## Shared names')[1].split('## Examples')[0].matchAll(/`([^`]+)`/g)].map(m => m[1]).filter(n => n !== 'borrows'));

/** A published curriculum response, or a plain list, as [{subject, id, unit, skill, text}]. */
function rows(doc) {
  if (Array.isArray(doc)) return doc;
  if (!Array.isArray(doc.curriculum)) stop('input: expected a list, or a response with `curriculum`');
  return doc.curriculum.flatMap(u => u.skills.flatMap(s => s.subskills.map(x => ({
    subject: doc.subject ?? u.subject, id: x.id, unit: u.title, skill: s.description, text: x.description }))));
}

/** The same seed draws the same subskills. */
function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function draw() {
  if (!args.input || !args.out || !args.n) stop('draw needs --input, --n and --out');
  const agents = Number(args.agents ?? 1), seed = Number(args.seed ?? 1);
  if (!(agents >= 1 && agents <= 4)) stop('--agents is 1 to 4');
  mkdirSync(args.out, { recursive: true });
  if (readdirSync(args.out).some(f => /^(batch|out)\d+\.json$/.test(f))) stop(`${args.out} already holds a run: use a new folder`);
  const have = new Set(saved().map(x => x.id)), unit = args.unit?.toLowerCase();
  const all = args.input.split(',').flatMap(f => rows(read(f)));
  for (const x of all) if (!x.id || !x.text?.trim()) stop(`a subskill has no id or no text: ${JSON.stringify(x).slice(0, 120)}`);
  const pool = [...new Map(all.map(x => [x.id, x])).values()].filter(x => !have.has(x.id) && (!unit || x.unit?.toLowerCase().includes(unit)))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const next = random(seed);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const n = args.n === 'all' ? pool.length : Number(args.n);
  if (!(n >= agents)) stop(`nothing to draw: ${pool.length} subskills are left`);
  const picked = pool.slice(0, n), batches = Array.from({ length: agents }, (_, i) => picked.filter((_, k) => k % agents === i));
  // The second pass over a subskill comes from the next batch, so no agent sees that it is one.
  const twice = agents > 1 ? batches.map((_, i) => batches[(i + 1) % agents][i % batches[(i + 1) % agents].length]) : [];
  batches.forEach((b, i) => write(join(args.out, `batch${i + 1}.json`), twice[i] ? [...b, twice[i]] : b));
  console.log(`${picked.length} of ${pool.length} subskills in ${agents} batch(es), seed ${seed}${twice.length ? `; done twice: ${twice.length}` : ''}`);
  if (picked.length / agents > 14) console.log('More than 14 a batch: draw fewer, or run again for the rest.');
}

const KEYS = ['id', 'shape', 'parts', 'borrows', 'mix_ups', 'check', 'evidence', 'fit', 'problem', 'note'];
const words = v => Array.isArray(v) && v.every(x => typeof x === 'string' && x.trim());

function faults(e) {
  const out = [], whole = e.shape === 'whole';
  for (const k of KEYS) if (!(k in e)) out.push(`no ${k}`);
  for (const k of Object.keys(e)) if (![...KEYS, 'review'].includes(k)) out.push(`unknown key ${k}`);
  if (out.length) return out;
  if (!['items', 'cases', 'steps', 'whole'].includes(e.shape)) out.push(`shape ${e.shape}`);
  if (!['tap', 'say', 'watch'].includes(e.evidence)) out.push(`evidence ${e.evidence}`);
  if (!['clean', 'partly', 'no'].includes(e.fit) || (e.fit === 'no') !== whole) out.push(`fit ${e.fit} on ${e.shape}`);
  if (!words(e.parts) || !words(e.borrows)) return [...out, 'parts and borrows are lists of words'];
  if (new Set(e.parts).size !== e.parts.length) out.push('a part twice');
  if (whole ? e.parts.length > 0 : e.parts.length < 2) out.push(`${e.parts.length} parts on ${e.shape}`);
  if (e.shape !== 'items' && e.parts.length > 8) out.push('more than 8 parts');
  if (whole ? e.check !== null : !e.parts.includes(e.check?.part) || !e.check?.problem) out.push('check does not name one of the parts');
  if (whole && !e.note) out.push('whole, but no note for a grown-up');
  if (!Array.isArray(e.mix_ups) || e.mix_ups.length > 3 || e.mix_ups.some(m => !m?.see || !m?.means)) out.push('mix_ups');
  return out;
}

function load() {
  if (!args.dir) stop('--dir is missing');
  const batches = readdirSync(args.dir).filter(f => /^batch\d+\.json$/.test(f)).sort();
  if (!batches.length) stop(`no batches in ${args.dir}`);
  const all = [], bad = [];
  for (const f of batches) {
    const from = read(join(args.dir, f)), file = join(args.dir, f.replace('batch', 'out'));
    if (!existsSync(file)) { bad.push(`${file} is missing`); continue; }
    let out;
    try { out = read(file); } catch (e) { bad.push(`${file}: ${e.message}`); continue; }
    if (!Array.isArray(out) || out.length !== from.length || out.some((e, i) => e?.id !== from[i].id)) { bad.push(`${file}: the ids are not the batch's, in order`); continue; }
    out.forEach((e, i) => { for (const why of faults(e)) bad.push(`${file} ${from[i].text.slice(0, 60)}: ${why}`); all.push({ ...e, subject: from[i].subject, text: from[i].text, file }); });
  }
  const by = Map.groupBy(all, e => e.id);
  return { all, bad, by, unknown: all.flatMap(e => (e.borrows ?? []).filter(b => !shared.has(b)).map(b => [b, e.text.slice(0, 60)])) };
}

function check() {
  const { all, bad, by, unknown } = load();
  if (bad.length) stop(`${bad.length} fault(s):\n  ${bad.join('\n  ')}`);
  const once = [...by.values()].map(v => v[0]), count = k => Object.entries(Object.groupBy(once, e => e[k])).map(([v, l]) => `${v} ${l.length}`).join(', ');
  console.log(`${once.length} subskills. Shape: ${count('shape')}. Fit: ${count('fit')}. Evidence: ${count('evidence')}.`);
  const pairs = [...by.values()].filter(v => v.length > 1);
  if (pairs.length) console.log('\nDone twice:');
  for (const v of pairs) { console.log(`  ${v[0].text.slice(0, 90)}`); for (const e of v) console.log(`    ${e.shape}: ${e.parts.join(' | ') || '(none)'}`); }
  if (unknown.length) console.log('\nShared names not in the guide:\n' + unknown.map(([b, t]) => `  ${b}   (${t})`).join('\n'));
  const left = all.filter(e => !['kept', 'changed'].includes(e.review)).length;
  console.log(left ? `\n${left} entries not reviewed.` : '\nEvery entry is reviewed.');
}

function save() {
  const { all, bad, by, unknown } = load(), why = [...bad];
  for (const e of all) if (!['kept', 'changed'].includes(e.review)) why.push(`not reviewed: ${e.text.slice(0, 80)}`);
  const answer = ({ file: _f, review: _r, ...e }) => e;
  for (const v of by.values()) if (v.some(e => !isDeepStrictEqual(answer(e), answer(v[0])))) why.push(`two different answers: ${v[0].text.slice(0, 80)}`);
  for (const [b, t] of unknown) why.push(`shared name not in the guide: ${b} (${t})`);
  if (why.length) stop(`Not saved:\n  ${why.join('\n  ')}`);
  const fresh = [...by.values()].map(v => { const { file: _f, subject, id, text, ...e } = v.find(x => x.review === 'changed') ?? v[0]; return { subject, id, text, ...e }; });
  const ids = new Set(fresh.map(e => e.id)), kept = saved().filter(e => !ids.has(e.id));
  write(store, [...kept, ...fresh]);
  console.log(`Saved ${fresh.length}; ${kept.length + fresh.length} in all. ${fresh.filter(e => e.review === 'changed').length} were changed in review.`);
}

({ draw, check, save })[process.argv[2]]?.() ?? (['draw', 'check', 'save'].includes(process.argv[2]) || stop('draw, check or save'));
