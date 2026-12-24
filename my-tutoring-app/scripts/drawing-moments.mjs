// Shows moving drawings at four moments each, as one picture, to look for pieces that jump, vanish or lose their light.
//   node scripts/drawing-moments.mjs excavator dog hen     writes qa/drawings/previews/moments.jpg (run drawing-make.mjs first)
//   node scripts/drawing-moments.mjs --stills apple cup    the stills instead, 5 to a row, as sheet.jpg
// Free, no model call. Needs Chromium, as canvas-check does.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const dir = resolve(import.meta.dirname, '../qa/drawings/previews'), stills = process.argv.includes('--stills'), ids = process.argv.slice(2).filter(a => !a.startsWith('--'));
const cells = stills ? ids.map(id => ({ id, file: `${id}.svg` })) : ids.flatMap(id => [0, 0.25, 0.5, 0.75].map(at => ({ id, at, file: `${id}-moving.svg` })));
const gone = cells.filter(c => !existsSync(resolve(dir, c.file))).map(c => c.file);
if (!ids.length || gone.length) throw new Error(gone.length ? `not drawn yet, or it does not move: ${[...new Set(gone)].join(', ')}` : 'give spec ids');
const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined });
const cols = stills ? 5 : 4, w = 1500 / cols, h = Math.round(w * 0.8), page = await browser.newPage({ viewport: { width: 1500, height: Math.ceil(cells.length / cols) * h } });
await page.setContent(`<body style="margin:0;background:#0b1224;color:#94a3b8;font:12px sans-serif;display:grid;grid-template-columns:repeat(${cols},1fr)">${cells.map(c => `<div style="height:${h}px;position:relative">${c.at ? '' : `<b style="position:absolute;left:8px;top:4px">${c.id}</b>`}</div>`).join('')}`);
// Each drawing gets a root of its own, so one's rules never touch another's.
await page.evaluate((all) => {
  document.querySelectorAll('div').forEach((div, i) => {
    const host = div.appendChild(document.createElement('span')), root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `${all[i].svg}<style>:host{position:absolute;inset:18px 10px 8px}svg{width:100%;height:100%}</style>`;
    for (const a of root.getAnimations()) { a.pause(); a.currentTime = a.effect.getComputedTiming().duration * (all[i].at ?? 0); }
  });
}, cells.map(c => ({ ...c, svg: readFileSync(resolve(dir, c.file), 'utf8') })));
await page.waitForTimeout(400);
const out = resolve(dir, stills ? 'sheet.jpg' : 'moments.jpg');
await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
await browser.close();
console.log(out);
