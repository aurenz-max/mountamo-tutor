#!/usr/bin/env node
// How much the live tutor talked in one session, and where (principle 11, frame then ask). Free: reads a session
// ledger, calls nothing. The desktop app writes them to %APPDATA%\com.lumina.desktop\logs\lumina-sessions\, a dev
// backend to backend/logs/lumina-sessions/.
//
//   node scripts/tutor-talk.mjs <session.jsonl> [--lines]
//
// Per activity: seconds of tutor audio, turns, words in the longest turn, turns that end in a question, and child turns.
// --lines also prints every tutor turn with its time and length.

import { readFileSync } from 'node:fs';

const [file, ...flags] = process.argv.slice(2);
if (!file) { console.error('usage: node scripts/tutor-talk.mjs <session.jsonl> [--lines]'); process.exit(2); }
const rows = readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));

// Realtime audio is 24 kHz 16-bit mono: 48,000 bytes a second. Each turn's end is logged twice (flag and iterator).
const BYTES_PER_SECOND = 48000;
let activity = rows.find(r => r.event === 'session-init')?.primitive ?? '?';
const turns = new Map();
const childTurns = [];
for (const r of rows) {
  if (r.event === 'switch-primitive') activity = r.to_primitive;
  if (r.event === 'ai-transcript') {
    const t = turns.get(r.turn) ?? { at: r.at_ms, activity, text: '', seconds: 0 };
    t.text += r.text;
    turns.set(r.turn, t);
  }
  if (r.event === 'ai-turn-end' && turns.has(r.turn)) turns.get(r.turn).seconds = (r.audio_bytes ?? 0) / BYTES_PER_SECOND;
  if (r.event === 'user-transcript' && r.finished && (r.text ?? '').trim()) childTurns.push({ at: r.at_ms, activity });
}

const end = rows.at(-1)?.at_ms ?? 0;
const words = text => text.trim().split(/\s+/).filter(Boolean).length;
const asks = text => /\?\s*$/.test(text.trim());
const byActivity = new Map();
for (const t of turns.values()) {
  const a = byActivity.get(t.activity) ?? { seconds: 0, turns: 0, longest: 0, questions: 0, child: 0 };
  a.seconds += t.seconds; a.turns += 1; a.longest = Math.max(a.longest, words(t.text)); a.questions += asks(t.text) ? 1 : 0;
  byActivity.set(t.activity, a);
}
for (const c of childTurns) {
  const a = byActivity.get(c.activity) ?? { seconds: 0, turns: 0, longest: 0, questions: 0, child: 0 };
  a.child += 1; byActivity.set(c.activity, a);
}

const total = [...turns.values()].reduce((s, t) => s + t.seconds, 0);
console.log(`session ${(end / 1000).toFixed(0)} s; tutor talked ${total.toFixed(0)} s (${end ? Math.round(100 * total / (end / 1000)) : 0}%) `
  + `in ${turns.size} turns; the child spoke ${childTurns.length} times`);
console.log('activity'.padEnd(28) + 'talk s'.padStart(8) + 'turns'.padStart(7) + 'longest'.padStart(9) + 'asks'.padStart(6) + 'child'.padStart(7));
for (const [name, a] of byActivity) {
  console.log(name.padEnd(28) + a.seconds.toFixed(0).padStart(8) + String(a.turns).padStart(7) + String(a.longest).padStart(9)
    + String(a.questions).padStart(6) + String(a.child).padStart(7));
}
if (flags.includes('--lines')) {
  for (const t of turns.values()) {
    console.log(`\n[${(t.at / 1000).toFixed(1)} s] ${t.activity}, ${t.seconds.toFixed(1)} s, ${words(t.text)} words: ${t.text.trim()}`);
  }
}
