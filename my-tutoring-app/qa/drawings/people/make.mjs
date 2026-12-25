// Draws the people of the picture library with the image model, in Lumina's one look (service/pictures/look.ts).
//   node qa/drawings/people/make.mjs <out folder> <id...>     each id is a row of cast.mjs; writes <id>.jpg
// Medium quality, about 4 to 5 cents a drawing. Metered: it stops at the daily cap (service/spend/spendMeter.ts).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import loader from 'jiti';
import { CAST } from './cast.mjs';

process.env.OPENAI_API_KEY ||= 'sk-added-by-the-network';
process.env.LUMINA_AGENT = '1';
const app = resolve(import.meta.dirname, '../../..'), lumina = resolve(app, 'src/components/lumina/service'), load = loader(import.meta.url, { alias: { '@': resolve(app, 'src') } });
const { picturePrompt } = load(resolve(lumina, 'pictures/look.ts')), { openaiClient } = load(resolve(lumina, 'aiProvider/openaiAdapter.ts')), { meterClient } = load(resolve(lumina, 'spend/spendMeter.ts'));
const ai = meterClient({ models: openaiClient });
const [out, ...ids] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

async function draw(id) {
  const c = CAST[id]; if (!c) throw new Error(`${id} is not in cast.mjs`);
  const from = [c.from ?? []].flat().map((f) => ({ inlineData: { mimeType: 'image/jpeg', data: readFileSync(resolve(out, `${f}.jpg`)).toString('base64') } }));
  // An edit carries the look in the drawing it starts from.
  const text = c.edit ?? picturePrompt({ show: c.show, rule: c.rule });
  const r = await ai.models.generateContent({ model: 'image', contents: [{ role: 'user', parts: [...from, { text }] }], config: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: c.wide ? '3:2' : '1:1' } } });
  writeFileSync(resolve(out, `${id}.jpg`), Buffer.from(r.candidates[0].content.parts[0].inlineData.data, 'base64'));
  console.log(id, `$${r.usageMetadata.usd?.toFixed(3)}`);
}
// A drawing that starts from another waits for it. Four at a time.
const done = new Set(), left = new Set(ids);
while (left.size) {
  const now = [...left].filter((id) => [CAST[id]?.from ?? []].flat().every((f) => (left.has(f) ? done.has(f) : existsSync(resolve(out, `${f}.jpg`))))).slice(0, 5);
  if (!now.length) throw new Error(`no drawing to start from for ${[...left]}`);
  const r = await Promise.allSettled(now.map(draw));
  r.forEach((x, i) => { left.delete(now[i]); if (x.status === 'fulfilled') done.add(now[i]); else console.log('FAILED', now[i], x.reason?.message); });
}
