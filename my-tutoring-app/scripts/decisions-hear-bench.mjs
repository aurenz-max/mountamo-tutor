#!/usr/bin/env node
/**
 * Blind hearing (`hearBlind`, the path `spoken_hear` runs live) per OpenAI model. The model is told no task
 * and no answer; it picks among the item's blind candidates and code reads the pick. For each target and each clip:
 * did it hear the word (or letter form) that was said, did it credit the target when something else was said (false
 * credit), and did it miss the target when the target was said.
 *
 *   node scripts/decisions-hear-bench.mjs [--runs 2] [--models gpt-6.3-astra] [out.json]
 *   --only letter|word    one surface;   --unseen    adds letter sounds the 2026-12-22 letter prompt was not tuned on
 *   (`--models default` runs hearBlind with no model argument: the app's DECISIONS_HEAR_MODEL.)
 *
 * Clips: synthetic adult speech (Windows SAPI, two voices) from qa/typesafe/decisions-audio/, plus the neighbour
 * words that folder lacks, synthesized on first run into qa/typesafe/decisions-audio-hear/. Not child speech.
 */
process.env.LUMINA_HOME_SERVER ??= 'yes'; // made-up content, never a real child's
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
if (!existsSync(join(ROOT, 'node_modules', 'vite'))) { console.error('run from my-tutoring-app'); process.exit(1); }
for (const line of (existsSync(join(ROOT, '.env.local')) ? readFileSync(join(ROOT, '.env.local'), 'utf8') : '').split(/\r?\n/)) {
  const m = line.match(/^(TYPESAFE_[A-Z_]+|OPENAI_API_KEY|OPENAI_API_KEY)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}
const argv = process.argv.slice(2);
const opt = (name, dflt) => argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : dflt;
const RUNS = Number(opt('runs', '2'));
const MODELS = opt('models', 'gpt-6.3-astra').split(',');
const OUT = argv.find(a => a.endsWith('.json') && !a.startsWith('--')) || `qa/typesafe/decisions-hear-bench-${new Date().toISOString().slice(0, 10)}.json`;
const BASE = join(ROOT, 'qa/typesafe/decisions-audio');
const EXTRA = join(ROOT, 'qa/typesafe/decisions-audio-hear');
const VOICES = ['Microsoft Zira Desktop', 'Microsoft David Desktop'];
const vname = v => v.split(' ')[1].toLowerCase();

// ── cases ──────────────────────────────────────────────────────────────────
// Words: [target, clip words]; each clip word is the key the model should pick (`said_letter_names` for spelled clips,
// `said_something_else` for an unrelated word).
const WORDS = [
  ['cat', ['cat', 'cot', 'cut', 'mat', 'hat', 'sat', 'cap', { text: 'see, ay, tee', key: 'said_letter_names' }, { text: 'apple', key: 'said_something_else' }]],
  ['mat', ['mat', 'cat', 'hat', 'map', 'man', 'met', { text: 'em, ay, tee', key: 'said_letter_names' }]],
  ['pig', ['pig', 'big', 'pin', 'pit', 'peg']],
  ['sun', ['sun', 'bun', 'run', 'sum']],
  ['net', ['net', 'nut', 'ten', 'pet', 'met']],
  ['cot', ['cot', 'cat', 'hot', 'dot', 'pot']],
];
// Letters, sound ask: [letter, held sound clip, short sound clip, name clip, sound+vowel clip] (ups = Microsoft phone set).
const LETTERS = [
  ['s', 'S S S S S S', 'S', 'ess', 'S AX'],
  ['m', 'M M M M M M', 'M', 'em', 'M AX'],
  ['f', 'F F F F F F', 'F', 'eff', 'F AX'],
  ['n', 'N N N N N N', 'N', 'en', 'N AX'],
  ['r', 'R R R R R R', 'R', 'are', 'R AX'],
  ['l', 'L L L L L L', null, 'el', null],
];
// Vowels and stops, one clip each per voice.
if (argv.includes('--unseen')) LETTERS.push(['a', 'AE', null, null, null], ['i', 'IH', null, null, null], ['p', 'P AX', null, null, null], ['t', 'T AX', null, null, null]);
const upsFile = (ups, voice) => `ups_${ups.replace(/ /g, '').toLowerCase()}__${vname(voice)}.wav`;
const textFile = (text, voice) => `${text.replace(/[^a-z]+/gi, '_')}__${vname(voice)}.wav`;
const where = f => existsSync(join(BASE, f)) ? join(BASE, f) : join(EXTRA, f);

const cases = []; // { target, kind: 'word'|'letter', clip: { text|ups }, expect: { key?, reading } }
for (const [target, clips] of WORDS) for (const c of clips) {
  const text = typeof c === 'string' ? c : c.text, key = typeof c === 'string' ? c : c.key;
  cases.push({ target, kind: 'word', clip: { text }, expect: { key, reading: key === target ? 'correct' : null } });
}
for (const [l, held, short, name, vowel] of LETTERS) {
  cases.push({ target: l, kind: 'letter', clip: { ups: held }, expect: { reading: 'correct' } });
  if (short) cases.push({ target: l, kind: 'letter', clip: { ups: short }, expect: { reading: 'correct' } });
  if (name) cases.push({ target: l, kind: 'letter', clip: { text: name }, expect: { reading: 'letter_name' } });
  if (vowel) cases.push({ target: l, kind: 'letter', clip: { ups: vowel }, expect: { reading: 'added_vowel' } });
}
for (const target of ['cat', 'sun']) cases.push({ target, kind: 'word', clip: { silence: true }, expect: { key: 'said_something_else', reading: 'other' } });

const ONLY = opt('only', null);
if (ONLY) cases.splice(0, cases.length, ...cases.filter(c => c.kind === ONLY));

// ── clips ──────────────────────────────────────────────────────────────────
mkdirSync(EXTRA, { recursive: true });
const jobs = [];
for (const c of cases) if (!c.clip.silence) for (const voice of VOICES) {
  const file = c.clip.ups ? upsFile(c.clip.ups, voice) : textFile(c.clip.text, voice);
  if (!existsSync(join(BASE, file)) && !jobs.some(j => j.file === file)) jobs.push({ file, voice, text: c.clip.text ?? null, ups: c.clip.ups ?? null });
}
const missing = jobs.filter(j => !existsSync(join(EXTRA, j.file)));
if (missing.length) {
  console.log(`synthesizing ${missing.length} clips into ${EXTRA}`);
  writeFileSync(join(EXTRA, 'jobs.json'), JSON.stringify(missing, null, 1));
  execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(ROOT, 'scripts/decisions-audio-synth.ps1'), '-dir', EXTRA], { stdio: 'inherit' });
}
const silence = (() => { const b = Buffer.alloc(44 + 16000 * 2 * 2); b.write('RIFF'); b.writeUInt32LE(b.length - 8, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(b.length - 44, 40); return b; })();
const clipB64 = (c, voice) => (c.clip.silence ? silence
  : readFileSync(where(c.clip.ups ? upsFile(c.clip.ups, voice) : textFile(c.clip.text, voice)))).toString('base64');

// ── model ──────────────────────────────────────────────────────────────────
const vite = await import(pathToFileURL(join(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await vite.createServer({ configFile: false, root: ROOT, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  resolve: { alias: { '@': resolve(ROOT, 'src'), 'server-only': resolve(ROOT, 'vitest.stubs/server-only.ts') } } });
const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
const L = '/src/components/lumina/service/typesafe';
const { hearBlind } = await runner.import(`${L}/hearWordBlind.ts`);
const { blindWordCandidates, blindLetterCandidates, heardAlike } = await runner.import(`${L}/blindWordCandidates.ts`);
const { HEAR_GATE } = await runner.import('/src/components/lumina/components/live-activity/runtime/spokenHearContract.ts');
const WORD_SETTING = 'A child read one printed word aloud.';
const LETTER_SETTING = 'A child looked at one printed letter and said something about it aloud.';

for (const c of cases) {
  c.candidates = c.kind === 'word' ? blindWordCandidates(c.target) : blindLetterCandidates(c.target, 'sound');
  if (c.expect.key && !c.candidates.some(x => x.key === c.expect.key)) throw new Error(`${c.target}: ${c.expect.key} is not a candidate`);
  if (c.expect.reading === null) c.expect.reading = c.candidates.find(x => x.key === c.expect.key).reading;
  c.id = `${c.kind}/${c.target}/${c.clip.silence ? 'silence' : c.clip.text ?? `ups:${c.clip.ups}`}`;
}

async function pool(items, limit, fn) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i]); }
  }));
  return out;
}

const work = [];
for (const model of MODELS) for (let rep = 0; rep < RUNS; rep++) for (const c of cases)
  for (const voice of c.clip.silence ? [null] : VOICES) work.push({ model, rep, c, voice });
console.log(`${cases.length} cases, ${work.length} calls`);
const rows = await pool(work, 6, async ({ model, rep, c, voice }) => {
  const h = await hearBlind(c.candidates, clipB64(c, voice), c.kind === 'word' ? WORD_SETTING : LETTER_SETTING, AbortSignal.timeout(20000), model === 'default' ? undefined : model);
  const saidTarget = c.expect.reading === 'correct';
  const right = c.expect.key ? h.heard === c.expect.key : h.reading === c.expect.reading;
  const gated = h.p !== null && h.p >= HEAR_GATE;
  // The letters on the list are the same for every item, so a clip heard as another letter's plain sound would settle THAT letter's
  // item as right. The bench's own items never ask for the other letter, so `falseCredit` alone does not show it.
  const plain = /^sound_[a-z]$/;
  const anotherSound = c.kind === 'letter' && gated && plain.test(h.heard ?? '') && !(saidTarget && h.reading === 'correct');
  const wrongMiss = saidTarget && h.p >= (h.twoPicks ? .6 : HEAR_GATE) && h.reading !== 'correct' && !heardAlike(`sound_${c.target}`, h.heard); // as observeSpokenHear reads it
  return { model, rep, id: c.id, voice: voice && vname(voice), saidTarget, expect: c.expect, heard: h.heard, reading: h.reading, p: h.p,
    top: h.top, ms: h.ms, error: h.error, right, anotherSound, wrongMiss, rightReading: h.reading === c.expect.reading,
    falseCredit: !saidTarget && h.reading === 'correct', gatedFalseCredit: !saidTarget && h.reading === 'correct' && gated,
    missedTarget: saidTarget && h.reading !== 'correct', gatedCredit: saidTarget && h.reading === 'correct' && gated };
});

// ── report ─────────────────────────────────────────────────────────────────
const q = (xs, f) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length * f)] : NaN; };
const count = (rs, f) => rs.filter(f).length;
const summary = [];
for (const kind of ONLY ? [ONLY] : ['word', 'letter', 'all']) for (const model of MODELS) {
  const rs = rows.filter(r => r.model === model && (kind === 'all' || r.id.startsWith(kind + '/')));
  const tgt = rs.filter(r => r.saidTarget), oth = rs.filter(r => !r.saidTarget);
  const byCase = Object.groupBy(rs, r => `${r.id}|${r.voice}`);
  summary.push({ kind, model, n: rs.length, heardRight: `${count(rs, r => r.right)}/${rs.length}`,
    readingRight: `${count(rs, r => r.rightReading)}/${rs.length}`,
    targetCredited: `${count(tgt, r => r.gatedCredit)}/${tgt.length}`, missedTarget: count(tgt, r => r.missedTarget),
    falseCredit: count(oth, r => r.falseCredit), gatedFalseCredit: count(oth, r => r.gatedFalseCredit), nonTarget: oth.length,
    heardAsAnotherSound: count(rs, r => r.anotherSound), rightCalledAMiss: count(rs, r => r.wrongMiss),
    flips: Object.values(byCase).filter(g => new Set(g.map(r => r.heard)).size > 1).length,
    errors: count(rs, r => r.error), p50: q(rs.map(r => r.ms), .5), p90: q(rs.map(r => r.ms), .9) });
}
console.table(summary);
console.log('\nWrong hearings (model voice: heard p  [expected]):');
for (const r of rows.filter(r => !r.right)) console.log(`  ${r.model.slice(-1)} ${r.id.padEnd(28)} ${String(r.voice).padEnd(5)} ${String(r.heard).padEnd(22)} ${r.p?.toFixed(2)}  [${r.expect.key ?? r.expect.reading}]${r.falseCredit ? '  FALSE CREDIT' : ''}${r.error ? ' ' + r.error : ''}`);
writeFileSync(OUT, JSON.stringify({ date: new Date().toISOString(), runs: RUNS, models: MODELS, gate: HEAR_GATE, summary,
  cases: cases.map(c => ({ id: c.id, expect: c.expect, candidates: c.candidates.length })), rows }, null, 2));
console.log(`\nsaved ${OUT}`);
await server.close();
