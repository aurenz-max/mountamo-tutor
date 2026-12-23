// Draws what the painted places are furnished with, from qa/drawings/scenery/models.mjs. Free, no model call. Needs Chromium
// (LUMINA_CHROME_PATH), as canvas-check does.
//   node scripts/scenery-make.mjs              every piece whose model changed
//   node scripts/scenery-make.mjs tree barn    these again
// Writes src/components/lumina/service/gen-display/artPieces.ts, which the canvases and the primitives both draw from. The
// pictures are inside the file, so a place is there at once, with nothing to load.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { camera, drawSvg } from '../qa/drawings/kit/svg.mjs';
import { vertsOf } from '../qa/drawings/kit/solids.mjs';
import { cast } from '../qa/drawings/scenery/cast.mjs';
import { scenery } from '../qa/drawings/scenery/models.mjs';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const file = resolve(import.meta.dirname, '../src/components/lumina/service/gen-display/artPieces.ts');
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').match(/ART_PIECES[^=]*= (\{[\s\S]*\});/)[1]) : {};
const again = process.argv.slice(2), pieces = {};
const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined });
const page = await browser.newPage();
for (const [id, { view, build, side }] of Object.entries({ ...scenery, ...cast })) {
  // A skin is a rule for the colour at each spot, so a few spots of it stand for it.
  const model = build(), from = createHash('sha256').update(JSON.stringify([view, side, model.solids], (_, v) => (typeof v === 'function' ? [[0.1, 0.2, 0.3], [0.7, 0.4, 0.6], [1.75, 0.25, 0]].map((p) => v(p)) : v))).digest('hex').slice(0, 12);
  if (old[id]?.from === from && !again.includes(id)) { pieces[id] = old[id]; continue; }
  const cam = camera(view), { svg } = drawSvg(model, cam, { ground: false });
  const made = await page.evaluate(async ([text, side]) => {
    const img = new Image();
    img.src = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }));
    await img.decode();
    const draw = (w, h, ...box) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, ...box); return c; };
    const k = 1000 / Math.max(img.width, img.height), W = Math.round(img.width * k), H = Math.round(img.height * k), px = draw(W, H, 0, 0, W, H).getContext('2d').getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const s = side / Math.max(x1 - x0 + 1, y1 - y0 + 1), w = Math.round((x1 - x0 + 1) * s), h = Math.round((y1 - y0 + 1) * s);
    return { w, h, src: draw(w, h, -x0 * s, -y0 * s, W * s, H * s).toDataURL('image/webp', 0.8) };
  }, [svg, side]);
  pieces[id] = { from, ...made };
  if (cast[id]) { // where the piece lies about the friend's own origin, in the model's units, y down
    const [ox, oy] = cam.project([0, 0, 0]), k = cam.scale([0, 0, 0]), at = model.solids.flatMap(vertsOf).map(cam.project), xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
    const lo = (v) => v.reduce((a, b) => Math.min(a, b)), hi = (v) => v.reduce((a, b) => Math.max(a, b)), u = (v) => Math.round((v / k) * 1000) / 1000;
    pieces[id].box = [u(lo(xs) - ox), u(lo(ys) - oy), u(hi(xs) - lo(xs)), u(hi(ys) - lo(ys))];
  }
  console.log(`${id}: ${made.w}x${made.h}, ${Math.round((made.src.length * 3) / 4 / 1024)} KB`);
}
await browser.close();
writeFileSync(file, `// Made by scripts/scenery-make.mjs from qa/drawings/scenery/models.mjs. Change the models, never this file.
export const ART_PIECES: Record<string, { from: string; w: number; h: number; src: string; box?: number[] }> = {
${Object.entries(pieces).map(([id, p]) => `${JSON.stringify(id)}: ${JSON.stringify(p)}`).join(',\n')}
};
`);
console.log(`${Object.keys(pieces).length} pieces, ${Math.round(readFileSync(file).length / 1024)} KB`);
