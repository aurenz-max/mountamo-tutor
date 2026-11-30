// Copies qa/canvas/train-art.tsx into every train canvas program between its markers, so the art is written once.
// Run from my-tutoring-app: node qa/canvas/train-art-inline.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const art = fs.readFileSync(path.join(here, 'train-art.tsx'), 'utf8').replace(/\s+$/, '') + '\n';
const START = '  // ---- train art:', END = '  // ---- end train art ----';
for (const id of ['make-up-the-train', 'mountain-pass', 'transload-yard', 'diesel-electric']) {
  const file = path.join(here, 'specs', id, 'program.tsx');
  if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, 'utf8');
  const a = src.indexOf(START), b = src.indexOf(END);
  if (a < 0 || b < 0) { console.log(id + ': no markers, skipped'); continue; }
  const next = src.slice(0, a) + art + src.slice(b + END.length + 1);
  fs.writeFileSync(file, next);
  console.log(id + ': art copied');
}
