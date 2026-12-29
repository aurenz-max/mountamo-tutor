#!/usr/bin/env node
// The pretend child: plays lessons in the labs as a child would, so the scorecard (scripts/lesson-scorecard.mjs) can find
// what goes wrong before Chris does. It answers through each activity's own journey row (liveJourneySpec.ts): real clicks,
// typing and spoken words through the stand-in microphone box. It never judges anything itself.
//
// Two ways to run it:
//
//   node scripts/pretend-child.mjs check <payload> [<payload> ...] [--out <dir>]
//     FREE. Each saved payload of the journey sweep (testing/w1-payloads/<name>.json, e.g. ten-frame.build) in the
//     boss-activities lab: one wrong answer, then the right one. Says, in a real browser, whether a child can play it and
//     whether the wrong try counted. No model is called.
//
//   node scripts/pretend-child.mjs lesson "<topic>" [--grade preschool] [--child mixed] [--minutes 12] [--out <dir>]
//                                                   [--record <cassette.json> | --replay <cassette.json>]
//     PAID unless --replay: one beta lesson in /lumina/lab/tutor-beta (the real planner, tutor agent and generators; Pip
//     is the stand-in voice, so no voice model). Chris approves every paid run (2026-12-29): never loop it, schedule it or
//     put it in a gate. --record keeps every /api/lumina answer of the run; --replay serves them back instead of the
//     server, so the same lesson can be played again for free after a fix to the app (not to the agent's prompts).
//     Each reply goes to the request that matches it (same body, same activity id, then order), so a replay drifts
//     less after an app change; a fix that changes what the planner or tutor would decide still needs a paid run.
//
// The child (--child): `mixed` (default) cycles over the items of the lesson: a wrong try then the right one; "I don't
// know" then the right one; 12 s of silence then the right one; the right one at once. `right` always answers right.
//
// Writes <out>/events.jsonl (the page's log plus the driver's notes) and <out>/end.png. Needs the dev server on :3000.
// Every Chromium launch uses the shared safe flags (testBrowser.mjs).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : dflt; };
const positional = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && argv[i - 1].startsWith('--')));
const [command, ...rest] = positional;
if (!['check', 'lesson'].includes(command) || !rest.length) {
  console.error('usage: pretend-child.mjs check <payload...> | lesson "<topic>" [--grade g] [--child mixed|right] [--record f | --replay f]');
  process.exit(2);
}
const APP = process.env.APP || 'http://localhost:3000';
const out = path.resolve(flag('out', `tmp-logs/pretend-child/${new Date().toISOString().replace(/[:.]/g, '-')}`));
fs.mkdirSync(out, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await chromium.launch({
  executablePath: process.env.LUMINA_CHROME_PATH || process.env.PW_CHROME || undefined,
  headless: true,
  args: [...TEST_BROWSER_ARGS],
});
const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await context.newPage();
const driverLog = [];
const t0 = Date.now();
// Driver notes on the page's own clock where the page is up (its log uses time since navigation).
const pageNow = async () => { try { return await page.evaluate(() => Math.round(performance.now())); } catch { return Date.now() - t0; } };
const note = async (event, rest = {}) => { driverLog.push({ t: await pageNow(), event, ...rest }); };
page.on('console', async m => {
  const text = m.text();
  const director = text.match(/^\[director\]\s+(\{.*\})$/s);
  if (director) { try { driverLog.push({ t: await pageNow(), event: 'director', ...JSON.parse(director[1]) }); } catch {} }
  else if (m.type() === 'error') driverLog.push({ t: Date.now() - t0, event: 'console-error', text: text.slice(0, 400) });
});
page.on('pageerror', e => driverLog.push({ t: Date.now() - t0, event: 'page-error', text: e.message.slice(0, 400) }));

// The cassette: every /api/lumina answer of a paid run, served back on a replay. Each answer is matched to the request
// that asks for it, not only to its place in line: the same request body first, then a request naming the same activity
// (instanceId, so a build-stream answer goes to its own piece), then the same action, then the next unserved answer of
// that endpoint. A replay after an app change, or after a warm-up call the lesson never used, drifts less this way.
const recordTo = flag('record'), replayFrom = flag('replay');
const cassette = replayFrom ? JSON.parse(fs.readFileSync(replayFrom, 'utf8')) : { entries: [] };
const bodyOf = (req) => { try { return JSON.parse(req.postData() || '{}'); } catch { return {}; } };
const keyOf = (req) => `${req.method()} ${new URL(req.url()).pathname} ${bodyOf(req).kind ?? ''}`;
const idsIn = (text) => [...new Set([...(text || '').matchAll(/"instanceId"\s*:\s*"([^"]+)"/g)].map(m => m[1]))];
const sigOf = (req) => ({ hash: crypto.createHash('sha1').update(req.postData() || '').digest('hex'), ids: idsIn(req.postData()), action: bodyOf(req).action ?? null });
const used = new Set();
const kindOf = (id) => id.match(/^beta-\d+-(.+)$/)?.[1];
const pick = (key, sig) => {
  const list = cassette.entries.filter(e => e.key === key);
  const open = list.filter(e => !used.has(e));
  // Cassettes from before 12-29 have no request recorded: an activity's id in the answer itself still places it.
  const names = (e, id) => e.req ? e.req.ids.includes(id) : e.body.includes(`"${id}"`);
  const tries = [
    ['same request', () => open.find(e => e.req?.hash === sig.hash)],
    ['same activity', () => sig.ids.length ? open.find(e => sig.ids.some(id => names(e, id))) : undefined],
    // The same activity built in another order has another number in its id: "beta-3-shape-tracer" is "beta-6-shape-tracer" on the tape.
    ['same kind of activity', () => sig.ids.length ? open.find(e => e.req?.ids.some(id => kindOf(id) && sig.ids.some(now => kindOf(now) === kindOf(id)))) : undefined],
    ['same action', () => sig.action ? open.find(e => e.req?.action === sig.action) : undefined],
    ['in order', () => open[0]],
    ['repeated', () => list[list.length - 1]],
  ];
  for (const [how, find] of tries) {
    const e = find();
    if (e) { used.add(e); return { e, how }; }
  }
  return { e: undefined, how: 'none' };
};
if (recordTo || replayFrom) {
  await page.route(/\/api\/lumina(\/|\?|$)/, async (route) => {
    const req = route.request(), key = keyOf(req), sig = sigOf(req);
    if (replayFrom) {
      const { e, how } = pick(key, sig);
      // How each answer was placed, so a drifting replay shows where it left the recorded lesson.
      driverLog.push({ t: Date.now() - t0, event: 'cassette-served', key, how });
      if (!e) { driverLog.push({ t: Date.now() - t0, event: 'cassette-miss', key }); return route.fulfill({ status: 503, body: '{"error":"not on the cassette"}' }); }
      // The answer names the activity by the id it had then.
      const was = e.req?.ids.find(id => kindOf(id)), now = sig.ids.find(id => kindOf(id) && kindOf(id) === kindOf(was ?? ''));
      return route.fulfill({ status: e.status, headers: { 'content-type': e.type }, body: was && now ? e.body.split(was).join(now) : e.body });
    }
    // No time limit: the lesson introduction and the planner take well over Playwright's default 30 s. A failure to
    // record never stops the lesson: the request goes through unrecorded and the cassette says so.
    try {
      const res = await route.fetch({ timeout: 0 });
      const body = await res.text();
      cassette.entries.push({ key, req: sig, status: res.status(), type: res.headers()['content-type'] || 'application/json', body });
      return route.fulfill({ response: res, body });
    } catch (e) {
      driverLog.push({ t: Date.now() - t0, event: 'cassette-not-recorded', key, reason: String(e.message ?? e).slice(0, 200) });
      return route.continue().catch(() => {});
    }
  });
}

const state = () => page.evaluate(() => window.__pretendChild?.state() ?? null);
// The child's words (the rhymes it may say) load with the page: wait for them, up to 15 s, before the first act.
const wordsReady = () => page.waitForFunction(() => window.__pretendChildWords === true, null, { timeout: 15000 }).catch(() => {});
const act = async (intent) => { await wordsReady(); return page.evaluate(i => window.__pretendChild?.act(i) ?? { ok: false, reason: 'no pretend child on the page' }, intent); };
const say = async (words) => {
  const box = page.locator('[data-lab-say]');
  await box.fill(words); await box.press('Enter');
  await note('child-say', { text: words });
};
/** A canvas page's own report, delivered from inside its frame as the page would send it. */
const reportFromFrame = async (inputs) => {
  const el = await page.$('iframe[data-canvas-frame]');
  const frame = await el?.contentFrame();
  if (!frame) return false;
  // A canvas checks itself only after the goal was unmet once (the child worked on it), as a running page reports.
  for (const a of inputs) await frame.evaluate(({ scene, goal }) => {
    if (goal) parent.postMessage({ source: 'lumina-display', kind: 'goal', data: false }, '*');
    if (scene !== undefined) parent.postMessage({ source: 'lumina-display', kind: 'scene', data: scene ?? null }, '*');
    parent.postMessage({ source: 'lumina-display', kind: 'goal', data: goal }, '*');
  }, a);
  return true;
};
const act2 = async (intent, byHand) => { await wordsReady(); return page.evaluate(([i, h]) => window.__pretendChild?.act(i, h) ?? { ok: false, reason: 'no pretend child on the page' }, [intent, byHand]); };
/** One answer, input by input. A control that enables after the input before it (a canvas's Check) gets a few seconds. */
const play = async (intent, byHand) => {
  const r = await act2(intent, byHand);
  if (!r.ok) return r;
  for (let i = 0; i < r.count; i++) {
    let st;
    for (let k = 0; k < 8; k++) {
      st = await page.evaluate(n => window.__pretendChild.step(n), i);
      if (st.ok || !/no enabled|on screen/.test(st.reason ?? '')) break;
      await sleep(500);
    }
    if (!st.ok) return { ok: false, reason: st.reason, performed: i };
    if (st.tap) { await page.mouse.click(st.tap.x, st.tap.y); await sleep(300); }
    for (const stroke of st.strokes ?? []) {
      await page.mouse.move(stroke[0].x, stroke[0].y); await page.mouse.down();
      for (const p of stroke.slice(1)) await page.mouse.move(p.x, p.y, { steps: 2 });
      await page.mouse.up(); await sleep(200);
    }
    if (st.said) await say(st.said);
    if (st.frame) await reportFromFrame([st.frame]);
    if (st.skipped) { await note('cannot-play', { reason: `the page cannot perform ${st.skipped} yet` }); return { ok: false, reason: `cannot perform ${st.skipped}` }; }
  }
  return { ok: true };
};
/** Marks when the child's answer is complete (the last tap or word), which is what Pip's reply time is measured from. */
const finish = async (r) => { if (r.ok) await note('child-done'); return r; };
/** By hand where the item takes it, as a young child would; said instead when the hand path finds nothing to touch. */
const answer = async (intent) => {
  const r = await finish(await play(intent, true));
  if (r.ok || r.performed) return r;
  await note('by-hand-failed', { intent, reason: r.reason });
  // "How did you know?" is open after a right answer: it has no key and no journey input, so the child explains.
  if (/no current item .*~how/.test(r.reason ?? '')) { await say('I counted them one by one'); return finish({ ok: true }); }
  const said = await finish(await play(intent, false));
  if (!said.ok) { const st = await state(); await note('cannot-play', { intent, primitiveId: st?.primitiveId, itemId: st?.itemId, reason: said.reason, byHand: r.reason }); }
  return said;
};
const waitFor = async (pred, ms, step = 250) => {
  const end = Date.now() + ms;
  for (;;) { const s = await state().catch(() => null); if (s && pred(s)) return s; if (Date.now() > end) return null; await sleep(step); }
};
const writeOut = async () => {
  const pageLog = await page.evaluate(() => window.__pretendChild?.log ?? []).catch(() => []);
  const rows = [...pageLog, ...driverLog].sort((a, b) => a.t - b.t);
  fs.writeFileSync(path.join(out, 'events.jsonl'), rows.map(r => JSON.stringify(r)).join('\n') + '\n');
  await page.screenshot({ path: path.join(out, 'end.png') }).catch(() => {});
  if (recordTo) fs.writeFileSync(recordTo, JSON.stringify(cassette));
  return rows;
};

if (command === 'check') {
  // Free: for each payload, can a child play it, and does a wrong try count?
  const results = [];
  for (const name of rest) {
    driverLog.length = 0;
    await page.goto(`${APP}/lumina/lab/boss-activities?payload=${encodeURIComponent(name)}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    const open = await waitFor(s => s.itemId && s.status === 'active', 60000);
    const row = { payload: name, playable: false, wrongCounted: null, rightCredited: null, note: '' };
    if (!open) { row.note = 'no item opened'; results.push(row); continue; }
    await sleep(800);
    const before = await state();
    const wrong = await answer('wrong');
    if (!wrong.ok) { row.note = `wrong: ${wrong.reason}`; }
    else {
      const after = await waitFor(s => s.tries > before.tries || s.itemId !== before.itemId, 5000);
      row.wrongCounted = !!after && after.tries > before.tries;
      if (!row.wrongCounted) row.note = 'the wrong try was not recorded';
    }
    // A wrong try leaves the item waiting for the tutor's retry, and this lab has no tutor: start again for the right one.
    const firstLog = await page.evaluate(() => window.__pretendChild.log.slice());
    await page.reload({ waitUntil: 'domcontentloaded' });
    const mid = await waitFor(s => s.itemId && s.status === 'active', 60000);
    await sleep(800);
    const right = mid ? await answer('right') : { ok: false, reason: 'no item opened again' };
    const spoken = await page.evaluate(() => window.__pretendChild.log.some(r => r.event === 'child-act' && r.said?.length));
    if (!right.ok) row.note += `${row.note ? '; ' : ''}right: ${right.reason}`;
    else {
      const after = await waitFor(s => s.tries > mid.tries || s.completed || s.itemId !== mid.itemId, 5000);
      const last = await page.evaluate(() => window.__pretendChild.log.filter(r => r.event === 'runtime').at(-1)?.last ?? null);
      row.rightCredited = !!after && !!last?.correct;
      row.playable = row.rightCredited;
      // A spoken answer is judged by the decisions model, which this free lab does not call.
      if (spoken && !row.rightCredited) { row.playable = null; row.note += `${row.note ? '; ' : ''}spoken answer: judged by the model, not checked here`; }
      else if (!row.rightCredited) row.note += `${row.note ? '; ' : ''}the right answer was not credited`;
    }
    if (spoken && row.wrongCounted === false) { row.wrongCounted = null; row.note = row.note.replace('the wrong try was not recorded', 'spoken wrong answer: needs the model'); }
    await page.evaluate(l => window.__pretendChild.log.unshift(...l), firstLog);
    fs.mkdirSync(path.join(out, name), { recursive: true });
    const rows = await writeOut();
    fs.renameSync(path.join(out, 'events.jsonl'), path.join(out, name, 'events.jsonl'));
    fs.renameSync(path.join(out, 'end.png'), path.join(out, name, 'end.png'));
    row.events = rows.length;
    results.push(row);
    console.log(`${name.padEnd(44)} ${row.playable ? 'plays' : row.playable === null ? 'spoken' : 'CANNOT PLAY'}  wrong try ${row.wrongCounted === null ? '-' : row.wrongCounted ? 'counted' : 'NOT COUNTED'}  ${row.note}`);
  }
  fs.writeFileSync(path.join(out, 'check.json'), JSON.stringify(results, null, 1));
  await browser.close();
  process.exit(0);
}

// A beta lesson.
const topic = rest.join(' ');
// A cold dev server compiles the lab on first load, and a page that loads mid-compile can lose its chunks and never
// open: load it once without starting a lesson (no topic runs until the page's own script does), then play.
{
  const html = await fetch(`${APP}/lumina/lab/tutor-beta?warm=1`, { signal: AbortSignal.timeout(300000) }).then(r => r.text()).catch(() => '');
  // The page's scripts compile on first request too: fetch each one now, so the browser does not time out on them.
  for (const src of new Set(html.match(/\/_next\/static\/[^"' ]+\.js/g) ?? [])) await fetch(`${APP}${src}`, { signal: AbortSignal.timeout(300000) }).catch(() => {});
}
const grade = flag('grade', 'preschool');
const child = flag('child', 'mixed');
const minutes = Number(flag('minutes', 12));
fs.writeFileSync(path.join(out, 'run.json'), JSON.stringify({ topic, grade, child, minutes, replay: !!replayFrom, startedAt: new Date().toISOString() }, null, 1));
// --url plays another lab page instead (the boss-activities lab's saved payloads, for a free check of the driver itself).
await page.goto(flag('url') ? `${APP}${flag('url')}` : `${APP}/lumina/lab/tutor-beta?topic=${encodeURIComponent(topic)}&grade=${encodeURIComponent(grade)}`, { waitUntil: 'domcontentloaded', timeout: 180000 });
await note('lesson-open', { topic, grade, child });
const PLAN = child === 'right' ? ['right'] : ['wrong', 'dont-know', 'silence', 'right'];
const deadline = Date.now() + minutes * 60000;
let items = 0, lastItem = null, lastProgress = Date.now(), lastWaitTap = 0, itemSince = Date.now();
const done = new Set(), asked = new Set(), again = new Map();
let lastShot = 0, opened = false, lastDbg = '';
while (Date.now() < deadline) {
  // Where it is, for whoever watches the run: a picture every 20 s and the page's status line.
  if (Date.now() - lastShot > 20000) {
    lastShot = Date.now();
    await page.screenshot({ path: path.join(out, 'now.png') }).catch(() => {});
    const status = await page.evaluate(() => document.querySelector('[data-lab-status]')?.textContent ?? null).catch(() => null);
    if (status) console.log(`${Math.round((Date.now() - t0) / 1000)} s: ${status}`);
  }
  const s = await state().catch(() => null);
  const ended = driverLog.some(r => r.event === 'beta-finished') || await page.locator('text=/All done/i').count().catch(() => 0);
  if (ended) { await note('lesson-end'); break; }
  if (!s) {
    // The lesson never opened (it is still building, or failed): stop after 5 minutes rather than wait out the clock.
    if (!opened && Date.now() - t0 > 300000) { await note('never-opened', { status: await page.evaluate(() => document.querySelector('[data-lab-status]')?.textContent ?? null).catch(() => null) }); break; }
    await sleep(500); continue;
  }
  opened = true;
  if (process.env.PC_DEBUG) { const k = JSON.stringify([s.open, s.talking, s.sincePip > 800, s.itemId, s.status, s.board, s.instanceId]); if (k !== lastDbg) { lastDbg = k; await note('dbg', { s }); } }
  const key = `${s.instanceId}|${s.itemId}`;
  if (key !== lastItem) { lastItem = key; lastProgress = Date.now(); itemSince = Date.now(); }
  // Pip asking the same thing over and over is not progress: one item for 4 minutes ends the run as stuck.
  if (s.open && Date.now() - itemSince > 240000) { await note('stuck', { reason: 'one item for 4 minutes', state: s }); break; }
  // Pip still talking counts as the lesson moving (a board with no task on it can run long); stuck means silence too.
  if (s.talking || s.sincePip < 5000) lastProgress = Math.max(lastProgress, Date.now() - Math.min(s.sincePip, 5000));
  if (Date.now() - lastProgress > 120000) { await note('stuck', { reason: 'nothing moved for 2 minutes', state: s }); break; }
  // A board with no task on it (the waiting board, the wonder cards): a child taps what is there, once Pip has asked.
  if (!s.open && !s.talking && s.sincePip > 3000 && Date.now() - lastWaitTap > 8000) {
    const tap = await page.evaluate(() => {
      const shown = Array.from(document.querySelectorAll('[data-waiting-thing]')).filter(e => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }));
      const el = shown[Math.floor(Math.random() * shown.length)];
      if (!el) return null;
      el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), what: el.getAttribute('data-waiting-thing') };
    });
    if (tap) { lastWaitTap = Date.now(); await page.mouse.click(tap.x, tap.y); await note('child-act', { intent: 'board-tap', what: tap.what, said: [] }); continue; }
  }
  // An answer that got no verdict: when Pip asks again, a child answers again (the right answer, up to 3 times), so a
  // lesson that stalls here is the app's stall and not the child's silence.
  const left = again.get(key);
  if (left && s.open && !s.talking && s.sincePip > 800 && s.now - s.sincePip > left.at && left.n < 3) {
    left.n++;
    await note('child-answer-again', { primitiveId: s.primitiveId, itemId: s.itemId, time: left.n });
    const r = await answer('right');
    const here = await state();
    left.at = here?.now ?? left.at;
    if (r.ok) await waitFor(x => `${x.instanceId}|${x.itemId}` !== key || x.completed, 25000);
    continue;
  }
  // The child acts on an open item once Pip has finished talking, as a child who listens first.
  if (!s.open || s.talking || s.sincePip < 800 || done.has(key)) { await sleep(300); continue; }
  // A new item: the child listens to Pip's ask first (up to 8 s), as a child who waits to be asked.
  if (!asked.has(key)) {
    asked.add(key);
    const opened = s.now;
    await waitFor(x => x.talking || `${x.instanceId}|${x.itemId}` !== key, 8000);
    await waitFor(x => !x.talking && x.sincePip > 800, 20000);
    void opened;
    continue;
  }
  done.add(key);
  const plan = PLAN[items++ % PLAN.length];
  await note('child-plan', { plan, primitiveId: s.primitiveId, itemId: s.itemId });
  const settle = async () => { await waitFor(x => !x.talking && x.sincePip > 1500, 20000); };
  if (plan === 'wrong') {
    const before = s.tries;
    const r = await answer('wrong');
    if (r.ok) {
      const after = await waitFor(x => x.tries > before || `${x.instanceId}|${x.itemId}` !== key, 12000);
      await note('wrong-try', { counted: !!after && after.tries > before, primitiveId: s.primitiveId, itemId: s.itemId });
      await settle();
      // A checked item waits for the tutor to reopen it (the missed task reopens itself).
      await waitFor(x => x.phase !== 'checked' || `${x.instanceId}|${x.itemId}` !== key, 10000);
    }
  } else if (plan === 'dont-know') {
    await say("I don't know");
    // Give Pip the chance to answer it before doing anything else.
    await waitFor(x => x.talking, 6000);
    await settle();
  } else if (plan === 'silence') {
    await note('child-silent', { seconds: 12 });
    await sleep(12000);
    await note('child-silent-end');
  }
  const now = await state();
  if (now && `${now.instanceId}|${now.itemId}` === key && now.open) {
    const r = await answer('right');
    if (r.ok) {
      const moved = await waitFor(x => `${x.instanceId}|${x.itemId}` !== key || x.completed, 25000);
      if (!moved) {
        await note('no-move-on', { primitiveId: s.primitiveId, itemId: s.itemId, seconds: 25 });
        again.set(key, { n: 0, at: (await state())?.now ?? 0 });
      }
    } else {
      // An item the child cannot answer through its row: tap the lab's own pass so the lesson goes on, and say so.
      await note('lab-pass', { primitiveId: s.primitiveId, reason: r.reason });
      await page.locator('[data-lab-pass]').click().catch(() => {});
      await sleep(3000);
    }
  }
}
if (Date.now() >= deadline) await note('time-up', { minutes });
await writeOut();
console.log(`wrote ${out}/events.jsonl`);
await browser.close();
