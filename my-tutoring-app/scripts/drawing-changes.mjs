// Draws the changes that play once (a seed grows into a flower) from qa/drawings/changes/<id>.mjs. Free, no model call.
// Needs Chromium (LUMINA_CHROME_PATH). How to write one: .claude/skills/draw-picture/SKILL.md, "Changes that play once".
//   node scripts/drawing-changes.mjs            every change
//   node scripts/drawing-changes.mjs butterfly  only this one
// Writes public/changes/<id>-<hash>.svg, its last moment as public/changes/<id>-<hash>.webp, and the list src/components/lumina/things/changes.json.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';
import { drawLiving } from '../qa/drawings/kit/living.mjs';
import { camera, drawSvg } from '../qa/drawings/kit/svg.mjs';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const root = resolve(import.meta.dirname, '..'), models = resolve(root, 'qa/drawings/changes'), out = resolve(root, 'public/changes'), listFile = resolve(root, 'src/components/lumina/things/changes.json');
const all = readdirSync(models).filter(f => f.endsWith('.mjs')).map(f => f.slice(0, -4)), asked = process.argv.slice(2), WIDE = 1100, MAX_KB = 900;
for (const id of asked) if (!all.includes(id)) throw new Error(`there is no qa/drawings/changes/${id}.mjs`);
const list = existsSync(listFile) ? JSON.parse(readFileSync(listFile, 'utf8')) : {};
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined }), page = await browser.newPage();
const save = (id, bytes, end) => { const file = `${id}-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.${end}`; writeFileSync(resolve(out, file), bytes); return file; };
for (const id of asked.length ? asked : all) {
  const file = resolve(models, `${id}.mjs`), { build, creature, draw, motion, says, steps, view } = await import(pathToFileURL(file).href);
  const { svg, width, height } = draw ? draw() : creature ? (await drawLiving(file)).moving : drawSvg(build(1), camera(view), { motion, ground: false, night: true }).moving;
  const kb = Math.round(gzipSync(svg).length / 1024);
  if (kb > MAX_KB) throw new Error(`${id}: ${kb} KB zipped, over ${MAX_KB}`);
  if (/<script|<image|<foreignObject|\son\w+=|NaN|undefined/i.test(svg)) throw new Error(`${id}: the SVG may hold only its own shapes`);
  // The still is the last moment of the same file, so nothing jumps when the change is over.
  await page.setViewportSize({ width: WIDE, height: Math.round((WIDE * height) / width) });
  await page.setContent(`<style>body{margin:0;background:transparent}body>svg{width:100vw;height:100vh;display:block}</style>${svg}`);
  await page.evaluate(() => { for (const a of document.getAnimations()) a.finish(); });
  const png = (await page.screenshot({ omitBackground: true })).toString('base64');
  const webp = await page.evaluate(async (data) => { const img = new Image(); img.src = `data:image/png;base64,${data}`; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); return c.toDataURL('image/webp', 0.88).split(',')[1]; }, png);
  list[id] = { file: save(id, svg, 'svg'), still: save(id, Buffer.from(webp, 'base64'), 'webp'), ratio: +(width / height).toFixed(4), seconds: (creature?.motion ?? motion).seconds, says, steps };
  console.log(`ok  ${id}: ${kb} KB zipped`);
}
await browser.close();
for (const id of Object.keys(list)) if (!all.includes(id)) delete list[id];
const used = new Set(Object.values(list).flatMap(c => [c.file, c.still]));
for (const f of readdirSync(out)) if (!used.has(f)) rmSync(resolve(out, f));
writeFileSync(listFile, JSON.stringify(Object.fromEntries(Object.entries(list).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + '\n');
