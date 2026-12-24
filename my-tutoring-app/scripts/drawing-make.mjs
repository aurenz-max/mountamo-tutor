// Draws the picture library's SVGs from their specs, with no model call. How to write one: .claude/skills/draw-picture/SKILL.md
//   node scripts/drawing-make.mjs excavator hammer     look: writes qa/drawings/previews/<id>.svg and .png (and -moving.svg)
//   node scripts/drawing-make.mjs excavator --still    only the still, which is much quicker to look at
//   node scripts/drawing-make.mjs excavator --keep     ...and puts it in the library (backend/assets/pictures-drawn)
//   node scripts/drawing-make.mjs --all --keep         every spec
//   node scripts/drawing-make.mjs --list               what is in the library, as one table
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';
import { drawLiving } from '../qa/drawings/kit/living.mjs';
import { camera, drawSvg } from '../qa/drawings/kit/svg.mjs';
import { dress, labelsOf, together } from '../qa/drawings/kit/views.mjs';

const root = resolve(import.meta.dirname, '..'), specs = resolve(root, 'qa/drawings/specs'), previews = resolve(root, 'qa/drawings/previews');
const library = resolve(root, '../backend/assets/pictures-drawn'), indexFile = resolve(library, 'index.json');
const args = process.argv.slice(2), keep = args.includes('--keep'), quick = args.includes('--still');
if (keep && quick) throw new Error('--still is for looking: a kept drawing needs its moving form too');
const readIndex = () => (existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : { pictures: [] });
let index = readIndex();

if (args.includes('--list')) {
  for (const p of index.pictures) console.log(`${p.id.padEnd(16)} ${p.kind.padEnd(9)} ${p.words.join(', ')}${p.moves ? '  (moves)' : ''}\n${' '.repeat(17)}${p.subject}`);
  process.exit(0);
}

/** Several of these scripts may keep drawings at once, so the catalog is read and written by one at a time. */
async function alone(work) {
  const lock = resolve(library, '.lock');
  for (let i = 0; ; i++) { try { mkdirSync(lock); break; } catch (e) { if (e.code !== 'EEXIST') throw e; if (i > 600) throw new Error(`${lock} is left from a run that stopped: delete it`); await new Promise(r => setTimeout(r, 100)); } }
  try { index = readIndex(); work(); } finally { rmSync(lock, { recursive: true }); }
}

/** Zipped size limits. A page may show several at once. */
const MAX_KB = { drawing: 220, moving: 720, parts: 220, inside: 220 };

/** What keeps a drawing out of the library. */
export function problems(spec, svg, form = 'drawing') {
  const out = [];
  for (const k of ['id', 'kind', 'subject', 'about']) if (typeof spec[k] !== 'string' || !spec[k].trim()) out.push(`spec.json has no ${k}`);
  for (const k of ['words', 'shows']) if (!Array.isArray(spec[k]) || !spec[k].length) out.push(`spec.json has no ${k}`);
  if (spec.lesson && spec.words?.some(w => new RegExp(`\\b${w}\\b`, 'i').test(spec.lesson.clue))) out.push('the spoken clue says the word');
  if (/<script|<image|<foreignObject|\son\w+=|(?:href|src)=(?!"#)|url\((?!#)/i.test(svg)) out.push('the SVG may hold only its own shapes: no script, picture or link');
  if (/NaN|Infinity|undefined|null/.test(svg)) out.push('a number in the SVG is broken');
  const kb = gzipSync(svg).length / 1024;
  if (kb > MAX_KB[form]) out.push(`${form}: ${Math.round(kb)} KB zipped, over ${MAX_KB[form]}: leave out small pieces`);
  return out;
}

const ids = args.includes('--all') ? readdirSync(specs) : args.filter(a => !a.startsWith('--'));
if (!ids.length) throw new Error('give spec ids, or --all');
mkdirSync(previews, { recursive: true });
let failed = 0;
for (const id of ids) {
  const t = Date.now(), spec = JSON.parse(readFileSync(resolve(specs, id, 'spec.json'), 'utf8'));
  const { build, view, motion, creature, ground = true, views } = await import(pathToFileURL(resolve(specs, id, 'model.mjs')).href);
  const model = creature ? null : build(), drawn = creature ? await drawLiving(resolve(specs, id, 'model.mjs'), quick) : drawSvg(model, camera(view), { motion: quick ? undefined : motion, ground, night: true });
  // The same machine with one colour for each part, and with its shell faded (kit/views.mjs).
  const names = Object.keys(views ?? {}).filter(way => views[way].shows), lens = names.length && camera(view);
  const [whole, ...rest] = names.length ? together([drawn, ...names.map(way => drawSvg(dress((views[way].build ?? build)(), way, views[way]), lens, { night: true }))]) : [drawn];
  // The library's own picture keeps its close frame. `frame` is the one all the views share.
  if (names.length) drawn.frame = /viewBox="([^"]+)"/.exec(whole.svg)[1];
  const ways = names.map((way, i) => [way, { ...rest[i], labels: labelsOf(views[way], lens, rest[i].svg) }]);
  for (const [way, made] of ways) { writeFileSync(resolve(previews, `${id}-${way}.svg`), made.svg); writeFileSync(resolve(previews, `${id}-${way}.png`), new Resvg(made.svg, { background: '#0b1224', fitTo: { mode: 'width', value: 1200 } }).render().asPng()); }
  const parts = [...new Set([...drawn.svg.matchAll(/<g data-part="([^"]+)"/g)].map(m => m[1]))];
  writeFileSync(resolve(previews, `${id}.svg`), drawn.svg);
  if (drawn.moving) writeFileSync(resolve(previews, `${id}-moving.svg`), drawn.moving.svg);
  // Large to look at, and small, as a card shows it, for check_drawings.py.
  for (const [end, value] of [['', 1200], ['-small', 400]]) writeFileSync(resolve(previews, `${id}${end}.png`), new Resvg(drawn.svg, { background: '#0b1224', fitTo: { mode: drawn.width > drawn.height ? 'width' : 'height', value } }).render().asPng());
  const named = { ...spec, id: spec.id === id ? id : '' }, bad = [...new Set([...problems(named, drawn.svg), ...(drawn.moving ? problems(named, drawn.moving.svg, 'moving') : []), ...ways.flatMap(([way, made]) => problems(named, made.svg, way))])];
  console.log(`${bad.length ? 'NO  ' : 'ok  '}${id}: ${model ? `${model.solids.length} pieces` : 'living'}, ${drawn.width}x${drawn.height}, ${Math.round(gzipSync(drawn.svg).length / 1024)} KB zipped${drawn.moving ? ` (moving ${Math.round(gzipSync(drawn.moving.svg).length / 1024)} KB)` : ''}, ${((Date.now() - t) / 1000).toFixed(1)} s${bad.map(b => `\n    ${b}`).join('')}`);
  if (bad.length) { failed++; continue; }
  if (!keep) continue;
  mkdirSync(library, { recursive: true });
  await alone(() => {
  const forms = {};
  for (const [form, made] of [['drawing', drawn], ['moving', drawn.moving], ...ways]) {
    if (!made) continue;
    const { svg, width, height } = made;
    const file = `${createHash('sha256').update(svg).digest('hex').slice(0, 16)}.svg`;
    writeFileSync(resolve(library, file), svg);
    forms[form] = { file, width, height, ...(made.frame ? { frame: made.frame } : {}), ...(made.labels ? { labels: made.labels } : {}) };
  }
  const { words, emoji = [], two_meanings, subject, about, kind, shows, moves, lesson } = spec, kept = `${id}-drawing`, old = index.pictures.find(p => p.id === kept);
  index.pictures = [...index.pictures.filter(p => p.id !== kept), {
    id: kept, words, emoji, ...(two_meanings ? { two_meanings } : {}), subject, ...(names.length ? { says: Object.fromEntries(['whole', ...names].map(way => [way, views[way].says])), ...(views.topics ? { topics: views.topics } : {}) } : {}), ...(lesson ? { lesson } : {}), about, kind, shows, parts, ...(drawn.moving && moves ? { moves } : {}), forms,
    ...(old?.named && old.forms.drawing.file === forms.drawing.file ? { named: old.named } : {}), source: { kind: 'drawn', spec: `my-tutoring-app/qa/drawings/specs/${id}` },
  }].sort((a, b) => (a.id < b.id ? -1 : 1));
  writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n');
  });
}
if (keep) await alone(() => {
  const used = new Set(index.pictures.flatMap(p => Object.values(p.forms).map(f => f.file)));
  for (const f of readdirSync(library)) if (f.endsWith('.svg') && !used.has(f)) rmSync(resolve(library, f));
});
process.exit(failed ? 1 : 0);
