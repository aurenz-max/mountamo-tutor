// Draws the picture library's SVGs from their specs, with no model call. How to write one: .claude/skills/draw-picture/SKILL.md
//   node scripts/drawing-make.mjs excavator hammer     look: writes qa/drawings/previews/<id>.svg and .png (and -moving.svg)
//   node scripts/drawing-make.mjs excavator --still    only the still, which is much quicker to look at
//   node scripts/drawing-make.mjs excavator --keep     ...and puts it in the library (backend/assets/pictures-drawn)
//   node scripts/drawing-make.mjs excavator --views    only its parts and inside views, over the drawing the library has; with --keep too
//   node scripts/drawing-make.mjs --all --keep         every spec
//   node scripts/drawing-make.mjs --list               what is in the library, as one table
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';
import { filmed } from '../qa/drawings/kit/film.mjs';
import { drawLiving, room } from '../qa/drawings/kit/living.mjs';
import { inFrame, livingViews } from '../qa/drawings/kit/living-views.mjs';
import { camera, drawSvg } from '../qa/drawings/kit/svg.mjs';
import { nameSize, nameView, tracedAreas } from '../qa/drawings/kit/names.mjs';
import { heavy } from '../qa/drawings/kit/weight.mjs';
import { dress, labelsOf, pointAt, together } from '../qa/drawings/kit/views.mjs';

const root = resolve(import.meta.dirname, '..'), specs = resolve(root, 'qa/drawings/specs'), previews = resolve(root, 'qa/drawings/previews');
const library = resolve(root, '../backend/assets/pictures-drawn'), indexFile = resolve(library, 'index.json');
const args = process.argv.slice(2), keep = args.includes('--keep'), quick = args.includes('--still'), only = args.includes('--views');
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
const MAX_KB = { drawing: 220, moving: 720, parts: 220, inside: 220, insideMoving: 720 };

/** What keeps a drawing out of the library. */
export function problems(spec, svg, form = 'drawing') {
  const out = [];
  for (const k of ['id', 'kind', 'subject', 'about']) if (typeof spec[k] !== 'string' || !spec[k].trim()) out.push(`spec.json has no ${k}`);
  for (const k of ['words', 'shows']) if (!Array.isArray(spec[k]) || !spec[k].length) out.push(`spec.json has no ${k}`);
  if (spec.lesson && spec.words?.some(w => new RegExp(`\\b${w}\\b`, 'i').test(spec.lesson.clue))) out.push('the spoken clue says the word');
  if (/<script|<image|<foreignObject|\son\w+=|(?:href|src)=(?!"#)|url\((?!#)/i.test(svg)) out.push('the SVG may hold only its own shapes: no script, picture or link');
  if (/NaN|Infinity|undefined|null/.test(svg)) out.push('a number in the SVG is broken');
  const kb = gzipSync(svg).length / 1024;
  if (/moving/i.test(form)) out.push(...heavy(svg).map(h => `${form}: ${h}: it would slow the whole page down`));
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
  const kept0 = only && index.pictures.find(p => p.id === `${id}-drawing`);
  if (only && !kept0) throw new Error(`${id} is not in the library yet: keep it without --views first`);
  const stored = kept0 && { ...kept0.forms.drawing, svg: readFileSync(resolve(library, kept0.forms.drawing.file), 'utf8') }, pose = creature && [creature.build(creature.still ?? 0)];
  const model = creature ? null : build(), drawn = stored ? { ...stored, ...(creature ? { box: room(pose, camera(creature.view)) } : {}) } : creature ? await drawLiving(resolve(specs, id, 'model.mjs'), quick) : drawSvg(model, camera(view), { motion: quick ? undefined : motion, ground, night: true });
  // The same machine with one colour for each part, and with its shell faded (kit/views.mjs).
  const names = Object.keys(views ?? {}).filter(way => views[way].shows), lens = names.length && (creature ? inFrame(creature, drawn.box) : camera(view)), living = names.length && creature ? livingViews(creature, views, drawn, quick) : null;
  if (stored && drawn.box && (drawn.box[2] !== drawn.width || drawn.box[3] !== drawn.height)) throw new Error(`${id}: its drawing in the library is older than its model: keep it without --views first`);
  const shows = {}, solid = (way) => { const m = dress((views[way].build ?? build)(), way, views[way]); shows[way] = pointAt(m, way, views[way].shows, lens); const film = quick ? undefined : views[way].motion; return drawSvg(m, lens, { night: true, motion: film && { ...film, build: (t) => dress(film.build(t), way, { ...views[way], shows: shows[way] }) } }); };
  const [whole, ...rest] = living ? [drawn, ...names.map(way => { shows[way] = living[way].shows; return living[way]; })] : names.length ? together([drawn, ...names.map(solid)]) : [drawn];
  // The library's own picture keeps its close frame. `frame` is the one all the views share.
  if (names.length) drawn.frame = /viewBox="([^"]+)"/.exec(whole.svg)[1];
  const ways = names.map((way, i) => [way, { ...rest[i], labels: labelsOf({ shows: shows[way] }, lens, rest[i]) }]);
  for (const [way, made] of ways) {
    const chose = (name) => { const p = views[way].shows.find(q => q.name === name); return { at: living || p.at, put: p.put }; };
    const shot = (k) => new Resvg(made.svg, { background: '#0b1224', fitTo: nameSize(made, k) }).render();
    made.labels = nameView(shot(1), made.labels, chose);
    if (made.labels.some(l => !l.area)) made.labels = tracedAreas(shot(3), made.labels, /viewBox="([^"]+)"/.exec(made.svg)[1].split(' ').map(Number));
  }
  const seen = ways.find(([way, made]) => way === 'inside' && made.moving)?.[1].moving, works = seen && { ...seen, travels: views.inside.motion.travels };
  if (works) writeFileSync(resolve(previews, `${id}-inside-moving.svg`), works.svg);
  for (const [way, made] of ways) { writeFileSync(resolve(previews, `${id}-${way}.svg`), made.svg); writeFileSync(resolve(previews, `${id}-${way}.png`), new Resvg(made.svg, { background: '#0b1224', fitTo: { mode: 'width', value: 1200 } }).render().asPng()); }
  const parts = [...new Set([...drawn.svg.matchAll(/<g data-part="([^"]+)"/g)].map(m => m[1]))];
  writeFileSync(resolve(previews, `${id}.svg`), drawn.svg);
  if (drawn.moving) writeFileSync(resolve(previews, `${id}-moving.svg`), drawn.moving.svg);
  // One that is too heavy to draw afresh all the time is filmed. A living one counts in numbers of its own, so it has to be made lighter.
  if (drawn.moving && !creature && heavy(drawn.moving.svg).length) { drawn.moving = { ...await filmed(drawn.moving.svg, motion.seconds), film: true }; writeFileSync(resolve(previews, `${id}-moving.webp`), drawn.moving.data); }
  // Large to look at, and small, as a card shows it, for check_drawings.py.
  for (const [end, value] of [['', 1200], ['-small', 400]]) writeFileSync(resolve(previews, `${id}${end}.png`), new Resvg(drawn.svg, { background: '#0b1224', fitTo: { mode: drawn.width > drawn.height ? 'width' : 'height', value } }).render().asPng());
  const named = { ...spec, id: spec.id === id ? id : '' }, bad = [...new Set([...problems(named, drawn.svg), ...(drawn.moving?.svg ? problems(named, drawn.moving.svg, 'moving') : []), ...(works ? problems(named, works.svg, 'insideMoving') : []), ...ways.flatMap(([way, made]) => problems(named, made.svg, way))])];
  console.log(`${bad.length ? 'NO  ' : 'ok  '}${id}: ${model ? `${model.solids.length} pieces` : 'living'}, ${drawn.width}x${drawn.height}, ${Math.round(gzipSync(drawn.svg).length / 1024)} KB zipped${drawn.moving ? ` (${drawn.moving.film ? 'filmed' : 'moving'} ${Math.round((drawn.moving.data ?? gzipSync(drawn.moving.svg)).length / 1024)} KB)` : ''}, ${((Date.now() - t) / 1000).toFixed(1)} s${bad.map(b => `\n    ${b}`).join('')}`);
  if (bad.length) { failed++; continue; }
  if (!keep) continue;
  mkdirSync(library, { recursive: true });
  await alone(() => {
  const forms = {};
  for (const [form, made] of [['drawing', drawn], ['moving', drawn.moving], ...ways, ['insideMoving', works]]) {
    if (!made) { if (only && form === 'moving' && kept0.forms.moving) forms.moving = kept0.forms.moving; continue; }
    if (only && form === 'drawing') { const { svg, box, ...same } = made; forms.drawing = same; continue; }
    const { svg, data, width, height, box } = made;
    const file = `${createHash('sha256').update(data ?? svg).digest('hex').slice(0, 16)}.${data ? 'webp' : 'svg'}`;
    writeFileSync(resolve(library, file), data ?? svg);
    forms[form] = { file, width, height, ...(data ? { box } : {}), ...(made.frame ? { frame: made.frame } : {}), ...(made.labels ? { labels: made.labels } : {}), ...(made.travels ? { travels: true } : {}) };
  }
  const { words, emoji = [], two_meanings, subject, about, kind, shows, moves, calm, lesson } = spec, kept = `${id}-drawing`, old = index.pictures.find(p => p.id === kept);
  index.pictures = [...index.pictures.filter(p => p.id !== kept), {
    id: kept, words, emoji, ...(two_meanings ? { two_meanings } : {}), subject, ...(names.length ? { says: Object.fromEntries(['whole', ...names].map(way => [way, views[way].says])), ...(views.topics ? { topics: views.topics } : {}) } : {}), ...(lesson ? { lesson } : {}), about, kind, shows, parts, ...(forms.moving && moves ? { moves } : {}), ...(forms.moving && calm ? { calm } : {}), forms,
    ...(old?.named && old.forms.drawing.file === forms.drawing.file ? { named: old.named } : {}), source: { kind: 'drawn', spec: `my-tutoring-app/qa/drawings/specs/${id}` },
  }].sort((a, b) => (a.id < b.id ? -1 : 1));
  writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n');
  });
}
if (keep) await alone(() => {
  const used = new Set(index.pictures.flatMap(p => Object.values(p.forms).map(f => f.file)));
  for (const f of readdirSync(library)) if (/\.(svg|webp)$/.test(f) && !used.has(f)) rmSync(resolve(library, f));
});
process.exit(failed ? 1 : 0);
