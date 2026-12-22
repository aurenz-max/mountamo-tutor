// Copies machine-art.tsx into each PK machine canvas: <spec>/body.tsx (with a //ART line) -> <spec>/program.tsx.
// (digger-scoops itself stands in a drawn scene now and no longer uses this art.)
// Run from my-tutoring-app/: node qa/canvas/specs/digger-scoops/inline-art.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const dir = 'qa/canvas/specs/';
const art = readFileSync(`${dir}digger-scoops/machine-art.tsx`, 'utf8').trimEnd();
for (const id of ['fill-the-dump-truck', 'which-truck', 'hard-hats', 'rocks-and-logs']) {
  const body = `${dir}${id}/body.tsx`;
  if (existsSync(body)) writeFileSync(`${dir}${id}/program.tsx`, readFileSync(body, 'utf8').replace('//ART', () => art));
}
