// Cuts the people out of their sheets and puts them in the picture library, as transparent WebP.
//   node qa/drawings/people/keep.mjs <folder of sheets> [id...] [--keep]     looks only, unless --keep
// Writes qa/drawings/previews/<id>.png and <id>-small.png, which check_drawings.py reads. Then run scripts/drawing-things.mjs.
// Needs Chromium (LUMINA_CHROME_PATH). The sheets are not in git; they are in the project's files under look-all/people.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { TEST_BROWSER_ARGS } from '../../../src/components/lumina/service/agent-kit/testBrowser.mjs';
import { CAST } from './cast.mjs';
import { PEOPLE } from './people.mjs';

const app = resolve(import.meta.dirname, '../../..'), library = resolve(app, '../backend/assets/pictures-drawn'), indexFile = resolve(library, 'index.json'), previews = resolve(app, 'qa/drawings/previews');
const args = process.argv.slice(2), keep = args.includes('--keep'), [sheets, ...only] = args.filter((a) => !a.startsWith('--'));
const MODEL = 'gpt-image-2.6-flare';
const where = new Map(Object.entries(CAST).flatMap(([sheet, c]) => (c.cells ?? []).map((cell, i) => [cell, { sheet, i, of: c.cells.length, side: c.wide ? 1200 : 640 }])));

/** Runs in the page. The drawing with its glow, without the navy: solid inside its bright outline; outside, only light brighter than the navy stays. */
async function cutOut([data, i, of, side, seal]) {
  const img = new Image(); img.src = `data:image/jpeg;base64,${data}`; await img.decode();
  const W = img.width, H = img.height, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const im = g.getImageData(0, 0, W, H), P = im.data, n = W * H, edge = [[], [], []], k = (W / 1024) * (of > 1 ? 1 : 2);
  const border = (o) => { const x = o % W, y = (o / W) | 0; return x < 4 || y < 4 || x >= W - 4 || y >= H - 4; };
  for (let o = 0; o < n; o++) if (border(o)) for (let q = 0; q < 3; q++) edge[q].push(P[o * 4 + q]);
  const bg = edge.map((a) => a.sort((x, y) => x - y)[a.length >> 1]), far = new Float32Array(n), lit = new Float32Array(n);
  for (let o = 0; o < n; o++) for (let q = 0; q < 3; q++) { const d = P[o * 4 + q] - bg[q]; far[o] = Math.max(far[o], Math.abs(d) / 255); lit[o] = Math.max(lit[o], d / (255 - bg[q])); }
  const out = new Uint8Array(n), todo = [];
  // Dark jeans are close to the navy, so a gap in their bright outline would let it in. `seal` closes gaps up to twice that many
  // pixels wide: the way in is made narrower first, and what that left over is taken back after.
  let open = Uint8Array.from(far, (f) => (f < 0.2 ? 1 : 0));
  const shrink = (m) => { const t = new Uint8Array(n); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x; t[o] = m[o] && (!x || m[o - 1]) && (x === W - 1 || m[o + 1]) && (!y || m[o - W]) && (y === H - 1 || m[o + W]) ? 1 : 0; } return t; };
  const all = open; for (let q = 0; q < seal; q++) open = shrink(open);
  const seed = (o) => { if (!out[o] && open[o]) { out[o] = 1; todo.push(o); } };
  for (let o = 0; o < n; o++) if (border(o)) seed(o);
  while (todo.length) { const o = todo.pop(), x = o % W; if (x) seed(o - 1); if (x < W - 1) seed(o + 1); if (o >= W) seed(o - W); if (o < n - W) seed(o + W); }
  for (let q = 0; q < seal * 2; q++) { const t = Uint8Array.from(out); for (let o = W; o < n - W; o++) if (!t[o] && all[o] && (t[o - 1] || t[o + 1] || t[o - W] || t[o + W])) out[o] = 1; }
  // On a sheet of four, the largest piece in each quarter is its drawing, and every smaller piece (a drop, a sound line, a held
  // brush) goes with the drawing it is nearest to, so what crosses the middle line stays whole.
  const mine = new Uint8Array(n);
  if (of > 1) {
    const seen = Uint8Array.from(out), pieces = [], main = [];
    for (let s = 0; s < n; s++) {
      if (seen[s]) continue;
      const at = [s]; seen[s] = 1; let sx = 0, sy = 0;
      for (let q = 0; q < at.length; q++) { const o = at[q], x = o % W; sx += x; sy += (o / W) | 0; for (const b of [x && o - 1, x < W - 1 && o + 1, o >= W && o - W, o < n - W && o + W]) if (b && !seen[b]) { seen[b] = 1; at.push(b); } }
      const piece = { at, x: sx / at.length, y: sy / at.length }, home = (piece.x > W / 2) + 2 * (piece.y > H / 2);
      pieces.push(piece); if (at.length > (main[home]?.at.length ?? 2000)) main[home] = piece;
    }
    const gap = (p, m) => { let d = 1e9; for (let q = 0; q < m.at.length; q += 7) d = Math.min(d, Math.hypot((m.at[q] % W) - p.x, ((m.at[q] / W) | 0) - p.y)); return d; };
    for (const p of pieces) {
      if (seal && p.at.length < 300) { for (const o of p.at) out[o] = 1; continue; } // a crumb of glow
      const near = main[(p.x > W / 2) + 2 * (p.y > H / 2)], own = main.includes(p) ? main.indexOf(p) : seal && near && gap(p, near) < 90 ? main.indexOf(near) : [0, 1, 2, 3].filter((h) => main[h]).reduce((a, h) => { const d = gap(p, main[h]); return d < a[1] ? [h, d] : a; }, [-1, 1e9])[0];
      for (const o of p.at) if (own === i) mine[o] = 1; else out[o] = 1;
    }
  } else for (let o = 0; o < n; o++) mine[o] = 1 - out[o];
  // How far each spot outside is from the drawing, so the glow ends softly.
  const D = new Float32Array(n).fill(1e9); for (let o = 0; o < n; o++) if (mine[o]) D[o] = 0;
  const near = (o, b, w) => { if (D[b] + w < D[o]) D[o] = D[b] + w; };
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const o = y * W + x; near(o, o - 1, 1); near(o, o - W, 1); near(o, o - W - 1, 1.41); near(o, o - W + 1, 1.41); }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const o = y * W + x; near(o, o + 1, 1); near(o, o + W, 1); near(o, o + W + 1, 1.41); near(o, o + W - 1, 1.41); }
  let x0 = W, y0 = H, x1 = -1, y1 = -1, cutOff = 0;
  for (let o = 0; o < n; o++) {
    let a = 1;
    if (out[o]) { a = Math.max(0, (lit[o] - 0.035) / 0.965) * Math.max(0, 1 - D[o] / (22 * k)); for (let q = 0; q < 3; q++) P[o * 4 + q] = a > 0.004 ? Math.max(0, Math.min(255, bg[q] + (P[o * 4 + q] - bg[q]) / a)) : 0; }
    P[o * 4 + 3] = Math.round(a * 255);
    if (a > 0.05) { const x = o % W, y = (o / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (a > 0.5 && border(o)) cutOff++; }
  }
  g.putImageData(im, 0, 0);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, s = Math.min(1, side / Math.max(w, h)), cw = Math.round(w * s), ch = Math.round(h * s);
  const draw = (tw, th, back) => { const t = document.createElement('canvas'); t.width = tw; t.height = th; const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; if (back) { q.fillStyle = '#0b1224'; q.fillRect(0, 0, tw, th); } q.drawImage(c, x0, y0, w, h, 0, 0, tw, th); return t; };
  const small = 400 / Math.max(w, h);
  return { webp: draw(cw, ch).toDataURL('image/webp', 0.88).split(',')[1], png: draw(cw, ch, true).toDataURL().split(',')[1], small: draw(Math.round(w * small), Math.round(h * small), true).toDataURL().split(',')[1], w: cw, h: ch, cutOff };
}

const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined }), page = await browser.newPage();
mkdirSync(previews, { recursive: true });
const made = [];
for (const p of PEOPLE.filter((q) => !only.length || only.includes(q.id))) {
  const at = where.get(p.cell), file = at && resolve(sheets, `${at.sheet}.jpg`);
  if (!file || !existsSync(file)) { console.log(`--  ${p.id}: not drawn yet`); continue; }
  const r = await page.evaluate(cutOut, [readFileSync(file).toString('base64'), at.i, at.of, at.side, p.scene ? 3 : 0]);
  writeFileSync(resolve(previews, `${p.id}.png`), Buffer.from(r.png, 'base64')); writeFileSync(resolve(previews, `${p.id}-small.png`), Buffer.from(r.small, 'base64'));
  const bytes = Buffer.from(r.webp, 'base64');
  console.log(`${r.cutOff ? 'EDGE' : 'ok  '} ${p.id}: ${r.w}x${r.h}, ${Math.round(bytes.length / 1024)} KB`);
  made.push({ p, bytes, w: r.w, h: r.h });
}
await browser.close();
if (keep) {
  // The catalog is written by one script at a time (drawing-make.mjs uses the same lock).
  const lock = resolve(library, '.lock');
  for (let i = 0; ; i++) { try { mkdirSync(lock); break; } catch (e) { if (e.code !== 'EEXIST') throw e; if (i > 600) throw new Error(`${lock} is left from a run that stopped: delete it`); await new Promise((r) => setTimeout(r, 100)); } }
  try {
    const index = JSON.parse(readFileSync(indexFile, 'utf8'));
    for (const { p, bytes, w, h } of made) {
      const id = `${p.id}-drawing`, file = `${createHash('sha256').update(bytes).digest('hex').slice(0, 16)}.webp`, old = index.pictures.find((q) => q.id === id), { cell: _, id: __, ...said } = p, same = old?.forms.drawing.file === file;
      if (old && old.source.kind !== 'made') throw new Error(`${id} is already a drawing from the kit`);
      if (old?.forms.moving && !same) console.log(`${p.id} has changed, so it holds still now: backend/scripts/move_people.py`);
      writeFileSync(resolve(library, file), bytes);
      index.pictures = [...index.pictures.filter((q) => q.id !== id), { id, ...said, ...(same && old.moves ? { moves: old.moves } : {}), forms: { drawing: { file, width: w, height: h }, ...(same && old.forms.moving ? { moving: old.forms.moving } : {}) }, ...(same && old.named ? { named: old.named } : {}), source: { kind: 'made', model: MODEL, spec: 'my-tutoring-app/qa/drawings/people' } }];
    }
    index.pictures.sort((a, b) => (a.id < b.id ? -1 : 1));
    writeFileSync(indexFile, JSON.stringify(index, null, 1) + '\n');
    const used = new Set(index.pictures.flatMap((q) => Object.values(q.forms).map((f) => f.file)));
    for (const f of readdirSync(library)) if (f.endsWith('.webp') && !used.has(f)) rmSync(resolve(library, f));
  } finally { rmSync(lock, { recursive: true }); }
}
