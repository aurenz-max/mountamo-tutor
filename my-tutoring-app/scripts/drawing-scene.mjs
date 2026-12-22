// Builds a scene a child works, from drawing layers that share one camera, as one page. No model call.
//   node scripts/drawing-scene.mjs load-the-truck      writes qa/drawings/previews/<id>.html
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { camera, drawSvg } from '../qa/drawings/kit/svg.mjs';

const id = process.argv[2], root = resolve(import.meta.dirname, '../qa/drawings'), dir = resolve(root, 'scenes', id);
const { view, layers, LANDED } = await import(pathToFileURL(resolve(dir, 'scene.mjs')).href);
const art = { landed: LANDED }, boxes = [];
for (const [name, { motion }] of Object.entries(layers)) {
  const { svg } = drawSvg(motion.build(0), camera(view), { motion }).moving;
  boxes.push(/viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number));
  // A page moves only when the child does something, so it does not stop for a device that asks for less motion.
  art[name] = svg.replace(/@media \(prefers-reduced-motion:reduce\)\{[^}]*\}\}/, '');
  art.seconds = motion.seconds;
}
const x = Math.min(...boxes.map(b => b[0])), y = Math.min(...boxes.map(b => b[1])), width = Math.max(...boxes.map(b => b[0] + b[2])) - x, height = Math.max(...boxes.map(b => b[1] + b[3])) - y;
for (const name of Object.keys(layers)) art[name] = art[name].replace(/viewBox="[^"]+"/, `viewBox="${x} ${y} ${width} ${height}"`);
mkdirSync(resolve(root, 'previews'), { recursive: true });
const page = readFileSync(resolve(dir, 'page.html'), 'utf8').replace('/*ART*/', () => JSON.stringify({ ...art, width, height }).replaceAll('<', '\\u003c'));
writeFileSync(resolve(root, 'previews', `${id}.html`), page);
console.log(`${id}: ${Math.round(page.length / 1024)} KB, ${Math.round(width)}x${Math.round(height)}`);
