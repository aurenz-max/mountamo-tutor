// Moves a canvas's outlines to Lumina's look: a shape drawn in a colour with a dark line round it gets the bright line of its own hue
// (Art.line), since a dark line is lost on the night. Only the stroke of a filled shape changes, so tasks, sizes and places stay.
// Faces, mouths, words and dark shapes are left alone; look at each canvas after (scripts/canvas-look.mjs).
//   node scripts/canvas-outline.mjs lost-hat stop-and-go      or --file=/tmp/ids
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = process.argv.find(a => a.startsWith('--file='))?.slice(7), ids = [...process.argv.slice(2).filter(a => !a.startsWith('--')), ...(file ? readFileSync(file, 'utf8').split(/[\s,]+/).filter(Boolean) : [])];
const rgb = (h) => { const v = h.length === 4 ? h.slice(1).replace(/./g, '$&$&') : h.slice(1); return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16)); };
const light = (h) => { const [r, g, b] = rgb(h); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
/** The same rule as Art.line in service/gen-display/artSource.ts. */
const line = (h) => { const p = rgb(h), hi = Math.max(...p), lo = Math.min(...p); return hi - lo < 24 ? '#cbd5e1' : '#' + p.map(v => Math.round(110 + ((v - lo) / (hi - lo)) * 145).toString(16).padStart(2, '0')).join(''); };
const HEX = '#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})';
let changed = 0;
for (const id of ids) {
  const dir = resolve('qa/canvas/specs', id), spec = JSON.parse(readFileSync(resolve(dir, 'spec.json'), 'utf8')), path = resolve(dir, spec.program ?? 'program.tsx');
  if (!existsSync(path)) { console.log(`${id}: no program`); continue; }
  const src = readFileSync(path, 'utf8');
  let n = 0;
  const next = src.replace(/<(?:rect|circle|ellipse|path|polygon|g)\b(?:[^<>]|=>)*>/g, (tag) => {
    const stroke = tag.match(new RegExp(`\\sstroke="(${HEX})"`));
    if (!stroke || light(stroke[1]) > 0.42) return tag;
    const lit = tag.match(new RegExp(`\\sfill="(${HEX})"`)), named = tag.match(/\sfill=\{([A-Za-z_$][\w$]*(?:\.[\w$]+)*)\}/);
    const to = lit ? (light(lit[1]) < 0.22 ? null : `stroke="${line(lit[1])}"`) : named && !/^Art\./.test(named[1]) ? `stroke={Art.line(${named[1]})}` : null;
    if (!to) return tag;
    n++;
    return tag.replace(stroke[0], ' ' + to);
  });
  if (n) { writeFileSync(path, next); changed++; }
  console.log(`${id}: ${n}`);
}
console.log(`${changed} of ${ids.length} canvases changed`);
