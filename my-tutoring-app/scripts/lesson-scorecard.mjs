#!/usr/bin/env node
// One lesson's scorecard, from the pretend child's events (scripts/pretend-child.mjs). Free: reads a file, calls nothing.
//
//   node scripts/lesson-scorecard.mjs <run dir or events.jsonl> [--json]
//
// Each line is a check with a pass bar, so a run reads at a glance. The bars come from DESIGN_PRINCIPLES.md (D7: Pip's
// voice within 1 s of a tap, 2 s of the last word; S4: every try counts) and PRINCIPLES.md (11: never narrate; 1: the
// child acts). What fails most often across runs is what gets fixed, in the shared layer.
import fs from 'node:fs';
import path from 'node:path';

const [arg, ...flags] = process.argv.slice(2);
if (!arg) { console.error('usage: lesson-scorecard.mjs <run dir | events.jsonl> [--json]'); process.exit(2); }
const file = fs.statSync(arg).isDirectory() ? path.join(arg, 'events.jsonl') : arg;
const rows = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).sort((a, b) => a.t - b.t);
const run = (() => { try { return JSON.parse(fs.readFileSync(path.join(path.dirname(file), 'run.json'), 'utf8')); } catch { return {}; } })();
export function score(rows) {
  const by = e => rows.filter(r => r.event === e);
  const s = x => (x / 1000).toFixed(1);
  // Pip's speech, as intervals.
  const talk = [];
  for (const r of rows) {
    if (r.event === 'pip-start') talk.push({ from: r.t, to: null, text: '' });
    if (r.event === 'pip-line' && talk.length) talk.at(-1).text ||= r.text;
    if (r.event === 'pip-end' && talk.length && talk.at(-1).to === null) talk.at(-1).to = r.t;
  }
  const lines = by('pip-line');
  const start = rows.find(r => r.event === 'pip-start')?.t ?? rows[0]?.t ?? 0;
  const end = rows.at(-1)?.t ?? 0;
  const talking = talk.reduce((n, x) => n + ((x.to ?? end) - x.from), 0);
  const wordsIn = t => (t || '').trim().split(/\s+/).filter(Boolean).length;

  // Silences: Pip quiet for over 5 s when it was not the child's turn: after the child acted, or with nothing open to act
  // on (between boards). A planned silence of the child's does not count, nor the child's own time on an open task.
  const planned = by('child-silent').map(r => [r.t, r.t + r.seconds * 1000]);
  const actsAt = rows.filter(r => ['child-act', 'child-say'].includes(r.event)).map(r => r.t);
  const openAt = t => { let o = false; for (const r of rows) { if (r.t > t) break; if (r.event === 'runtime') o = !!r.itemId && !r.completed && r.status === 'active'; } return o; };
  const gaps = [];
  for (let i = 1; i < talk.length; i++) {
    const a = talk[i - 1].to, b = talk[i].from;
    if (a == null || b - a < 5000) continue;
    const lastAct = actsAt.filter(t => t > a && t < b).at(-1);
    const from = lastAct ?? (openAt(a) ? null : a);
    if (from == null || b - from < 5000) continue;
    if (planned.some(([p, q]) => from < q && b > p)) continue;
    gaps.push({ at: from, seconds: (b - from) / 1000, after: lastAct ? 'the child acted' : talk[i - 1].text.slice(0, 80) });
  }

  // Reply time: from each child act or spoken turn to the start of Pip's next line.
  const replies = [];
  for (const r of rows.filter(r => (r.event === 'child-act' && r.intent !== 'board-tap') || r.event === 'child-say' || (r.event === 'child-act' && r.intent === 'board-tap'))) {
    // From the end of the child's answer (the last tap), when the driver marked it.
    const doneAt = r.event === 'child-act' ? rows.find(x => x.event === 'child-done' && x.t >= r.t && x.t - r.t < 15000)?.t ?? r.t : r.t;
    const next = talk.find(x => x.from >= doneAt);
    const spoken = r.event === 'child-say' || (r.said?.length ?? 0) > 0;
    replies.push({ at: r.t, kind: spoken ? 'speech' : 'tap', ms: next ? next.from - doneAt : null, what: r.event === 'child-say' ? r.text : r.intent });
  }
  const med = a => { const v = a.filter(x => x != null).sort((p, q) => p - q); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const tapMs = replies.filter(r => r.kind === 'tap').map(r => r.ms), speechMs = replies.filter(r => r.kind === 'speech').map(r => r.ms);
  const noReply = replies.filter(r => r.ms == null || r.ms > 10000);

  // Wrong tries that never reached the record.
  const wrong = by('wrong-try'), missed = wrong.filter(w => !w.counted);

  // The key itself: the workspace often publishes a sentence ('"four". Counting aloud and ending on four ...'); the quoted
  // words are the answer.
  const keyOf = e => (String(e).match(/^"([^"]+)"/)?.[1] ?? String(e)).toLowerCase();
  // Answers given away: Pip says the item's answer before the child has answered it right.
  const giveaways = [];
  let open = null;
  for (const r of rows) {
    if (r.event === 'runtime') {
      const item = `${r.instanceId}|${r.itemId}`;
      open = r.expectedAnswer && !r.completed ? (open?.item === item ? open : { item, answer: keyOf(r.expectedAnswer), solved: false, asked: false, task: (r.task ?? '').toLowerCase() }) : null;
    }
    // Teaching the answer before the ask is the "I do" step (S2); giving it after the ask, before the child tries, is not.
    if (r.event === 'pip-line' && open && !open.asked && open.task && r.text.toLowerCase().includes(open.task.slice(-30))) { open.asked = true; continue; }
    if (r.event === 'child-act' && open) open.solved = true;
    if (r.event === 'pip-line' && open && open.asked && !open.solved && open.answer.length > 1) {
      const re = new RegExp(`(?<![a-z0-9])${open.answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`, 'i');
      if (re.test(r.text)) giveaways.push({ at: r.t, answer: open.answer, line: r.text.slice(0, 120) });
    }
  }

  // Questions with nothing open to answer them on, and lines that read the screen or narrate (principle 11).
  let anyOpen = false;
  const offTask = [], narrate = [];
  const NARRATE = /\b(now let'?s|next,? we|you (just )?(wondered|found|did|named) .*(and|,)|we('ve| have) (learned|done)|let'?s (get started|begin))\b/i;
  for (const r of rows) {
    if (r.event === 'runtime') anyOpen = !!r.itemId && !r.completed && r.status === 'active';
    if (r.event === 'pip-line' && /\?\s*$/.test(r.text) && !anyOpen) offTask.push({ at: r.t, line: r.text.slice(0, 120) });
    if (r.event === 'pip-line' && NARRATE.test(r.text)) narrate.push({ at: r.t, line: r.text.slice(0, 120) });
  }

  // "I don't know" and silence: did Pip help within a few seconds?
  const helpAfter = (t, within) => talk.find(x => x.from > t && x.from - t <= within);
  const dontKnow = by('child-say').filter(r => /don'?t know/i.test(r.text)).map(r => ({ at: r.t, helped: !!helpAfter(r.t, 4000), line: helpAfter(r.t, 4000)?.text?.slice(0, 100) ?? null }));
  const silent = by('child-silent').map(r => ({ at: r.t, helped: !!helpAfter(r.t, r.seconds * 1000), line: helpAfter(r.t, r.seconds * 1000)?.text?.slice(0, 100) ?? null }));

  const cannot = by('cannot-play'), stuck = [...by('no-move-on'), ...by('stuck')], labPass = by('lab-pass');
  const boards = new Set(by('board').map(r => r.instanceId).filter(Boolean));
  const activities = new Set(by('runtime').map(r => r.primitiveId).filter(Boolean));
  const errors = [...by('page-error'), ...by('cassette-miss')];
  const ended = by('lesson-end').length > 0 || by('beta-finished').length > 0;

  const check = (name, pass, value, detail = []) => ({ name, pass, value, detail });
  return {
    summary: { minutes: +((end - start) / 60000).toFixed(1), boards: boards.size, activities: [...activities], ended, lines: lines.length },
    checks: [
      check('Lesson reached its end', ended, ended ? 'yes' : (by('time-up').length ? 'ran out of time' : by('stuck').length ? 'stuck' : 'no')),
      check('Every wrong try counted', wrong.length ? missed.length === 0 : null, `${wrong.length - missed.length} of ${wrong.length}`, missed.map(m => `${m.primitiveId} ${m.itemId}`)),
      check('Child could play every activity', cannot.length === 0 && labPass.length === 0, cannot.length + labPass.length ? `${cannot.length + labPass.length} times not` : 'yes',
        [...cannot, ...labPass].map(c => `${c.primitiveId ?? ''} ${c.itemId ?? ''}: ${c.reason}`)),
      check('Pip answers a tap within 1 s', med(tapMs) == null ? null : med(tapMs) <= 1000, med(tapMs) == null ? 'no taps' : `median ${s(med(tapMs))} s, worst ${s(Math.max(...tapMs.filter(x => x != null)))} s`),
      check('Pip answers speech within 2 s', med(speechMs) == null ? null : med(speechMs) <= 2000, med(speechMs) == null ? 'no speech' : `median ${s(med(speechMs))} s, worst ${s(Math.max(...speechMs.filter(x => x != null)))} s`),
      check('Nothing the child did went unanswered (10 s)', noReply.length === 0, `${noReply.length}`, noReply.map(r => `${s(r.at)} s ${r.kind} "${r.what}"`)),
      check('"I don\'t know" gets help within 4 s', dontKnow.length ? dontKnow.every(d => d.helped) : null, dontKnow.length ? `${dontKnow.filter(d => d.helped).length} of ${dontKnow.length}` : 'not tried',
        dontKnow.map(d => `${s(d.at)} s: ${d.line ?? 'nothing'}`)),
      check('Silence gets a nudge', silent.length ? silent.every(d => d.helped) : null, silent.length ? `${silent.filter(d => d.helped).length} of ${silent.length}` : 'not tried', silent.map(d => `${s(d.at)} s: ${d.line ?? 'nothing'}`)),
      check('No silence over 5 s from Pip', gaps.length === 0, `${gaps.length}`, gaps.map(g => `${s(g.at)} s: ${g.seconds.toFixed(0)} s after ${g.after === 'the child acted' ? g.after : `"${g.after}"`}`)),
      check('Right answers move on (25 s)', stuck.length === 0, `${stuck.length} stuck`, stuck.map(x => `${x.primitiveId ?? ''} ${x.itemId ?? ''} ${x.reason ?? ''}`)),
      check('No answer given away', giveaways.length === 0, `${giveaways.length}`, giveaways.map(g => `${s(g.at)} s "${g.answer}": ${g.line}`)),
      check('No question with nothing to answer on', offTask.length === 0, `${offTask.length}`, offTask.map(o => `${s(o.at)} s: ${o.line}`)),
      check('No narrating or recapping', narrate.length === 0, `${narrate.length}`, narrate.map(o => `${s(o.at)} s: ${o.line}`)),
      check('Pip talks under half the time', end > start && talking / (end - start) < 0.5, end > start ? `${Math.round(100 * talking / (end - start))}%, longest line ${Math.max(0, ...lines.map(l => wordsIn(l.text)))} words` : '-'),
      check('No page errors', errors.length === 0, `${errors.length}`, errors.map(e => `${e.event}: ${e.text ?? e.key}`)),
    ],
  };
}

const card = score(rows);
if (flags.includes('--json')) { console.log(JSON.stringify(card, null, 1)); process.exit(0); }
const failed = card.checks.filter(c => c.pass === false).length, tried = card.checks.filter(c => c.pass !== null).length;
console.log(`${run.topic ?? path.basename(path.dirname(file))}${run.grade ? ` (${run.grade})` : ''}: ${card.summary.minutes} min, ${card.summary.boards} boards, `
  + `${card.summary.activities.length} activities, ${tried - failed} of ${tried} checks pass`);
for (const c of card.checks) {
  console.log(`${c.pass === null ? ' -  ' : c.pass ? 'pass' : 'FAIL'}  ${c.name.padEnd(44)} ${c.value}`);
  if (c.pass === false) for (const d of c.detail.slice(0, 6)) console.log(`        ${d}`);
}
