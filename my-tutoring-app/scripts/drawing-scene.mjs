// Builds a scene a child works, from drawing layers that share one camera, as one page. No model call.
//   node scripts/drawing-scene.mjs load-the-truck      writes qa/drawings/previews/<id>.html
// `export const night = true` in scene.mjs draws it in Lumina's night look (kit/night.mjs); scenes without it are still in daylight.
//   ... --keep                                          and public/drawn-scenes/<id>.json, which a canvas shows
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { camera, drawSvg } from '../qa/drawings/kit/svg.mjs';

const id = process.argv[2], root = resolve(import.meta.dirname, '../qa/drawings'), dir = resolve(root, 'scenes', id);
const { view, layers, LANDED, night = false } = await import(pathToFileURL(resolve(dir, 'scene.mjs')).href);
const art = { landed: LANDED }, boxes = [];
for (const [name, { motion }] of Object.entries(layers)) {
  const { svg } = drawSvg(motion.build(0), camera(view), { motion, night }).moving;
  boxes.push(/viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number));
  // A page moves only when the child does something, so it does not stop for a device that asks for less motion.
  art[name] = svg.replace(/@media \(prefers-reduced-motion:reduce\)\{[^}]*\}\}/, '');
  art.seconds = motion.seconds;
}
const x = Math.min(...boxes.map(b => b[0])), y = Math.min(...boxes.map(b => b[1])), width = Math.max(...boxes.map(b => b[0] + b[2])) - x, height = Math.max(...boxes.map(b => b[1] + b[3])) - y;
for (const name of Object.keys(layers)) art[name] = art[name].replace(/viewBox="[^"]+"/, `viewBox="${x} ${y} ${width} ${height}"`);
// Where a metre along x, up y and toward the child z goes in the picture, for a page that moves a layer about.
const cam = camera(view), spot = (p) => cam.project(p), o = spot([0, 0, 0]), step = (p) => { const q = spot(p); return [q[0] - o[0], q[1] - o[1]]; };
const axes = { o: [o[0] - x, o[1] - y], x: step([1, 0, 0]), y: step([0, 1, 0]), z: step([0, 0, 1]) };
if (process.argv.includes('--keep')) {
  // For an activity: the kit's DrawnScene asks the lesson for this file (service/gen-display/sdkSource.ts).
  const out = resolve(import.meta.dirname, '../public/drawn-scenes'), names = Object.keys(layers);
  mkdirSync(out, { recursive: true });
  const text = JSON.stringify({ width, height, axes, ...(night ? { night } : {}), seconds: Object.fromEntries(names.map(n => [n, layers[n].motion.seconds])), layers: Object.fromEntries(names.map(n => [n, art[n]])) });
  writeFileSync(resolve(out, `${id}.json`), text);
  console.log(`kept ${id}: ${Math.round(text.length / 1024)} KB, ${Math.round(gzipSync(text).length / 1024)} KB zipped`);
}
if (!existsSync(resolve(dir, 'page.html'))) process.exit(0); // a scene shown only by a canvas
mkdirSync(resolve(root, 'previews'), { recursive: true });
const page = readFileSync(resolve(dir, 'page.html'), 'utf8').replace('/*ART*/', () => JSON.stringify({ ...art, width, height }).replaceAll('<', '\\u003c'));
writeFileSync(resolve(root, 'previews', `${id}.html`), page);
console.log(`${id}: ${Math.round(page.length / 1024)} KB, ${Math.round(width)}x${Math.round(height)}`);
