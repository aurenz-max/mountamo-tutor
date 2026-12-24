// Makes the three views a lesson fades between (the whole thing, its parts, its inside) from the library drawings that have
// them, as WebP. Free, no model call. Needs Chromium (LUMINA_CHROME_PATH). Run it after drawing-make.mjs --keep.
//   node scripts/drawing-views.mjs
// Writes public/views/<id>-<view>-<hash>.webp, public/views/<id>.json (with the shape of each part, for a canvas a child touches) and the list src/components/lumina/things/views.json.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const root = resolve(import.meta.dirname, '..'), library = resolve(root, '../backend/assets/pictures-drawn'), out = resolve(root, 'public/views');
const listFile = resolve(root, 'src/components/lumina/things/views.json'), WIDTH = 1400, QUALITY = 0.86;
const old = existsSync(listFile) ? JSON.parse(readFileSync(listFile, 'utf8')) : {}, list = {};
const pictures = JSON.parse(readFileSync(resolve(library, 'index.json'), 'utf8')).pictures.filter(p => p.says);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined }), page = await browser.newPage();
for (const p of pictures) {
  const id = p.id.replace(/-drawing$/, ''), [x, y, width, height] = p.forms.drawing.frame.split(' ').map(Number), views = {}, touch = {};
  for (const [way, form] of Object.entries({ whole: p.forms.drawing, parts: p.forms.parts, inside: p.forms.inside })) {
    if (!form) continue;
    const from = form.file.replace('.svg', ''), had = old[id]?.views[way];
    let file = had?.from === from && existsSync(resolve(out, had.file)) ? had.file : null;
    if (!file) {
      const data = await page.evaluate(async ([text, w, h, quality]) => {
        const img = new Image(); img.src = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' })); await img.decode();
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
        return c.toDataURL('image/webp', quality).split(',')[1];
      }, [readFileSync(resolve(library, form.file), 'utf8').replace(/viewBox="[^"]+"/, `viewBox="${p.forms.drawing.frame}"`), WIDTH, Math.round(WIDTH * height / width), QUALITY]);
      const bytes = Buffer.from(data, 'base64');
      file = `${id}-${way}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.webp`;
      writeFileSync(resolve(out, file), bytes);
    }
    // The shape of each part is only wanted where a child touches it, so it stays out of the list that every page loads.
    views[way] = { file, from, says: p.says[way], labels: (form.labels ?? []).map(({ area, ...l }) => l) };
    touch[way] = { file, says: p.says[way], labels: form.labels ?? [] };
  }
  writeFileSync(resolve(out, `${id}.json`), JSON.stringify({ id, box: [x, y, width, height], views: touch }) + '\n');
  list[id] = { words: p.topics ?? p.words, width, height, views };
}
await browser.close();
const used = new Set(Object.values(list).flatMap(t => Object.values(t.views).map(v => v.file)));
for (const f of readdirSync(out)) if (f.endsWith('.webp') ? !used.has(f) : f.endsWith('.json') && !list[f.slice(0, -5)]) rmSync(resolve(out, f));
writeFileSync(listFile, JSON.stringify(list, null, 1) + '\n');
console.log(`${Object.keys(list).length} things with views, ${used.size} files`);
