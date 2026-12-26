// Measures the first screen of every problem of the given canvases against Bedtime Bear's bar (PRINCIPLES.md 5): the
// words printed on screen, how many things can be touched and the smallest of them. Free, no model call; needs Chromium
// (LUMINA_CHROME_PATH). The ideas and ask lengths are held by playIdeas.test.ts; this is the part only a browser sees.
//   node qa/canvas/ladder/fit-screens.mjs <id,id,...> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as vite from 'vite';
const root = process.cwd();
const ids = process.argv[2].split(',');
const out = process.argv[3];
const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
const res = {};
try {
  const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
  const { compileDisplay, MAX_SPEC_SOURCE } = await runner.import('/src/components/lumina/service/gen-display/compile.ts');
  const { displayDocument } = await runner.import('/src/components/lumina/service/gen-display/document.ts');
  const { CanvasStage } = await runner.import('/src/components/lumina/service/agent-kit/canvas/stage.ts');
  const stage = new CanvasStage();
  const inspect = page => page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('#root *'));
    const touch = all.filter(el => { const c = getComputedStyle(el).cursor; return /pointer|grab|move|crosshair/.test(c) && getComputedStyle(el).pointerEvents !== 'none'; });
    const top = touch.filter(el => !touch.some(o => o !== el && o.contains(el)));
    const vis = top.map(el => el.getBoundingClientRect()).filter(r => r.width > 2 && r.height > 2);
    const text = (document.querySelector('#root')?.innerText ?? '').replace(/\s+/g, ' ').trim();
    const svgText = Array.from(document.querySelectorAll('#root text')).map(t => t.textContent.trim()).filter(Boolean);
    return { touch: vis.length, minSide: vis.length ? Math.round(Math.min(...vis.map(r => Math.min(r.width, r.height)))) : null, text, svgText };
  });
  for (const id of ids) {
    try {
      const spec = JSON.parse(readFileSync(resolve(root, 'qa/canvas/specs', id, 'spec.json'), 'utf8'));
      const c = compileDisplay(readFileSync(resolve(root, 'qa/canvas/specs', id, spec.program ?? 'program.tsx'), 'utf8'), { maxSource: MAX_SPEC_SOURCE });
      if (!c.ok) { res[id] = { error: c.errors.join(';') }; continue; }
      res[id] = [];
      for (const p of spec.problems.slice(0, 4)) {
        const r = await stage.play(displayDocument(c.js, p.params ?? {}), [], { inspect });
        res[id].push({ ask: p.ask, ...r.inspected });
      }
    } catch (e) { res[id] = { error: String(e).slice(0, 200) }; }
    writeFileSync(out, JSON.stringify(res, null, 1));
  }
  await stage.close();
} finally { await server.close(); }
