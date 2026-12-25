// Lists the drawings that move, and where each moving file lies over the still one, so that one can take the other's place
// on the page without a jump. Free, no model call. Needs Chromium (LUMINA_CHROME_PATH). Run it after drawing-things.mjs and drawing-views.mjs.
//   node scripts/drawing-moving.mjs
// Writes src/components/lumina/things/moving.json. The moving files themselves stay in the library, which the backend serves.
//
// `over` is the moving file's box as [left, top, width, height], in shares of the still picture's own box: `drawing` is the
// library's still, `thing` its light copy, trimmed to the thing, and `view` the frame that its three views share.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { room } from '../qa/drawings/kit/living.mjs';
import { camera } from '../qa/drawings/kit/svg.mjs';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const root = resolve(import.meta.dirname, '..'), library = resolve(root, '../backend/assets/pictures-drawn'), things = resolve(root, 'src/components/lumina/things');
const listFile = resolve(things, 'moving.json'), old = existsSync(listFile) ? JSON.parse(readFileSync(listFile, 'utf8')) : {}, list = {};
const pictures = JSON.parse(readFileSync(resolve(library, 'index.json'), 'utf8')).pictures.filter(p => p.forms.moving || p.forms.insideMoving);
const read = (form) => readFileSync(resolve(library, form.file), 'utf8'), frame = (svg) => /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number);
const over = ([x, y, w, h], [X, Y, W, H]) => [(x - X) / W, (y - Y) / H, w / W, h / H].map(v => +v.toFixed(4));

const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined }), page = await browser.newPage();
/** What is left of a still when it is trimmed to the thing, as drawing-things.mjs trims it, in the still's own numbers. */
async function trimmed(src, [x, y, w, h]) {
  const [l, t, r, b] = await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const k = 1000 / Math.max(img.width, img.height), W = Math.round(img.width * k), H = Math.round(img.height * k), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return [x0 / W, y0 / H, (x1 + 1) / W, (y1 + 1) / H];
  }, src);
  return [x + l * w, y + t * h, (r - l) * w, (b - t) * h];
}
const noShadow = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg.replace(/(<svg[^>]*>)/, '$1<style>[data-part="shadow"]{display:none}</style>')).toString('base64')}`;
/** The moving file's frame in the still's numbers. A solid thing has one set of numbers for both. A living one starts at 0 in each, and counts half pixels in the still. */
async function placed(id, still, moving) {
  const { creature } = await import(pathToFileURL(resolve(root, 'qa/drawings/specs', id, 'model.mjs')).href);
  if (!creature) return frame(moving);
  const cam = camera(creature.view), n = creature.motion.frames, rest = room([creature.build(creature.still ?? 0)], cam), all = room(Array.from({ length: n }, (_, i) => creature.build(i / n)), cam), [, , w, h] = frame(moving);
  const off = Math.max(...[[rest[2], frame(still)[2] / 2], [rest[3], frame(still)[3] / 2], [all[2], w], [all[3], h]].map(([a, b]) => Math.abs(a - b)));
  if (off > 2) throw new Error(`${id}: its drawing in the library is older than its model: keep it again`);
  return [(all[0] - rest[0]) * 2, (all[1] - rest[1]) * 2, w * 2, h * 2];
}
let made = 0;
for (const p of pictures) {
  const id = p.id.replace(/-drawing$/, ''), { drawing, moving, insideMoving } = p.forms, from = `${drawing.file} ${drawing.frame ?? ''}`, had = old[id], row = {}, shared = drawing.frame?.split(' ').map(Number);
  if (moving) {
    if (had?.file === moving.file && had.from === from) Object.assign(row, { file: had.file, over: had.over });
    else {
      // A person is a WebP in both forms, and backend/scripts/move_people.py wrote down where the moving one lies.
      const person = drawing.file.endsWith('.webp'), still = person ? null : read(drawing), whole = person ? [0, 0, drawing.width, drawing.height] : frame(still);
      const at = person ? moving.box : await placed(id, still, read(moving)), src = person ? `data:image/webp;base64,${readFileSync(resolve(library, drawing.file)).toString('base64')}` : noShadow(still);
      Object.assign(row, { file: moving.file, over: { drawing: over(at, whole), thing: over(at, await trimmed(src, whole)), ...(shared ? { view: over(at, shared) } : {}) } });
      made++;
    }
    // One that is only pretty waits to be asked for, so a page is not busy for nothing.
    if (p.calm) row.calm = true;
  }
  if (insideMoving) {
    const inside = read(p.forms.inside), film = read(insideMoving), solid = /<g id="f0">/.test(film) ? null : frame(film);
    row.inside = { file: insideMoving.file, over: solid ? over(solid, shared) : [0, 0, 1, 1], ...(insideMoving.travels ? { travels: true } : {}) };
    if (!solid && frame(inside)[2] !== frame(film)[2] * 2) throw new Error(`${id}: its inside at work has another frame than its inside`);
  }
  list[id] = { ...row, from };
}
await browser.close();
writeFileSync(listFile, `{\n${Object.keys(list).sort().map(id => `${JSON.stringify(id)}: ${JSON.stringify(list[id])}`).join(',\n')}\n}\n`);
console.log(`${Object.keys(list).length} drawings move, ${made} placed`);
