/** Which words on the lesson list have a drawing, and which come next. Run: node scripts/drawing-words.mjs [things|animals|machines] */
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const { words } = read('../qa/drawings/words.json');
const drawn = new Set(read('../../backend/assets/pictures-drawn/index.json').pictures.flatMap((p) => [p.id.replace(/-drawing$/, ''), ...p.words]).map((w) => w.toLowerCase()));
const only = process.argv[2];

for (const group of ['things', 'animals', 'machines'].filter((g) => !only || g === only)) {
  const all = words.filter((w) => w.group === group), left = all.filter((w) => !drawn.has(w.word));
  console.log(`${group}: ${all.length - left.length} of ${all.length} drawn. Next: ${left.map((w) => `${w.word} (${w.lessons})`).join(', ')}\n`);
}
