// A quick look at many canvases on one sheet. Free: no model call, no checks and nothing recorded (canvas-eval does those).
//   node scripts/canvas-look.mjs feed-the-hippo lost-hat          each canvas's first and last problem, before the child does anything; names every emoji still showing
//   node scripts/canvas-look.mjs --end feed-the-hippo             ...and after the right answer
//   node scripts/canvas-look.mjs --all feed-the-hippo             every problem
//   node scripts/canvas-look.mjs --file=/tmp/ids --out=/tmp/look  ids from a file; where sheet-1.jpg, sheet-2.jpg... go (default qa/canvas/look)
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import * as vite from 'vite';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const arg = (n) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=').slice(1).join('='), flag = (n) => process.argv.includes(`--${n}`);
const root = process.cwd(), out = resolve(arg('out') ?? 'qa/canvas/look');
const ids = [...process.argv.slice(2).filter(a => !a.startsWith('--')), ...(arg('file') ? readFileSync(arg('file'), 'utf8').split(/[\s,]+/).filter(Boolean) : [])];
mkdirSync(out, { recursive: true });
const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src') } } });
const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
const { compileDisplay, MAX_SPEC_SOURCE } = await runner.import('/src/components/lumina/service/gen-display/compile.ts');
const { displayDocument } = await runner.import('/src/components/lumina/service/gen-display/document.ts');
const { CanvasStage } = await runner.import('/src/components/lumina/service/agent-kit/canvas/stage.ts');
const stage = new CanvasStage(), jobs = [], shots = [];
for (const id of ids) {
  const dir = resolve(root, 'qa/canvas/specs', id), spec = JSON.parse(readFileSync(resolve(dir, 'spec.json'), 'utf8')), built = compileDisplay(readFileSync(resolve(dir, spec.program ?? 'program.tsx'), 'utf8'), { maxSource: MAX_SPEC_SOURCE });
  if (!built.ok) { console.log(`${id}: does not compile: ${built.error ?? JSON.stringify(built)}`); continue; }
  const n = spec.problems.length;
  for (const i of flag('all') ? spec.problems.keys() : new Set([0, n - 1])) for (const end of flag('end') ? [false, true] : [false]) jobs.push({ id, i, end, html: displayDocument(built.js, spec.problems[i].params), steps: end ? spec.problems[i].proof : [] });
}
const todo = jobs.map((j, k) => [j, k]);
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let next; (next = todo.shift());) {
    const [j, k] = next;
    try {
      const r = await stage.play(j.html, j.steps);
      const bad = [...r.after.errors, ...r.stepErrors];
      if (bad.length) console.log(`${j.id} ${j.i + 1}: ${bad.slice(0, 2).join('; ')}`);
      const left = [...new Set((r.rest.text + r.after.text).match(/\p{Extended_Pictographic}/gu) ?? [])].filter(e => !/[\u2190-\u21ff\u2700-\u27bf©®™]/.test(e));
      if (left.length) console.log(`${j.id} ${j.i + 1}: still an emoji on screen: ${left.join(' ')}`);
      shots[k] = { name: `${j.id} ${j.i + 1}${j.end ? ' end' : ''}`, png: r.png };
    } catch (e) { console.log(`${j.id} ${j.i + 1}: ${e.message}`); }
  }
}));
await stage.close();
const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, headless: true, executablePath: process.env.LUMINA_CHROME_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1500, height: 900 } }), all = shots.filter(Boolean), PER = 12;
for (let s = 0; s * PER < all.length; s++) {
  await page.setContent(`<body style="margin:6px;background:#0b1224;color:#e2e8f0;font:14px sans-serif;display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${all.slice(s * PER, (s + 1) * PER).map(x => `<div>${x.name}<img style="width:100%;display:block" src="data:image/png;base64,${x.png.toString('base64')}"></div>`).join('')}</body>`);
  await page.screenshot({ path: resolve(out, `sheet-${s + 1}.jpg`), type: 'jpeg', quality: 82, fullPage: true });
}
await browser.close(); await server.close();
console.log(`${all.length} screens on ${Math.ceil(all.length / PER)} sheets in ${out}`);
