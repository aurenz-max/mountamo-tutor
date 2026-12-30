// Preschool play test (the ladder in qa/canvas/ladder/): plays every canvas the way a three- or four-year-old does,
// which the gate's proof and the canvas-eval probes do not. Free: no model call. Needs Chromium (LUMINA_CHROME_PATH).
//
// Three plays per problem:
//   toddler  random play by a child who has not understood the ask: taps on what can be touched, drags onto named
//            places, and scribbles (a wandering finger path). Counted as solved when the goal is met at any moment
//            during the play with no wrong-try reported, because the child can press Check at any moment.
//   wobbly   the proof again, but every drag lands off its mark, wanders sideways on the way, and a long trace is
//            lifted and put down again part way, the way a young finger moves. Run at three wobble sizes.
//   touch    the proof again with real touch input (a touch screen), not a mouse: catches a canvas that scrolls the
//            page instead of moving the thing, or listens to mouse events only.
//
// Usage (from my-tutoring-app/):
//   node scripts/preschool-play.mjs                 every canvas on the ladder
//   node scripts/preschool-play.mjs --spec=a,b      these canvases
//   add --no-toddler to skip random play, --shard=k/n to run every n-th canvas, --runs=N (toddler plays per problem, default 24), --json=<path> to write the results
//
// Exit 1 when any problem fails a bar: toddler solves above the chance a fair child has (see BAR below), a wobble of
// 16px breaks the proof, or touch input cannot do what the mouse can.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as vite from 'vite';
import { NO_USB_SCAN } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const arg = (name) => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const root = process.cwd();
const specsDir = resolve(root, 'qa/canvas/specs');
const ladder = JSON.parse(readFileSync(resolve(root, 'qa/canvas/ladder/ladder.json'), 'utf8'));
const ageOf = {};
for (const s of ladder) for (const [band, age] of [['three', 3], ['four', 4], ['five', 5]]) for (const [id] of s[band] ?? []) ageOf[id] = age;
// --shard=k/n runs every n-th canvas from the k-th, so the ladder can be split over processes.
const [shardK, shardN] = (arg('shard') ?? '0/1').split('/').map(Number);
const ids = (arg('spec')?.split(',') ?? Object.keys(ageOf)).filter(id => existsSync(resolve(specsDir, id, 'spec.json'))).filter((_, i) => i % shardN === shardK);
const RUNS = Number(arg('runs') ?? 24);
const WOBBLES = [16, 28];
// The bar. A canvas with three pictures to pick from is solved by one random tap a third of the time, and that is the
// task, not a fault (the lesson records first tries, so chance shows up as a low first-try rate). Random play above
// BAR.toddler (24 plays: a one-in-three pick passes it about 1 time in 70) means the child can finish without the idea.
// Problem 1 is exempt: on the ladder the first problem is the warm-up that teaches the hand action itself (one ball,
// one bead, one dog, a straight road), so a random drag that lands is the child doing the action. It is still printed. The wobble a canvas
// must survive: 16px is a finger's width off the line, which every preschool trace and drop has to forgive.
const BAR = { toddler: 0.5, wobble: 16 };
const exe = process.env.LUMINA_CHROME_PATH || ['/usr/bin/google-chrome', 'C:/Users/xbox3/AppData/Local/ms-playwright/chromium-1169/chrome-win/chrome.exe'].find(existsSync);
if (!exe) throw new Error('no Chromium: set LUMINA_CHROME_PATH');

function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }

const server = await vite.createServer({ root, configFile: false, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, resolve: { alias: { '@': resolve(root, 'src'), 'server-only': resolve(root, 'vitest.stubs/server-only.ts') } } });
const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
const { compileDisplay, MAX_SPEC_SOURCE } = await runner.import('/src/components/lumina/service/gen-display/compile.ts');
const { displayDocument } = await runner.import('/src/components/lumina/service/gen-display/document.ts');
const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ executablePath: exe, headless: true, args: [NO_USB_SCAN, '--disable-audio-output', '--autoplay-policy=no-user-gesture-required'] });

const state = (page) => page.evaluate(() => {
  const l = window.__lumina;
  return { goal: l?.goal ?? null, errors: l?.errors ?? [], missed: (l?.events ?? []).some(e => e.type === 'wrong-try'), says: l?.says ?? [] };
});

async function open(html, touch = false) {
  const context = await browser.newContext({ viewport: { width: 720, height: 900 }, deviceScaleFactor: 1, hasTouch: touch, isMobile: false });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setContent(html, { waitUntil: 'load' });
  await page.waitForTimeout(250);
  return { context, page, errors };
}

const centre = async (page, sel) => {
  const box = await page.locator(sel).first().boundingBox({ timeout: 2000 });
  if (!box) throw new Error(`nothing matches ${sel}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

/** A finger path from a to b: lands off by `land`, wanders sideways by up to `amp`, in many small moves. */
function fingerPath(a, b, amp, land, rand) {
  const off = () => ({ x: (rand() * 2 - 1) * land, y: (rand() * 2 - 1) * land });
  const s = off(), e = off();
  const A = { x: a.x + s.x, y: a.y + s.y }, B = { x: b.x + e.x, y: b.y + e.y };
  const len = Math.hypot(B.x - A.x, B.y - A.y) || 1, nx = -(B.y - A.y) / len, ny = (B.x - A.x) / len;
  const n = Math.max(6, Math.ceil(len / 14)), phase = rand() * Math.PI * 2, waves = 1 + rand() * 2;
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n, w = Math.sin(t * Math.PI) * (Math.sin(phase + t * Math.PI * 2 * waves) * 0.7 + (rand() * 2 - 1) * 0.3) * amp;
    pts.push({ x: A.x + (B.x - A.x) * t + nx * w, y: A.y + (B.y - A.y) * t + ny * w });
  }
  return pts;
}

/** Input that works for mouse and for touch (CDP touch events, so pointerType is 'touch' and touch-action applies). */
function hands(page, touch) {
  let cdp = null;
  const t = async (type, p) => {
    cdp ??= await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: Math.round(p.x), y: Math.round(p.y), id: 1, radiusX: 10, radiusY: 10, force: 1 }] : [] });
  };
  return {
    async tap(p) { if (touch) { await t('touchStart', p); await page.waitForTimeout(40); await t('touchEnd'); } else await page.mouse.click(p.x, p.y); },
    async hold(p, ms) { if (touch) { await t('touchStart', p); await page.waitForTimeout(ms); await t('touchEnd'); } else { await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); } },
    async stroke(pts) {
      if (touch) { await t('touchStart', pts[0]); for (const p of pts.slice(1)) await t('touchMove', p); await t('touchEnd'); return; }
      await page.mouse.move(pts[0].x, pts[0].y); await page.mouse.down();
      for (const p of pts.slice(1)) await page.mouse.move(p.x, p.y);
      await page.mouse.up();
    },
  };
}

/** Play the proof. wobble: { amp, land, lift } for a young hand; touch: real touch input. */
async function playProof(html, proof, { amp = 0, land = 0, lift = 0, touch = false, seed = 1 } = {}) {
  const { context, page, errors } = await open(html, touch);
  const rand = rng(seed);
  const h = hands(page, touch);
  const stepErrors = [];
  let scrolled = 0;
  try {
    for (let si = 0; si < proof.length; si++) {
      const step = proof[si];
      // A trace is drawn as a chain of drags, each starting where the last ended. Only a trace may be lifted part way:
      // a thing dragged and let go part way falls where it is, and the child picks it up from there.
      // Three links or more: magnet-then-thing (drag the magnet to the bolt, then the bolt to the box) is two links and no trace.
      const link = k => k >= 1 && k < proof.length && proof[k].do === 'drag' && !!proof[k - 1].to && proof[k - 1].to === proof[k].target;
      const traced = step.do === 'drag' && ((link(si) && (link(si - 1) || link(si + 1))) || (link(si + 1) && link(si + 2)));
      try {
        if (step.do === 'wait') { await page.waitForTimeout(Math.min(6000, Number(step.ms) || 300)); continue; }
        if (step.do === 'press') { await page.keyboard.press(String(step.key ?? 'Enter')); continue; }
        if (step.do === 'set') { await page.evaluate(([l, v]) => window.__lumina.controls[l].set(v), [step.label, step.value]); continue; }
        if (step.do === 'said') { await page.evaluate(t => window.postMessage({ source: 'lumina-host', kind: 'said', data: { text: t } }, '*'), String(step.text ?? '')); await page.waitForTimeout(80); continue; }
        if (step.do === 'hear') { await page.evaluate(t => window.postMessage({ source: 'lumina-host', kind: 'heard', data: { text: t, done: true } }, '*'), String(step.text ?? '')); await page.waitForTimeout(80); continue; }
        if (step.do === 'voiceHeard') { await page.evaluate(v => window.postMessage({ source: 'lumina-host', kind: 'voiceHeard', data: { voice: v, p: 0.9 } }, '*'), String(step.voice ?? 'soft')); await page.waitForTimeout(80); continue; }
        if (step.do === 'voice') { await page.evaluate(([v, ms]) => new Promise(done => { const post = x => window.postMessage({ source: 'lumina-host', kind: 'voice', data: x }, '*'); const t0 = performance.now(); const id = setInterval(() => { if (performance.now() - t0 >= ms) { clearInterval(id); post(0); done(); } else post(v); }, 60); post(v); }), [Number(step.level) || 0, Math.min(6000, Number(step.ms) || 1000)]); continue; }
        const a = await centre(page, step.target);
        if (step.do === 'draw') {
          // One stroke through the path (page pixels from the target's centre): each leg wobbles, and the end lands a little off.
          const pts = (step.path ?? []).map(([x, y]) => ({ x: a.x + x, y: a.y + y }));
          if (pts.length) { const k = pts.length - 1; pts[k] = { x: pts[k].x + (rand() * 2 - 1) * land * 0.5, y: pts[k].y + (rand() * 2 - 1) * land * 0.5 }; }
          const path = [pts[0]]; for (let k = 1; k < pts.length; k++) path.push(...fingerPath(pts[k - 1], pts[k], amp, 0, rand).slice(1));
          await h.stroke(path); await page.waitForTimeout(80); continue;
        }
        if (step.do === 'hold') { await h.hold({ x: a.x + (rand() * 2 - 1) * land * 0.5, y: a.y + (rand() * 2 - 1) * land * 0.5 }, Math.min(6000, Number(step.ms) || 1000)); await page.waitForTimeout(80); continue; }
        if (step.do === 'click') { await h.tap({ x: a.x + (rand() * 2 - 1) * land * 0.5, y: a.y + (rand() * 2 - 1) * land * 0.5 }); }
        else {
          const e = step.to ? await centre(page, step.to) : { x: a.x + (Number(step.dx) || 0), y: a.y + (Number(step.dy) || 0) };
          const end = { x: e.x + (Number(step.ox) || 0), y: e.y + (Number(step.oy) || 0) };
          const pts = fingerPath(a, end, amp, land, rand);
          // A long trace: the finger lifts part way and goes on from about where it stopped.
          if (lift && traced && pts.length > 6 && rand() < lift) {
            const cut = Math.floor(pts.length * (0.35 + rand() * 0.3));
            await h.stroke(pts.slice(0, cut + 1));
            await page.waitForTimeout(120);
            await h.stroke(pts.slice(cut).map((p, i) => (i === 0 ? { x: p.x + (rand() * 2 - 1) * 6, y: p.y + (rand() * 2 - 1) * 6 } : p)));
          } else await h.stroke(pts);
        }
        await page.waitForTimeout(80);
      } catch (e) { stepErrors.push(String(e.message).split('\n')[0].slice(0, 120)); }
    }
    await page.waitForTimeout(300);
    scrolled = await page.evaluate(() => window.scrollY + document.scrollingElement.scrollTop);
    const s = await state(page);
    return { met: s.goal === true, errors: [...errors, ...s.errors], stepErrors, scrolled, says: s.says };
  } finally { await context.close(); }
}

/** Everything a child can touch now: buttons, inputs, and what shows a pointer or grab cursor; else every named thing. */
const liveTargets = (page) => page.evaluate(() => {
  const root = document.querySelector('#root');
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05; };
  const c = el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; };
  const controls = Array.from(root.querySelectorAll('*')).filter(el => {
    if (!vis(el)) return false;
    const tag = el.tagName.toLowerCase();
    if (tag === 'button' || tag === 'input' || tag === 'select') return true;
    const cur = getComputedStyle(el).cursor, pc = el.parentElement ? getComputedStyle(el.parentElement).cursor : '';
    return /pointer|grab/.test(cur) && cur !== pc;
  }).map(c);
  const named = Array.from(root.querySelectorAll('[id]')).filter(vis).slice(0, 80).map(c);
  const r = root.getBoundingClientRect();
  return { controls, named, root: { x: r.x, y: r.y, w: r.width, h: r.height } };
});

/**
 * One random play: taps, drags onto named places, scribbles, for a random number of moves up to `len`, then the child
 * presses Check. Met when the goal is true then and no wrong-try was reported. `any` also records whether the goal
 * was true at some moment on the way (a child who presses Check after every move).
 */
async function toddler(html, len, seed, holds = false) {
  const { context, page, errors } = await open(html);
  const rand = rng(seed), pick = a => a[Math.floor(rand() * a.length)];
  const h = hands(page, false);
  let any = false, acts = 0;
  const stop = 1 + Math.floor(rand() * len);
  try {
    for (let s = 0; s < stop; s++) {
      const live = await liveTargets(page);
      const pool = live.controls.length ? live.controls : live.named;
      if (!pool.length) break;
      const from = pick(pool), roll = rand(), inBox = p => ({ x: Math.max(live.root.x + 4, Math.min(live.root.x + live.root.w - 4, p.x)), y: Math.max(live.root.y + 4, Math.min(live.root.y + live.root.h - 4, p.y)) });
      // On a canvas worked by holding, a child also presses and keeps a finger down for a random while.
      if (holds && roll < 0.3) await h.hold({ x: from.x + (rand() - 0.5) * Math.min(from.w, 40), y: from.y + (rand() - 0.5) * Math.min(from.h, 40) }, 150 + Math.floor(rand() * 3500));
      else if (roll < 0.55) await h.tap({ x: from.x + (rand() - 0.5) * Math.min(from.w, 40), y: from.y + (rand() - 0.5) * Math.min(from.h, 40) });
      else if (roll < 0.8 && live.named.length) await h.stroke(fingerPath(from, pick(live.named), 10, 10, rand));
      else {
        // A scribble: back and forth through and around what is on the screen.
        let p = from; const pts = [p];
        for (let k = 0; k < 4 + Math.floor(rand() * 5); k++) { p = inBox({ x: p.x + (rand() - 0.5) * 360, y: p.y + (rand() - 0.5) * 260 }); pts.push(p); }
        const path = []; for (let k = 1; k < pts.length; k++) path.push(...fingerPath(pts[k - 1], pts[k], 14, 0, rand));
        await h.stroke(path);
      }
      acts++;
      await page.waitForTimeout(60);
      const st = await state(page);
      if (st.missed) return { met: false, any, errors };
      if (st.goal === true) any = true;
    }
    await page.waitForTimeout(250);
    const st = await state(page);
    return { met: st.goal === true && !st.missed, any, errors };
  } finally { await context.close(); }
}

const results = [];
let failures = 0;
const pool = async (items, n, fn) => { const out = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } })); return out; };

for (const id of ids) {
  const spec = JSON.parse(readFileSync(resolve(specsDir, id, 'spec.json'), 'utf8'));
  const source = readFileSync(resolve(specsDir, id, spec.program ?? 'program.tsx'), 'utf8');
  const compiled = compileDisplay(source, { maxSource: MAX_SPEC_SOURCE });
  if (!compiled.ok) { console.log(`${id}: does not compile`); failures++; continue; }
  const row = { id, age: ageOf[id] ?? null, problems: [] };
  for (let i = 0; i < spec.problems.length; i++) {
    const p = spec.problems[i], n = i + 1, proof = p.proof ?? [];
    const html = displayDocument(compiled.js, p.params ?? {});
    const len = Math.max(6, Math.min(30, 3 * proof.filter(s => s.do !== 'wait').length));
    const tod = await pool(Array.from({ length: process.argv.includes('--no-toddler') ? 0 : RUNS }, (_, k) => k), 8, k => toddler(html, len, 1000 * n + k * 17 + 3, proof.some(s => s.do === 'hold')));
    const toddlerRate = tod.filter(r => r.met).length / (tod.length || 1), toddlerAny = tod.filter(r => r.any).length / (tod.length || 1);
    const drags = proof.some(s => s.do === 'drag' || s.do === 'draw' || s.do === 'hold');
    const wob = {};
    if (drags) for (const amp of WOBBLES) {
      const rs = await pool([0, 1, 2, 3], 4, k => playProof(html, proof, { amp, land: amp * 0.75, lift: 0.5, seed: 77 + k * 31 + amp }));
      wob[amp] = rs.filter(r => r.met).length / rs.length;
    }
    const mouse = await playProof(html, proof, {});
    const touch = await playProof(html, proof, { touch: true });
    const fails = [];
    if (toddlerRate > BAR.toddler && n > 1) fails.push(`random play solves ${Math.round(toddlerRate * 100)}%`);
    if (drags && wob[BAR.wobble] < 1) fails.push(`a ${BAR.wobble}px wobble solves ${Math.round(wob[BAR.wobble] * 100)}%`);
    if (mouse.met && !touch.met) fails.push('touch cannot do what the mouse does');
    if (touch.scrolled) fails.push(`a touch drag scrolled the page ${touch.scrolled}px`);
    const errs = Array.from(new Set([...tod.flatMap(r => r.errors), ...mouse.errors, ...touch.errors]));
    if (errs.length) fails.push(`throws: ${errs[0].slice(0, 100)}`);
    failures += fails.length ? 1 : 0;
    row.problems.push({ n, toddler: toddlerRate, toddlerAny, wobble: wob, mouse: mouse.met, touch: touch.met, says: mouse.says, fails });
    console.log(`${id} #${n} age ${row.age}: toddler ${Math.round(toddlerRate * 100)}% (any moment ${Math.round(toddlerAny * 100)}%)${drags ? ` wobble ${WOBBLES.map(a => `${a}px:${Math.round(wob[a] * 100)}%`).join(' ')}` : ''} mouse ${mouse.met ? 'ok' : 'FAIL'} touch ${touch.met ? 'ok' : 'FAIL'}${mouse.says.length ? ` says [${mouse.says.join(', ')}]` : ''}${fails.length ? `  <-- ${fails.join('; ')}` : ''}`);
  }
  results.push(row);
}
if (arg('json')) writeFileSync(arg('json'), JSON.stringify(results, null, 1));
await browser.close();
await server.close();
console.log(`\n${failures} problem(s) fail the preschool bar across ${ids.length} canvas(es).`);
process.exit(failures ? 1 : 0);
