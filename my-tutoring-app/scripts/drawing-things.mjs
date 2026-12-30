// Makes the light copy of every library drawing that activities show in place of an emoji: trimmed to the thing, no
// floor shadow, WebP. Free, no model call. Needs Chromium (LUMINA_CHROME_PATH), as canvas-check does.
//   node scripts/drawing-things.mjs            makes what is missing or changed, and rewrites the list
//   node scripts/drawing-things.mjs dog cat    makes these again
// Writes public/things/<id>-<hash>.webp and the list in src/components/lumina/things/. Run it after drawing-make.mjs --keep.
//
// Two lists, until every painted daylight place is redrawn at night: things-night.json holds the drawings as they are now,
// and things.json the daylight copies that activities in those places still show. A daylight copy can't be made any more, so
// this keeps the ones there are, and a new drawing gets its night copy in both.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const root = resolve(import.meta.dirname, '..'), library = resolve(root, '../backend/assets/pictures-drawn');
const out = resolve(root, 'public/things'), lists = resolve(root, 'src/components/lumina/things'), listFile = resolve(lists, 'things-night.json'), dayFile = resolve(lists, 'things.json');
/** Longest side in pixels: twice the largest size an activity shows a thing at. */
const SIDE = 400;
/** These fill a whole activity. */
const LARGE = { 'child-with-hands': 1200 };
const QUALITY = 0.86;
/** Bump when the way copies are made changes, so all are made again. */
const RECIPE = 1;
/** Emoji that two drawings list: the one a child would call it by. */
const FIRST = { '👜': 'bag', '🧱': 'brick', '🎀': 'bow', '🍞': 'bread', '🐎': 'horse', '🍓': 'strawberry', '🪀': 'yo-yo', '🍳': 'fried-egg', '🥣': 'cereal',
  // One of the thing, where the older drawing shows several, and the thing itself, where the older one only looks like it.
  '🪙': 'gold-coin', '🥜': 'one-peanut', '🍊': 'one-orange', '🧊': 'ice-cube', '🍬': 'one-candy', '🥒': 'one-cucumber', '🥔': 'one-potato', '✉': 'envelope', '💡': 'light-bulb', '🧹': 'broom', '☁': 'cloud', '🍂': 'fall-leaves', '⚙': 'gear' };

/** Drawings that show more than one of the thing. An activity may count what is on the screen, so these never stand for one. */
const GROUP = new Set(['blueberries', 'candy', 'coin', 'cucumber', 'dice', 'ice', 'mail', 'orange', 'peach', 'peanut', 'plum', 'potato', 'dumplings', 'flip-flops', 'seed', 'sushi']);

/** Emoji a drawing also stands for, beside the ones its own spec lists. */
const ALSO = { 'school-bus': ['🚌'], zip: ['🤐'] };

const plain = (e) => e.replaceAll('\uFE0F', '');
const { pictures } = JSON.parse(readFileSync(resolve(library, 'index.json'), 'utf8'));
const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : {}), old = read(listFile), dayOld = read(dayFile);
const again = new Set(process.argv.slice(2));
mkdirSync(out, { recursive: true });

const emojiOf = (p) => [...p.emoji, ...(ALSO[p.id.replace(/-drawing$/, '')] ?? [])].map(plain);
const owner = new Map();
for (const p of pictures) for (const e of emojiOf(p)) {
  const id = p.id.replace(/-drawing$/, '');
  if (FIRST[e] ? FIRST[e] === id : !owner.has(e)) owner.set(e, id);
  else if (!FIRST[e]) throw new Error(`${e} is listed by ${owner.get(e)} and ${id}: name the right one in FIRST`);
}

/** The people were never drawn in daylight, so both lists hold them as they are now. */
const PEOPLE = new Set(pictures.filter((p) => p.source.kind === 'made').map((p) => p.id.replace(/-drawing$/, '')));
const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined });
const page = await browser.newPage(), things = {}, day = {};
let made = 0;
for (const p of pictures) {
  const id = p.id.replace(/-drawing$/, ''), file = p.forms.drawing.file, from = `${file.replace(/\.\w+$/, '')}.${RECIPE}`;
  const emoji = emojiOf(p).filter((e) => owner.get(e) === id);
  const had = old[id], row = ({ file, w, h, from }) => ({ file, w, h, from, words: p.words, emoji, ...(GROUP.has(id) ? { group: true } : {}) });
  if (had?.from === from && !again.has(id) && existsSync(resolve(out, had.file))) { things[id] = row(had); continue; }
  // A drawing from the kit is an SVG. The people are WebP pictures, already cut out (qa/drawings/people).
  const web = file.endsWith('.webp'), given = web ? readFileSync(resolve(library, file)).toString('base64') : readFileSync(resolve(library, file), 'utf8').replace('<svg ', '<svg data-thing="" ').replace(/(<svg[^>]*>)/, '$1<style>[data-part="shadow"]{display:none}</style>');
  const small = await page.evaluate(async ([given, web, side, quality]) => {
    const img = new Image();
    img.src = web ? `data:image/webp;base64,${given}` : URL.createObjectURL(new Blob([given], { type: 'image/svg+xml' }));
    await img.decode();
    const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
    // Drawn large first, to find where the thing is, then once at its final size.
    const k = 1000 / Math.max(img.width, img.height), W = Math.round(img.width * k), H = Math.round(img.height * k);
    const [, look] = sheet(W, H);
    look.drawImage(img, 0, 0, W, H);
    const px = look.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) throw new Error('nothing drawn');
    const w = x1 - x0 + 1, h = y1 - y0 + 1, s = side / Math.max(w, h), cw = Math.round(w * s), ch = Math.round(h * s);
    const [c, g] = sheet(cw, ch);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, -x0 * s, -y0 * s, W * s, H * s);
    return { data: c.toDataURL('image/webp', quality).split(',')[1], w: cw, h: ch };
  }, [given, web, LARGE[id] ?? SIDE, QUALITY]);
  const bytes = Buffer.from(small.data, 'base64');
  const name = `${id}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.webp`;
  writeFileSync(resolve(out, name), bytes);
  things[id] = row({ file: name, w: small.w, h: small.h, from });
  made++;
}
await browser.close();
for (const [id, t] of Object.entries(things)) day[id] = dayOld[id] && !PEOPLE.has(id) ? { ...t, file: dayOld[id].file, w: dayOld[id].w, h: dayOld[id].h, from: dayOld[id].from } : t;
const used = new Set([things, day].flatMap((l) => Object.values(l).map((t) => t.file)));
for (const f of readdirSync(out)) if (f.endsWith('.webp') && !used.has(f)) rmSync(resolve(out, f));
for (const [f, l] of [[listFile, things], [dayFile, day]]) writeFileSync(f, `{\n${Object.keys(l).sort().map((id) => `${JSON.stringify(id)}: ${JSON.stringify(l[id])}`).join(',\n')}\n}\n`);
console.log(`${Object.keys(things).length} things, ${made} made`);
