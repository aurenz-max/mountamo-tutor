// Makes things a child can spin from the picture library's 3D models, as live SVG. No model call.
//   node scripts/drawing-spin.mjs excavator teapot    look: writes qa/drawings/previews/<id>-spin.png, eight sides of each
//   ... --keep                                         and public/drawn-spins/<id>.json, which the kit's Spin component shows
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';
import { bake, built, misplaced, skinsOfCreature, skinsOfModel } from '../qa/drawings/kit/spin.mjs';
import { SPIN_SOURCE } from '../src/components/lumina/service/gen-display/spinSource.ts';

const Spin3D = new Function(`${SPIN_SOURCE}; return Spin3D;`)(), root = resolve(import.meta.dirname, '..'), args = process.argv.slice(2), previews = resolve(root, 'qa/drawings/previews');
export const art = (paths) => paths.map(([c, o, d, w]) => `<path fill="${c}"${o < 1 ? ` opacity="${o}"` : ` stroke="${c}" stroke-width="${w}"`} d="${d}"/>`).join('');
mkdirSync(previews, { recursive: true });
for (const id of args.filter(a => !a.startsWith('--'))) {
  const t = Date.now(), own = resolve(root, 'qa/drawings/spins', `${id}.mjs`), spec = await import(pathToFileURL(existsSync(own) ? own : resolve(root, 'qa/drawings/specs', id, 'model.mjs')).href);
  const { file, facts } = bake(spec.skins ? spec.skins() : spec.creature ? skinsOfCreature(spec.creature) : skinsOfModel(built(() => spec.build())), spec.spin), text = JSON.stringify(file), m = Spin3D.read(file);
  const wrong = misplaced(m).share;
  let html = '', ms = 0, count = 0, bytes = 0;
  const views = [[-35, 14], [10, 14], [55, 14], [100, 14], [145, 14], [190, 45], [235, 70], [-60, -18]];
  Spin3D.frame(m, { yaw: 5 });
  views.forEach(([yaw, pitch], i) => { const a = performance.now(), p = Spin3D.frame(m, { yaw, pitch, tones: 5 }); ms += performance.now() - a; count += p.length; const s = art(p); bytes += s.length; html += `<g transform="translate(${(i % 4) * 10000} ${Math.floor(i / 4) * 10000})">${s}</g>`; });
  writeFileSync(resolve(previews, `${id}-spin.png`), new Resvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40000 20000">${html}</svg>`, { background: '#1e293b', fitTo: { mode: 'width', value: 2000 } }).render().asPng());
  console.log(`${id}: ${facts.steps} > ${facts.cut0} > ${facts.triangles} triangles, ${facts.corners} corners, ${facts.skins} skins, ${facts.cuts} walls, ${facts.given} given up, ${(wrong * 100).toFixed(2)}% painted out of order; ${Math.round(gzipSync(text).length / 1024)} KB zipped; a view is ${Math.round(count / 8)} paths, ${Math.round(bytes / 8192)} KB, ${(ms / 8).toFixed(1)} ms; ${((Date.now() - t) / 1000).toFixed(1)} s`);
  if (args.includes('--keep')) { const out = resolve(root, 'public/drawn-spins'); mkdirSync(out, { recursive: true }); writeFileSync(resolve(out, `${id}.json`), text); }
}
