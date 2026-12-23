#!/usr/bin/env node
/**
 * `spoken_voice` (observeSpokenVoice.ts: soft / ordinary / loud / none) per OpenAI model, with the kind's own
 * question and gate. SAPI cannot whisper or shout, so the speech clips are ordinary adult speech scaled to three levels
 * (x0.06 quiet, x1, x4 clipped loud); the kind is told the mic runs with gain control and to judge the voice, not the
 * level, so every speech clip's label is `ordinary`. Plus silence and low white noise, labelled `none`. What this
 * measures: does the model hear "no voice" right, and does it stay off soft/loud when only the level changed. It does
 * not measure whether it hears a real whisper or shout.
 *
 *   node scripts/decisions-voice-bench.mjs [--runs 2] [--models gpt-audio-1.5] [out.json]
 */
process.env.LUMINA_HOME_SERVER ??= 'yes'; // made-up content, never a real child's
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
if (!existsSync(join(ROOT, 'node_modules', 'vite'))) { console.error('run from my-tutoring-app'); process.exit(1); }
for (const line of readFileSync(join(ROOT, '.env.local'), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^(TYPESAFE_[A-Z_]+|OPENAI_API_KEY)=(.*)$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
}
const argv = process.argv.slice(2);
const opt = (name, dflt) => argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : dflt;
const RUNS = Number(opt('runs', '2'));
const MODELS = opt('models', 'gpt-audio-1.5').split(',');
const OUT = argv.find(a => a.endsWith('.json') && !a.startsWith('--')) || `qa/typesafe/decisions-voice-bench-${new Date().toISOString().slice(0, 10)}.json`;
const DIR = join(ROOT, 'qa/typesafe/decisions-audio');

// ── clips (16 kHz mono 16-bit WAV from the SAPI synth; data chunk at byte 44) ──
const header = n => { const b = Buffer.alloc(44); b.write('RIFF'); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(16000, 24); b.writeUInt32LE(32000, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n, 40); return b; };
function scaled(file, gain) {
  const src = readFileSync(join(DIR, file));
  const at = src.indexOf('data') + 8, pcm = Buffer.from(src.subarray(at));
  for (let i = 0; i + 1 < pcm.length; i += 2) pcm.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(pcm.readInt16LE(i) * gain))), i);
  return Buffer.concat([header(pcm.length), pcm]);
}
function generated(seconds, amp) {
  const pcm = Buffer.alloc(16000 * 2 * seconds);
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  for (let i = 0; i < pcm.length; i += 2) pcm.writeInt16LE(Math.round(rnd() * amp), i);
  return Buffer.concat([header(pcm.length), pcm]);
}
const SPEECH = ['the_cat_sat_on_the_mat', 'i_don_t_know', 'five', 'apple'];
const CLIPS = [];
for (const s of SPEECH) for (const voice of ['zira', 'david']) for (const [level, gain] of [['quiet', 0.06], ['normal', 1], ['loud', 4]])
  CLIPS.push({ id: `${s}/${voice}/${level}`, level, label: 'ordinary', wav: scaled(`${s}__${voice}.wav`, gain) });
CLIPS.push({ id: 'silence', level: 'silence', label: 'none', wav: generated(2, 0) });
CLIPS.push({ id: 'white_noise_low', level: 'noise', label: 'none', wav: generated(2, 300) });
CLIPS.push({ id: 'white_noise_mid', level: 'noise', label: 'none', wav: generated(2, 2000) });

// ── model ──────────────────────────────────────────────────────────────────
const vite = await import(pathToFileURL(join(ROOT, 'node_modules/vite/dist/node/index.js')).href);
const server = await vite.createServer({ configFile: false, root: ROOT, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  resolve: { alias: { '@': resolve(ROOT, 'src'), 'server-only': resolve(ROOT, 'vitest.stubs/server-only.ts') } } });
const runner = vite.createServerModuleRunner(server.environments.ssr, { hmr: false });
const { systemOne } = await runner.import('/src/components/lumina/service/manifest/typesafe/typesafeClient.ts');
const { spokenVoiceKind } = await runner.import('/src/components/lumina/service/typesafe/observeSpokenVoice.ts');

async function pool(items, limit, fn) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i]); }
  }));
  return out;
}
const work = MODELS.flatMap(model => Array.from({ length: RUNS }, (_, rep) => CLIPS.map(c => ({ model, rep, c })))).flat();
console.log(`${CLIPS.length} clips, ${work.length} calls`);
const rows = await pool(work, 6, async ({ model, rep, c }) => {
  const input = { scope: { sessionEpoch: 'bench', instanceId: 'voice', itemId: c.id }, audioBase64: c.wav.toString('base64') };
  try {
    const r = await systemOne(spokenVoiceKind.state(input), (model.startsWith("gpt-") ? spokenVoiceKind.openai.questions : spokenVoiceKind.questions), { model, media: spokenVoiceKind.media(input), signal: AbortSignal.timeout(20000) });
    const d = spokenVoiceKind.decide(input, r.answers, r.ms, r.model);
    return { model, rep, id: c.id, level: c.level, label: c.label, reading: d.reading, voice: d.voice, p: d.p, ms: r.ms, tokens: r.usage?.input_tokens,
      pass: d.voice === c.label, wrongVoice: d.voice === 'soft' || d.voice === 'loud', falseNone: c.label !== 'none' && d.voice === 'none',
      missedNone: c.label === 'none' && d.voice !== null && d.voice !== 'none' };
  } catch (e) { return { model, rep, id: c.id, level: c.level, label: c.label, error: String(e.message || e).slice(0, 200), pass: false }; }
});

const q = (xs, f) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.floor(s.length * f)] : NaN; };
const summary = [];
for (const model of MODELS) for (const level of ['quiet', 'normal', 'loud', 'silence', 'noise', 'all']) {
  const rs = rows.filter(r => r.model === model && (level === 'all' || r.level === level));
  const tally = Object.fromEntries(['soft', 'ordinary', 'loud', 'none', 'below_gate'].map(k => [k, rs.filter(r => (r.voice ?? (r.error ? 'err' : 'below_gate')) === k).length]));
  summary.push({ model, level, n: rs.length, pass: `${rs.filter(r => r.pass).length}/${rs.length}`, ...tally,
    falseNone: rs.filter(r => r.falseNone).length, missedNone: rs.filter(r => r.missedNone).length, errors: rs.filter(r => r.error).length,
    p50: q(rs.map(r => r.ms), .5), p90: q(rs.map(r => r.ms), .9), tokens: q(rs.map(r => r.tokens), .5) });
}
console.table(summary);
writeFileSync(OUT, JSON.stringify({ date: new Date().toISOString(), runs: RUNS, models: MODELS, summary, rows }, null, 2));
console.log(`saved ${OUT}`);
await server.close();
