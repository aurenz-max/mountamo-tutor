#!/usr/bin/env node
/**
 * Plays one real screen of the running app with the live tutor on, as a made-up child, and prints what the tutor said and what each
 * server call returned. PAID: one live session of about a minute (1 to 4 cents on Realtime mini) plus a lesson's content.
 *
 *   node scripts/openai-app-check.mjs --lesson "Counting to 5" --grade K [--say five.wav] [--steps 2]
 *   node scripts/openai-app-check.mjs --canvas apple-orchard [--say five.wav]
 *   node scripts/openai-app-check.mjs --boss say-it | say-or-show | tap-one | tap-board
 *
 * --boss plays one boss mode as a one-screen lesson with saved content (nothing is generated): the opening, a wrong answer,
 * "I'm stuck", then the right answer. One screen stands for every screen with that mode (BOSS_MODES below).
 *
 * Needs the app on :3000 and the backend on :8000, and the test account in content-pipeline/.env. The child's voice is a WAV played
 * into the page's microphone when the tutor stops talking. Screenshots and a log go to qa/openai-app/ (not committed).
 * It refuses to start when backend/.env does not put the live tutor on OpenAI, and it adds each session's cost to the running total
 * in backend/tests/tutor_live/reports/openai-live/spent.txt, refusing before the total could pass $1.62, inside Chris's $2 limit.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { TEST_BROWSER_ARGS } from '../src/components/lumina/service/agent-kit/testBrowser.mjs';

const require = createRequire(import.meta.url);
const { chromium } = (() => { try { return require('playwright'); } catch { return require('playwright-core'); } })();
const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? fallback : process.argv[i + 1]; };
const [lesson, canvas, boss] = [arg('lesson'), arg('canvas'), arg('boss')];

const speak = word => ({ say: `../backend/tests/tutor_live/clips/child-${word}.wav`, words: word === 'stuck' ? "I'm stuck." : word });
const STUCK = ['stuck', speak('stuck')];
/** Each mode: the saved content it plays, and the child's steps on its first problem. A tap is the start of a button's words or label. */
const BOSS_MODES = {
  'say-it': { payload: 'di-dice-roll.count_pips', first: 'Roll the die', // three dots
    steps: [['wrong', speak('five')], STUCK, ['right', speak('three')]] },
  'say-or-show': { payload: 'wonder-walk.how-many-respond', // four pigs
    steps: [['wrong', speak('five')], STUCK, ['right', speak('four')]] },
  'tap-one': { payload: 'letter-spotter.find_it', // find S
    steps: [['wrong', { tap: ['P'] }], STUCK, ['right', { tap: ['S'] }]] },
  'tap-board': { payload: 'time-sequencer.sequence-3',
    steps: [['wrong', { tap: ['Eat breakfast', 'Wake up', 'Brush teeth', 'Check'] }], STUCK,
      ['right', { tap: ['Wake up', 'Brush teeth', 'Eat breakfast', 'Check'] }]] },
};
if ([lesson, canvas, boss].filter(Boolean).length !== 1 || boss && !BOSS_MODES[boss])
  throw new Error(`give --lesson "<topic>", --canvas <id> or --boss ${Object.keys(BOSS_MODES).join('|')}`);
const name = (lesson ?? canvas ?? `boss-${boss}`).toLowerCase().replace(/\W+/g, '-');
const out = resolve('qa/openai-app', name);
mkdirSync(out, { recursive: true });
const started = Date.now();
const lines = [];
const say = (...words) => { const line = `${((Date.now() - started) / 1000).toFixed(1).padStart(6)}s ${words.join(' ')}`; lines.push(line); console.log(line); };

const readEnv = file => Object.fromEntries((existsSync(file) ? readFileSync(file, 'utf8') : '').split(/\r?\n/)
  .map(l => /^\s*([A-Z_]+)\s*=\s*"?([^"]*?)"?\s*$/.exec(l)).filter(Boolean).map(m => [m[1], m[2]]));
const env = readEnv(resolve('../content-pipeline/.env'));
const signIn = !process.argv.includes('--signed-out'); // rehearse the clicks with no tutor
const spentFile = resolve('../backend/tests/tutor_live/reports/openai-live/spent.txt');
const ledgers = resolve('../backend/logs/lumina-sessions');
if (signIn) {
  if (Number(readFileSync(spentFile, 'utf8')) > 1.57) throw new Error('close to the $1.62 stop inside Chris\'s $2 limit for voice tests');
}

const browser = await chromium.launch({ args: TEST_BROWSER_ARGS, ...(process.env.LUMINA_CHROME_PATH && { executablePath: process.env.LUMINA_CHROME_PATH }) });
const context = await browser.newContext({ viewport: { width: 1300, height: 950 }, permissions: ['microphone'] });
// The page's microphone: silence, plus whatever __say plays.
await context.addInitScript(() => {
  let ctx, dest;
  const mic = () => { if (!ctx) { ctx = new AudioContext(); dest = ctx.createMediaStreamDestination(); const hum = ctx.createGain(); hum.gain.value = 0.0005; const o = ctx.createOscillator(); o.connect(hum).connect(dest); o.start(); } return dest.stream.clone(); };
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => mic();
  window.__say = async (b64) => {
    mic(); await ctx.resume();
    const buffer = await ctx.decodeAudioData(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer);
    const node = ctx.createBufferSource(); node.buffer = buffer; node.connect(dest); node.start();
    return buffer.duration;
  };
});
const page = await context.newPage();
page.setDefaultTimeout(60000);

const tutor = { sessions: 0, audioChunks: 0, audioSeconds: 0, playsUntil: 0, askedAt: 0, words: '', ended: 0, problems: [] };
page.on('pageerror', e => { tutor.problems.push(e.message); say('PAGE ERROR', e.message.slice(0, 200)); });
page.on('response', async r => {
  const url = new URL(r.url());
  if (!/\/api\//.test(url.pathname) || r.status() === 400 && r.request().postData() === '{}' || url.pathname.endsWith('/submit') && r.ok()) return;
  if (!r.ok()) { tutor.problems.push(`${r.status()} ${url.pathname}`); say('SERVER', r.status(), url.pathname); }
  else if (/observe-|judge|select/.test(url.pathname)) say('check', url.pathname.split('/').pop(), (await r.text().catch(() => '')).slice(0, 220));
});
page.on('websocket', ws => {
  if (!ws.url().includes('lumina-tutor')) return;
  tutor.sessions++;
  say('tutor: connecting');
  ws.on('close', () => say('tutor: closed'));
  ws.on('framesent', ({ payload }) => {
    const m = JSON.parse(payload.toString());
    if (['audio', 'authenticate', 'ping'].includes(m.type)) return;
    // State updates ask for no speech, so they do not start the clock.
    if (!['runtime_state', 'dialogue_observation'].includes(m.type)) tutor.askedAt = Date.now();
    say('screen ->', m.type, String(m.content ?? m.text ?? '').replace(/\s+/g, ' ').slice(0, 200));
  });
  ws.on('framereceived', ({ payload }) => {
    const m = JSON.parse(payload.toString());
    const now = Date.now();
    if (m.type === 'ai_audio') {
      const seconds = m.data.length * 3 / 4 / 2 / (m.sampleRate || 24000);
      if (now > tutor.playsUntil + 1500 && tutor.askedAt) say(`tutor: first sound ${((now - tutor.askedAt) / 1000).toFixed(2)}s after the last message`);
      tutor.audioChunks++; tutor.audioSeconds += seconds; tutor.playsUntil = Math.max(now, tutor.playsUntil) + seconds * 1000;
    } else if (m.type === 'ai_transcription') tutor.words += m.content;
    else if (m.type === 'user_transcription') say('child heard as:', JSON.stringify(m.content));
    else if (m.type === 'ai_turn_end') { if (tutor.words) say('TUTOR:', tutor.words.trim()); tutor.words = ''; tutor.ended = now; }
    else say('<-', m.type, String(m.message ?? m.reason ?? m.command?.kind ?? '').slice(0, 160));
  });
});
const shot = async label => { await page.screenshot({ path: resolve(out, `${label}.png`), fullPage: true }); };
/** Waits until the tutor has spoken since `since` and its voice has finished playing. */
const spoken = async (since, limit = 25) => {
  if (!signIn) return false; // a rehearsal has no tutor to wait for
  for (const until = Date.now() + limit * 1000; Date.now() < until; await page.waitForTimeout(200))
    if (tutor.ended > since && Date.now() > tutor.playsUntil + 400) return true;
  say('the tutor did not finish a turn in', limit, 'seconds');
  return false;
};
const answer = async (file = arg('say')) => {
  if (!file) return;
  const since = Date.now();
  const seconds = await page.evaluate(b => window.__say(b), readFileSync(file).toString('base64'));
  say(`child: speaks ${seconds.toFixed(1)}s`);
  tutor.askedAt = Date.now() + seconds * 1000;
  await spoken(since + 500, 20);
};
/** Opens a saved payload as a lesson of one screen, through the Lesson Bench. */
const openBoss = async () => {
  const { primitiveId, evalMode, data } = JSON.parse(readFileSync(
    resolve(`src/components/lumina/components/live-activity/runtime/testing/w1-payloads/${BOSS_MODES[boss].payload}.json`), 'utf8'));
  const objective = { id: 'obj1', text: data.title, verb: 'identify', icon: 'star' };
  const lessonFile = { benchVersion: 1, id: `boss-${boss}`,
    manifest: { topic: data.title, gradeLevel: 'kindergarten', themeColor: '#22d3ee', layout: [
      { componentId: primitiveId, instanceId: 'boss-1', title: data.title, intent: data.title, objectiveIds: ['obj1'], config: { targetEvalMode: evalMode } }] },
    curatorBrief: { topic: data.title, hook: { type: 'question', content: data.title }, objectives: [objective] },
    components: [{ instanceId: 'boss-1', componentId: primitiveId, data }] };
  await page.goto('http://localhost:3000/lumina?grade=kindergarten', { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(1500);
  await page.getByText('Developer Tools').click();
  await page.getByRole('button', { name: 'Lesson Bench' }).first().click();
  await page.locator('input[type=file]').setInputFiles({ name: 'boss.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(lessonFile)) });
  await page.getByRole('button', { name: /Play this lesson/ }).click();
  await page.locator('[data-primitive-instance-id="boss-1"], [data-instance-id="boss-1"]').first().waitFor();
  await page.locator('button:text-is("–")').click(); // the Lesson Bench's own panel covers part of the screen
  say('boss mode opened:', BOSS_MODES[boss].payload);
};
const playBoss = async () => {
  await spoken(started, 40);
  await page.waitForTimeout(1000);
  await shot('1-opening');
  if (signIn && !tutor.audioChunks) return;
  if (BOSS_MODES[boss].first) { // nothing can be answered before this tap
    say('the child taps', BOSS_MODES[boss].first);
    await page.getByRole('button', { name: BOSS_MODES[boss].first }).click({ timeout: 15000 });
    await page.waitForTimeout(2500);
    if (Date.now() < tutor.playsUntil) await spoken(Date.now() - 3000, 20);
  }
  for (const [index, [label, step]] of BOSS_MODES[boss].steps.entries()) {
    if (step.say) {
      say(`--- ${label}: the child says "${step.words}"`);
      await answer(step.say);
    } else {
      say(`--- ${label}: the child taps ${step.tap.join(', ')}`);
      const since = Date.now();
      // A checked wrong answer waits for this button, unless the tutor has already opened the problem again.
      const again = page.getByRole('button', { name: 'Try again', exact: true });
      if (await again.isVisible()) { await again.click(); await page.waitForTimeout(500); say('the child taps Try again first'); }
      for (const words of step.tap) await page.getByRole('button', { name: new RegExp(`^\\s*${words}\\b`) }).first().click({ timeout: 15000 });
      tutor.askedAt = Date.now();
      if (signIn) await spoken(since, 20);
    }
    await page.waitForTimeout(500);
    await shot(`${index + 2}-${label}`);
  }
  if (!signIn) return;
  const since = Date.now(); // the next problem, when the lesson moves on by itself
  say(await spoken(since, 12) ? 'and it opened the next problem' : 'no more speech after the right answer');
  await shot('5-next');
};

try {
  if (signIn) {
    if (!env.TEST_USER_EMAIL) throw new Error('no test account in content-pipeline/.env');
    await page.goto('http://localhost:3000/login', { waitUntil: 'load', timeout: 120000 });
    await page.locator('input[type=email]').fill(env.TEST_USER_EMAIL);
    await page.locator('input[type=password]').first().fill(env.TEST_USER_PASSWORD);
    await page.locator('button[type=submit]').click();
    await page.waitForURL(/\/lumina|\/dashboard/, { timeout: 60000 });
    say('signed in');
  }
  if (lesson) {
    await page.goto(`http://localhost:3000/lumina?topic=${encodeURIComponent(lesson)}&grade=${arg('grade', 'K')}`, { waitUntil: 'commit', timeout: 120000 });
    const next = page.getByRole('button', { name: /new topic/i });
    await next.waitFor({ timeout: 300000 });
    say('lesson built');
  } else if (boss) {
    await openBoss();
    await playBoss();
  } else {
    await page.goto('http://localhost:3000/lumina', { waitUntil: 'load', timeout: 120000 });
    await page.waitForTimeout(1500);
    await page.getByText('Developer Tools').click();
    await page.getByRole('button', { name: 'Canvas' }).first().click();
    await page.locator(`[data-canvas-card="${canvas}"] button`).first().click();
    if (signIn) await page.getByRole('radio', { name: /^Live tutor/ }).click();
    say('canvas opened');
  }
  let since = started;
  for (let step = 1; !boss && step <= Number(arg('steps', '1')); step++) {
    if (step > 1) {
      since = Date.now();
      await page.getByRole('button', { name: /next|continue|start|let.s go/i }).last().click();
      say('step', step);
    }
    const talked = await spoken(since, 40);
    await shot(`${step}-opening`);
    if (!talked && signIn && !tutor.audioChunks) break;
    if (talked) await answer();
    await shot(`${step}-after`);
  }
} catch (e) {
  tutor.problems.push(e.message);
  say('FAILED', e.message.split('\n')[0]);
  await shot('failed');
} finally {
  say(`tutor sessions ${tutor.sessions}, ${tutor.audioSeconds.toFixed(1)}s of voice, problems ${tutor.problems.length}`);
  say('buttons:', (await page.getByRole('button').allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' ; ').slice(0, 600));
  writeFileSync(resolve(out, 'log.txt'), lines.join('\n'));
  await browser.close();
  if (signIn && existsSync(ledgers)) {
    await new Promise(done => setTimeout(done, 3000)); // the backend writes the cost when the session closes
    const rows = readdirSync(ledgers).filter(f => f.endsWith('.jsonl')).sort().slice(-6)
      .flatMap(f => readFileSync(resolve(ledgers, f), 'utf8').split('\n').filter(l => l.includes('"live-spend"')).map(l => JSON.parse(l)))
      .filter(r => Date.parse(r.ts) > started);
    const usd = rows.reduce((sum, r) => sum + r.usd, 0);
    const total = Number(readFileSync(spentFile, 'utf8')) + usd;
    writeFileSync(spentFile, total.toFixed(5));
    console.log(rows.length ? `live tutor: ${rows.map(r => r.model).join(', ')}, $${usd.toFixed(4)}; all voice tests $${total.toFixed(4)} of $2` : 'NO OPENAI LIVE COST WAS RECORDED: check which provider answered');
  }
}
