// Adds sketches to entries that have none. Input: a JSON file { "<entry id>": "<svg ...>", ... }.
//   node qa/canvas/hopper/add-sketches.mjs <map.json>
// An entry that already has a sketch is left alone. Run build.mjs afterwards: it validates every sketch.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const dir = join(fileURLToPath(new URL('.', import.meta.url)), 'entries');
const map = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const left = new Set(Object.keys(map));
for (const file of readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const list = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  let n = 0;
  for (const e of list) if (map[e.id] && !e.sketch) { e.sketch = map[e.id]; left.delete(e.id); n++; }
  if (n) { writeFileSync(join(dir, file), JSON.stringify(list, null, 1) + '\n'); console.log(`${file}: ${n}`); }
}
if (left.size) console.log(`not applied (unknown id, or already has a sketch): ${[...left].join(' ')}`);
