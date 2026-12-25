// Draws the pieces of the library's machines for the kit's `Machine` (qa/drawings/machines/parts.mjs). Free, no model call.
//   node scripts/machine-parts.mjs            writes public/drawn-scenes/machines-<group>.json
//   node scripts/machine-parts.mjs --look     and a sheet of them all, qa/drawings/previews/machines.png
// Needs Chromium (LUMINA_CHROME_PATH), as canvas-check does.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { camera, drawSvg } from '../qa/drawings/kit/svg.mjs';
import { LEVEL, parts, view } from '../qa/drawings/machines/parts.mjs';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

/** Pixels to a metre in the kept pictures: about twice what an activity shows a machine at. */
const PX = 72;
const QUALITY = 0.84;
const root = resolve(import.meta.dirname, '..'), cam = camera(view), k = cam.scale([0, 0, 0]);
/** Hundredths of a metre on the page. */
const spot = (p) => { const [x, y] = cam.project(p); return [(x * 100) / k, ((y + x * LEVEL) * 100) / k]; };
const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined });
const page = await browser.newPage(), out = {};
for (const [id, { build, pins = {}, turned, px = PX }] of Object.entries(parts)) {
  const { svg } = drawSvg(build(), { ...cam, project: spot, scale: () => 100 }, { night: true });
  const [x, y, w, h] = /viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number);
  const pic = await page.evaluate(async ([svg, w, h, quality]) => {
    const img = new Image();
    img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    await img.decode();
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = w; c.height = h;
    g.translate(w, 0); g.scale(-1, 1); // to face right
    g.drawImage(img, 0, 0, w, h);
    return c.toDataURL('image/webp', quality);
  }, [svg, Math.round(w * px / 100), Math.round(h * px / 100), QUALITY]);
  const m = (v) => +(v / 100).toFixed(3), at = ([px, py]) => [m(x + w - px), m(py - y)];
  out[id] = { src: pic, w: m(w), h: m(h), ...(turned === undefined ? {} : { turned }), pins: Object.fromEntries(Object.entries({ o: [0, 0, 0], ...pins }).map(([n, p]) => [n, at(spot(p))])) };
}
const groups = {};
for (const [id, piece] of Object.entries(out)) { const [group, name] = id.split('/'); (groups[group] ??= {})[name] = piece; }
for (const [group, pieces] of Object.entries(groups)) {
  const text = JSON.stringify({ pieces });
  writeFileSync(resolve(root, `public/drawn-scenes/machines-${group}.json`), text);
  console.log(`machines-${group}: ${Object.keys(pieces).length} pieces, ${Math.round(text.length / 1024)} KB`);
}
if (process.argv.includes('--look')) {
  mkdirSync(resolve(root, 'qa/drawings/previews'), { recursive: true });
  await page.setViewportSize({ width: 1500, height: 900 });
  await page.setContent(`<body style="margin:0;background:#0b1224;color:#cbd5e1;font:13px sans-serif;display:flex;flex-wrap:wrap;gap:14px;padding:14px">${Object.entries(out).map(([id, p]) => `<div><div style="position:relative;width:${p.w * 55}px;height:${p.h * 55}px;outline:1px solid #1e293b"><img src="${p.src}" width="100%" height="100%">${Object.entries(p.pins).map(([, [a, b]]) => `<i style="position:absolute;left:${a * 55 - 3}px;top:${b * 55 - 3}px;width:6px;height:6px;border-radius:3px;background:#f0f"></i>`).join('')}</div>${id}</div>`).join('')}</body>`);
  await page.screenshot({ path: resolve(root, 'qa/drawings/previews/machines.png'), fullPage: true });
}
await browser.close();
