// Studio eval: play every problem of every studio plan in the real tester, in headless Chromium, and look at it.
// The plan gate (`studioPlan.test.ts`) reads the plan's data; this reads the screen. Free: no model call (plans are
// filled by code). Needs the dev server on :3000 (it hot-reloads the working tree) and playwright-core outside the repo.
//
// Per item it checks, in order:
//   look     the first screen: words that spill out of the card, words drawn under 12 px, controls under 40 px,
//            words in one picture that sit on top of each other
//   wrong    the kit's wrong answer + Check: the item says "not quite", and a set item on a working model shows its
//            results (no "?" left on the board); then Try again unlocks the item
//   help     pulling help changes the screen (more drawn, not only words)
//   simplify pulling simplify puts an easier practice item on screen, its right answer is accepted, and the full
//            item comes back
//   right    the kit's right answer (computed from the served item, never stored) is accepted
//
// Usage (from my-tutoring-app/):
//   node scripts/studio-eval.mjs [--plan=a,b | --all] [--problems=0,1] [--headed]
//     default: every plan whose JSON changed since its last sweep (ledger hash)
//   node scripts/studio-eval.mjs --sheet          rebuild qa/studio/eval/sheet.html from the runs
// Env: PLAYWRIGHT_CORE=<path to a playwright-core install> (npm install playwright-core@1.52.0 in a scratchpad, never
// the project); LUMINA_CHROME_PATH (default: the cached chromium-1169); LUMINA_URL (default http://localhost:3000).
// Output: qa/studio/eval/ledger.json (one row per plan), runs/<plan>.json (every finding), shots/<plan>-p<n>-i<m>-<stage>.png.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { NO_USB_SCAN } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const ROOT = process.cwd();
const arg = name => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const flag = name => process.argv.includes(`--${name}`);
const PLANS_DIR = join(ROOT, 'src/components/lumina/service/core/practice-studio/plans');
const OUT = join(ROOT, 'qa/studio/eval');
const SHOTS = join(OUT, 'shots'), RUNS = join(OUT, 'runs');
const LEDGER = join(OUT, 'ledger.json');
mkdirSync(SHOTS, { recursive: true }); mkdirSync(RUNS, { recursive: true });
const ledger = existsSync(LEDGER) ? JSON.parse(readFileSync(LEDGER, 'utf8')) : {};
const planHash = id => createHash('sha1').update(readFileSync(join(PLANS_DIR, `${id}.json`))).digest('hex').slice(0, 12);

// ── The contact sheet ───────────────────────────────────────────────────────────────────────────────────────────
function sheet() {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rows = Object.entries(ledger).sort(([a], [b]) => a.localeCompare(b)).map(([id, r]) => {
    const run = existsSync(join(RUNS, `${id}.json`)) ? JSON.parse(readFileSync(join(RUNS, `${id}.json`), 'utf8')) : null;
    const shots = (run?.items ?? []).filter(i => i.problem === 0).map(i => `<figure><img src="shots/${esc(i.shots.start)}" loading="lazy"><figcaption>${esc(i.role)}: ${esc(i.prompt)}</figcaption></figure>`).join('');
    const finds = (run?.findings ?? []).map(f => `<li class="${f.severity}">${esc(f.where)}: ${esc(f.what)}</li>`).join('');
    return `<section><h2>${esc(id)} <span class="${r.status}">${esc(r.status)}</span></h2><p>${esc(r.checked)} · ${r.blocking} blocking, ${r.major} major, ${r.minor} minor</p><ul>${finds || '<li>No findings.</li>'}</ul><div class="shots">${shots}</div></section>`;
  }).join('\n');
  writeFileSync(join(OUT, 'sheet.html'), `<!doctype html><meta charset="utf-8"><title>Studio eval</title><style>body{font:14px system-ui;background:#0f172a;color:#e2e8f0;margin:24px}section{border-top:1px solid #334155;padding:12px 0}.shots{display:flex;gap:8px;overflow-x:auto}figure{margin:0;width:300px;flex:none}img{width:300px;border:1px solid #334155}figcaption{font-size:11px;color:#94a3b8}.blocking{color:#f87171}.major{color:#fbbf24}.minor{color:#94a3b8}.clean{color:#34d399}.heal{color:#fbbf24}.blocked{color:#f87171}</style><h1>Studio plans: played in the tester</h1>${rows}`);
  console.log(`sheet: ${join(OUT, 'sheet.html')}`);
}
if (flag('sheet')) { sheet(); process.exit(0); }

// ── Which plans ─────────────────────────────────────────────────────────────────────────────────────────────────
const allIds = readdirSync(PLANS_DIR).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')).sort();
const ids = arg('plan') ? arg('plan').split(',') : flag('all') ? allIds : allIds.filter(id => ledger[id]?.hash !== planHash(id));
if (!ids.length) { console.log('Every plan was swept at its current hash. Pass --all or --plan=<id>.'); process.exit(0); }
const onlyProblems = arg('problems')?.split(',').map(Number);

// ── The kit's own answers, from the served items (vite runner: the same TS the app runs) ─────────────────────────
const vite = await import(pathToFileURL(join(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await vite.createServer({ configFile: false, root: ROOT, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  resolve: { alias: { '@': resolve(ROOT, 'src'), 'server-only': resolve(ROOT, 'vitest.stubs/server-only.ts') } } });
const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
const kit = await runner.import('/src/components/lumina/service/agent-kit/surfaces.ts');
const taps = (item, right) => kit.surfaceTaps(item, right ? kit.rightAnswer(item) : kit.wrongAnswer(item), 'Check');

// ── Browser ─────────────────────────────────────────────────────────────────────────────────────────────────────
const PW = process.env.PLAYWRIGHT_CORE ?? '';
const CHROME = process.env.LUMINA_CHROME_PATH ?? 'C:/Users/xbox3/AppData/Local/ms-playwright/chromium-1169/chrome-win/chrome.exe';
const URL = process.env.LUMINA_URL ?? 'http://localhost:3000';
if (!PW || !existsSync(PW)) throw new Error(`playwright-core not found at '${PW}'; set PLAYWRIGHT_CORE`);
const { chromium } = createRequire(import.meta.url)(PW);
const browser = await chromium.launch({ executablePath: CHROME, headless: !flag('headed'), args: [NO_USB_SCAN, '--disable-audio-output', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
page.setDefaultTimeout(8000);
let stage = '';
const wait = ms => page.waitForTimeout(ms);

async function openTester() {
  await page.goto(`${URL}/lumina`, { waitUntil: 'domcontentloaded' });
  await wait(4000); // a click before React hydrates is swallowed
  await page.getByText('Developer Tools', { exact: true }).first().click();
  for (let i = 0; i < 10 && !(await page.locator('[data-plan-card]').count()); i++) {
    await page.getByText('Practice Studio', { exact: true }).first().click().catch(() => {});
    await wait(1500);
  }
  if (!(await page.locator('[data-plan-card]').count())) throw new Error('the Practice Studio tester did not open');
  // The app's fixed top bar would cover the top of every screenshot.
  await page.addStyleTag({ content: 'header, [class*="fixed"][class*="top-0"], [class*="sticky"][class*="top-0"] { position: static !important; }' });
}

/** Build one problem of one plan and return the items the server sent. */
async function build(planId, problem) {
  // The tester opens on the plan gallery: a card opens the plan on problem 1, and the problem buttons rebuild it.
  const post = () => page.waitForResponse(r => r.url().endsWith('/api/lumina') && r.request().method() === 'POST', { timeout: 120000 });
  let res;
  if (!(await page.locator(`[data-open-plan="${planId}"]`).count())) {
    const back = page.getByRole('button', { name: '← All studio plans', exact: true });
    if (await back.count()) await back.click();
    res = post();
    await page.locator(`[data-plan-card="${planId}"] > button`).click();
    if (problem !== 0) await res;
  }
  if (!res || problem !== 0) {
    res = post();
    await page.getByRole('radio', { name: `Problem ${problem + 1}`, exact: true }).click();
  }
  const body = await (await res).json();
  const data = body?.data ?? body;
  const items = data?.challenges ?? data?.data?.challenges;
  if (!Array.isArray(items) || !items.length) throw new Error(`no items in the build of ${planId} problem ${problem}`);
  await page.locator('[data-studio-prompt]').first().waitFor({ timeout: 30000 });
  await wait(500);
  return items;
}

const card = () => page.locator('[data-studio-prompt]').first().locator('xpath=ancestor::div[contains(@class,"rounded")][last()]');
const prompt = async () => (await page.locator('[data-studio-prompt]').first().textContent())?.trim() ?? '';
const studioHtml = () => page.locator('[data-pip-object="workspace"]').first().innerHTML();
const feedback = async () => (await page.locator('[data-pip-object="workspace"]').first().innerText()).match(/CORRECT|NOT QUITE/)?.[0] ?? null;
const button = name => page.getByRole('button', { name, exact: true });
async function clickIf(name) { const b = button(name); if (await b.count() && await b.first().isEnabled()) { await b.first().click(); await wait(700); return true; } return false; }

async function play(item, right) {
  for (const t of taps(item, right)) {
    if (t.type === 'touch') await page.locator(`[data-pip-object="${t.target}"]`).first().click({ timeout: 5000 });
    else await button('Check').first().click({ timeout: 5000 });
    await wait(120);
  }
  await wait(900);
  return feedback();
}

/** What the child sees, measured: words out of the card, small words, small controls, words on top of words. */
const look = () => page.evaluate(() => {
  const host = document.querySelector('[data-studio-prompt]')?.closest('[class*="rounded"]')?.parentElement?.closest('[class*="rounded"]') ?? document.body;
  const box = host.getBoundingClientRect(), out = [];
  const seen = el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  for (const el of host.querySelectorAll('*')) {
    if (!seen(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.right > box.right + 2 || r.left < box.left - 2) out.push({ severity: 'major', what: `spills out of the card: <${el.tagName.toLowerCase()}> "${(el.textContent ?? '').trim().slice(0, 40)}"` });
  }
  for (const t of host.querySelectorAll('svg text')) {
    if (!seen(t) || !(t.textContent ?? '').trim()) continue;
    const h = t.getBoundingClientRect().height;
    if (h < 12 && /[A-Za-z0-9]/.test(t.textContent)) out.push({ severity: 'minor', what: `small words in a picture (${h.toFixed(1)} px): "${t.textContent.trim().slice(0, 30)}"` });
  }
  for (const svg of host.querySelectorAll('svg')) {
    const ts = [...svg.querySelectorAll('text')].filter(t => seen(t) && /\S/.test(t.textContent ?? '')).map(t => ({ t: t.textContent.trim(), r: t.getBoundingClientRect() }));
    for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
      const a = ts[i].r, b = ts[j].r, w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 0 && h > 0 && w * h > 0.3 * Math.min(a.width * a.height, b.width * b.height) && /[A-Za-z0-9]/.test(ts[i].t + ts[j].t))
        out.push({ severity: 'major', what: `words on top of each other in a picture: "${ts[i].t.slice(0, 20)}" and "${ts[j].t.slice(0, 20)}"` });
    }
  }
  for (const b of host.querySelectorAll('button, [role="button"]')) {
    if (!seen(b) || b.closest('[aria-label="Lever bench"]')) continue;
    const r = b.getBoundingClientRect();
    if (Math.min(r.width, r.height) < 40) out.push({ severity: 'minor', what: `small control (${Math.round(r.width)}x${Math.round(r.height)}): "${(b.getAttribute('aria-label') ?? b.textContent ?? '').trim().slice(0, 30)}"` });
  }
  const seenWhat = new Set();
  return out.filter(f => !seenWhat.has(f.what) && seenWhat.add(f.what));
});

async function shot(name) {
  const el = page.locator('[data-studio-prompt]').first().locator('xpath=ancestor::*[.//*[@data-pip-object="workspace"]][1]');
  await (await el.count() ? el.first() : page).screenshot({ path: join(SHOTS, name) }).catch(() => page.screenshot({ path: join(SHOTS, name) }));
  return name;
}

/** Pull one lever on the bench; true when its button was there to press. */
async function pull(id) {
  const b = page.locator(`[data-bench-lever="${id}"] button`);
  if (!(await b.count()) || !(await b.first().isEnabled())) return false;
  // The bench sits beside the item and may be folded away or off screen: press its button through the DOM.
  await b.first().evaluate(el => el.click()); await wait(1200); return true;
}

/** Bring the build to item `i` by playing the right answer on every item before it. */
async function reach(items, i) {
  for (let k = 0; k < i; k++) {
    if (await play(items[k], true) !== 'CORRECT') throw new Error(`could not pass item ${k + 1} to reach item ${i + 1}`);
    await clickIf('Next challenge');
    await page.waitForFunction(p => document.querySelector('[data-studio-prompt]')?.textContent?.trim() !== p, items[k].prompt, { timeout: 10000 }).catch(() => {});
  }
}

await openTester();
for (const id of ids) {
  const plan = JSON.parse(readFileSync(join(PLANS_DIR, `${id}.json`), 'utf8'));
  const findings = [], played = [];
  const add = (severity, where, what) => findings.push({ severity, where, what });
  const problems = (onlyProblems ?? plan.problems.map((_, n) => n)).filter(n => n < plan.problems.length);
  console.error(`${id}: ${problems.length} problem(s)`);
  for (const p of problems) {
    let items;
    try { items = await build(id, p); } catch (e) { add('blocking', `problem ${p + 1}`, `did not build: ${e.message}`); continue; }
    for (let i = 0; i < items.length; i++) {
      const item = items[i], where = `problem ${p + 1} item ${i + 1} (${plan.steps[i]?.role ?? item.surface})`;
      const rec = { problem: p, index: i, role: plan.steps[i]?.role, prompt: item.prompt, surface: item.surface, shots: {}, results: {} };
      played.push(rec);
      try {
        stage = 'reach'; if (i > 0) { items = await build(id, p); await reach(items, i); }
        if (await prompt() !== item.prompt.trim()) add('blocking', where, `the screen shows another item: "${(await prompt()).slice(0, 60)}"`);
        rec.shots.start = await shot(`${id}-p${p}-i${i}-start.png`);
        for (const f of await look()) add(f.severity, where, f.what);

        // A wrong answer: the item says so, and a model shows what happened.
        stage = 'wrong'; const wrong = await play(item, false);
        rec.results.wrong = wrong;
        if (wrong !== 'NOT QUITE') add('blocking', where, `the kit's wrong answer was not marked wrong (${wrong ?? 'no verdict on screen'})`);
        if (item.surface === 'set' && item.board?.kind === 'system') {
          const board = await page.locator('[data-studio-system]').first().innerText().catch(() => '');
          if (/(^|\s)\?(\s|$)/.test(board)) add('major', where, 'after Check the model still shows "?": the child cannot see what the wrong answer did');
        }
        rec.shots.wrong = await shot(`${id}-p${p}-i${i}-wrong.png`);
        stage = 'try again'; if (!(await clickIf('Try again'))) add('major', where, 'no Try again after a wrong answer');

        // Help: the screen shows more.
        const levers = item.levers ?? [];
        const help = levers.find(l => l.kind === 'help'), simpler = levers.find(l => l.kind === 'simplify');
        if (help) {
          stage = 'help';
          const before = await studioHtml();
          if (!(await pull(help.id))) add('major', where, `could not pull ${help.id} on the bench`);
          else if (await studioHtml() === before) add('major', where, 'pulling help changed nothing on screen');
          rec.shots.help = await shot(`${id}-p${p}-i${i}-help.png`);
        }
        // Simplify: an easier practice item, solved, then the full item back.
        if (simpler) {
          stage = 'simplify';
          if (!(await pull(simpler.id))) add('major', where, `could not pull ${simpler.id} on the bench`);
          else {
            const practice = await page.locator('[data-bench-practice]').count();
            if (!practice) add('major', where, 'pulling simplify put no practice item on screen');
            rec.shots.simplify = await shot(`${id}-p${p}-i${i}-simplify.png`);
            await clickIf('Clear');
            const solved = await play(simpler.item, true);
            rec.results.simplify = solved;
            if (solved !== 'CORRECT') add('blocking', where, `the simplify item's right answer was not accepted (${solved ?? 'no verdict'})`);
            await clickIf('Next challenge');
            await wait(800);
            if (await prompt() !== item.prompt.trim()) add('major', where, `after the practice item the full item did not come back (screen: "${(await prompt()).slice(0, 50)}")`);
          }
        }
        // The right answer, from a clean board.
        stage = 'right';
        await clickIf('Clear');
        const right = await play(item, true);
        rec.results.right = right;
        if (right !== 'CORRECT') add('blocking', where, `the kit's right answer was not accepted (${right ?? 'no verdict'})`);
        rec.shots.right = await shot(`${id}-p${p}-i${i}-right.png`);
      } catch (e) { add('blocking', where, `the probe stopped at ${stage}: ${e.message.split('\n')[0]}`); }
      console.error(`  p${p + 1} i${i + 1}: ${JSON.stringify(rec.results)}`);
    }
  }
  const count = s => findings.filter(f => f.severity === s).length;
  const status = count('blocking') ? 'blocked' : count('major') ? 'heal' : 'clean';
  writeFileSync(join(RUNS, `${id}.json`), JSON.stringify({ id, hash: planHash(id), checked: new Date().toISOString(), findings, items: played }, null, 2));
  ledger[id] = { hash: planHash(id), checked: new Date().toISOString(), status, blocking: count('blocking'), major: count('major'), minor: count('minor'),
    top: findings.filter(f => f.severity !== 'minor').slice(0, 5).map(f => `${f.where}: ${f.what}`) };
  writeFileSync(LEDGER, JSON.stringify(ledger, null, 2));
  console.log(`${id}: ${status} (${count('blocking')} blocking, ${count('major')} major, ${count('minor')} minor)`);
}
await browser.close();
await server.close();
sheet();
