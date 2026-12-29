#!/usr/bin/env node
// One lesson as a timeline: what the child did, what the activity asked and judged, what the tutor agent was shown and
// decided, what it asked Pip to say and what Pip really said, side by side, with the places they disagree flagged and the
// side each one points at. Free: reads a file, calls nothing.
//
//   node scripts/lesson-timeline.mjs <run dir | events.jsonl | session ledger .jsonl> [--out <file.html>] [--text]
//
// Reads the pretend child's events (scripts/pretend-child.mjs) and the desktop app's session ledger
// (%APPDATA%\com.lumina.desktop\logs\lumina-sessions\*.jsonl, Pip's real voice). What the agent was shown comes from the
// `asked` / `answered` steps that components/director/askDirector.ts logs (from 2026-12-29); older runs show its decisions only.
// Writes timeline.html beside the input (or --out) and prints the flags.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const arg = args.find(a => !a.startsWith('--'));
const flag = name => args.includes(`--${name}`);
const opt = name => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
if (!arg) { console.error('usage: lesson-timeline.mjs <run dir | events.jsonl | session ledger .jsonl> [--out file.html] [--text]'); process.exit(2); }

// ── Reading either log into one shape: { t, event, ...fields } ──────────────
export function readRows(file) {
  const raw = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  const ledger = raw.some(r => 'at_ms' in r);
  if (!ledger) return { source: 'pretend child (stand-in voice)', rows: raw.sort((a, b) => a.t - b.t) };
  const rows = [], turns = new Map();
  for (const r of raw) {
    const t = r.at_ms, { seq, ts, at_ms, event, ...f } = r;
    if (event.startsWith('director-')) rows.push({ ...f, t, event: `beta-${event.replace(/^director-(beta-)?/, '')}` });
    else if (event === 'ai-transcript') {
      const turn = turns.get(f.turn);
      if (turn) turn.text += f.text; else { const row = { t, event: 'pip-line', text: f.text, turn: f.turn }; turns.set(f.turn, row); rows.push(row); }
    } else if (event === 'user-transcript' && f.finished && (f.text ?? '').trim()) rows.push({ t, event: 'child-say', text: f.text });
    else if (event === 'text-to-ai' && f.asked) rows.push({ t, event: 'voice-asked', text: f.asked });
    else if (event === 'openai-line-refused') rows.push({ t, event: 'pip-refused', said: f.said, asked: f.asked });
    else if (event === 'activity-result') rows.push({ t, event: 'activity-result', ...f });
  }
  return { source: 'session log (Pip\'s real voice)', rows: rows.sort((a, b) => a.t - b.t) };
}

// ── Words ─────────────────────────────────────────────────────────────────
const STOP = new Set(`a an the and or but if of to in on at by for with from up down out over under is are was were be been being am do does did done
have has had it its this that these those there here what which who whom whose when where why how all any both each few more most other some such no nor not only
own same so than too very can will just should now i me my we our you your he she they them their his her him us let lets let's one two three yes great job good
nice well okay ok tap tapped say said look see find picture pictures listen try again turn now next new thing things try time today together let
use used using show showed shows tell told know knew made make makes`.split(/\s+/));
// "same" is a lesson word (heavier, lighter, the same): it stays in.
STOP.delete('same');
const stem = w => { w = w.replace(/'s?$/, ''); if (w.length > 5) w = w.replace(/(ing|ed)$/, ''); if (w.length > 4) w = w.replace(/(es|s)$/, ''); return w.replace(/e$/, ''); };
export const words = text => (String(text ?? '').toLowerCase().match(/[a-z][a-z']+/g) ?? []).filter(w => !STOP.has(w) && w.length > 2).map(stem);
const bag = (...texts) => new Set(texts.flatMap(words));
// For "is this task about the lesson?": every word counts (on, under, five), numbers as digits, a lone capital letter (S) too.
const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const TASK_STOP = new Set('a an the is are was this that it its to of and or but your you me my i we tap tapped picture pictures listen turn say tell find look right yes no thumbs for then there here did do how know which what who pip try again now first one'.split(' '));
export const lessonWords = text => {
  const out = [];
  for (const m of String(text ?? '').matchAll(/\b([A-Z])\b|[A-Za-z][A-Za-z']*|\d+/g)) {
    if (m[1]) { out.push(m[1].toLowerCase()); continue; }
    const w = m[0].toLowerCase(), n = NUMBERS.indexOf(w);
    if (n >= 0) out.push(String(n)); else if (!TASK_STOP.has(w) && (w.length > 1 || /\d/.test(w))) out.push(/\d/.test(w) ? w : stem(w));
  }
  return out;
};
/** Numbers in a range ("5 to 10") count as the lesson's own. */
const lessonBag = (...texts) => {
  const set = new Set(texts.flatMap(lessonWords));
  for (const t of texts) for (const m of String(t ?? '').matchAll(/(\d+)\s*(?:to|-|–|through)\s*(\d+)/g)) for (let i = +m[1]; i <= Math.min(+m[2], +m[1] + 100); i++) set.add(String(i));
  return set;
};
/** Of the asked line's words, the share Pip said. */
export function kept(asked, said) {
  const a = (String(asked).toLowerCase().match(/[a-z0-9']+/g) ?? []), s = new Set(String(said).toLowerCase().match(/[a-z0-9']+/g) ?? []);
  return a.length ? a.filter(w => s.has(w)).length / a.length : 1;
}
const clip = (s, n = 160) => { s = String(s ?? ''); return s.length > n ? `${s.slice(0, n)}…` : s; };
const sec = t => `${(t / 1000).toFixed(1)} s`;

// Which decision event a reply is applied by, so the two show as one row.
const DECISION_OF = { piece: 'beta-pick', 'piece-lines': 'beta-lines', leave: 'beta-leave', next: 'beta-next', move: 'beta-move', ready: 'beta-ready', note: 'beta-note', 'piece-fits': 'beta-off-target' };

export function timeline(rows, run = {}) {
  const items = [], flags = [];
  const add = (t, lane, text, more = {}) => { const it = { t, lane, text, ...more, flags: [] }; items.push(it); return it; };
  const raise = (it, side, what) => { const f = { side, what, t: it.t, item: it }; it.flags.push(f); flags.push(f); };

  const topic = rows.find(r => r.event === 'lesson-open')?.topic ?? run.topic ?? '';
  const objectives = new Map((rows.find(r => r.event === 'beta-plan' && r.objectives)?.objectives ?? run.objectives ?? []).map(o => [o.id, o.text]));
  const recorded = rows.some(r => r.event === 'beta-asked');

  // asked → answered, by ask id; each answer is then handed to the decision event that applied it.
  const asks = new Map();
  for (const r of rows) {
    if (r.event === 'beta-asked') asks.set(r.ask, { kind: r.kind, shown: r.shown, at: r.t, used: false });
    if (r.event === 'beta-answered' && asks.has(r.ask)) Object.assign(asks.get(r.ask), { reply: r.reply, failed: r.failed ?? null, ms: r.ms, answeredAt: r.t });
  }
  const askFor = (r) => {
    const kinds = Object.entries(DECISION_OF).filter(([, e]) => e === r.event).map(([k]) => k);
    let best = null;
    for (const [id, a] of asks) if (!a.used && kinds.includes(a.kind) && (a.answeredAt ?? a.at) <= r.t + 50) best = [id, a];
    if (best) best[1].used = true;
    return best ? { ask: best[0], ...best[1] } : null;
  };

  // What the board is, for the claims check: tasks asked and answers given on the piece now up.
  let piece = { id: null, objective: null, tasks: [], answers: [], intent: '', title: '' };
  const pieces = new Map();
  const said = [];      // lines Pip was asked to say, waiting for her voice
  const planTitles = [];
  const offTasks = new Set();
  let lastChildAt = -1;

  for (const r of rows) {
    const e = r.event;
    if (e === 'lesson-open') add(r.t, 'activity', `Lesson opens: "${clip(r.topic, 200)}" (${r.grade ?? ''})`);
    else if (e === 'beta-plan' && !r.error) {
      for (const p of r.pieces ?? []) { const m = /^(\S+): (\S+?)\/\S+ "(.*)"$/.exec(p); if (m) planTitles.push({ objective: m[1], componentId: m[2], title: m[3] }); }
      add(r.t, 'agent', `Planned ${r.pieces?.length ?? 0} activities`, { detail: { pieces: r.pieces, planned: r.planned, objectives: r.objectives } });
    }
    else if (e === 'beta-built') {
      pieces.set(r.piece, { objective: r.objective, intent: r.intent ?? '', title: r.title ?? '' });
      const it = add(r.t, 'activity', `Built ${r.piece}${r.ok ? '' : ' (failed)'}${r.title ? `: "${r.title}"` : ''}`, { detail: r.intent ? { pick: r.pick, intent: r.intent } : undefined, quiet: true });
      if (!r.ok) raise(it, 'activity', `the builder failed on ${r.piece}`);
    } else if (e === 'beta-show') {
      const kind = /^beta-\d+-(.+)$/.exec(r.piece ?? '')?.[1];
      const planned = planTitles.find(p => p.objective === r.objective && p.componentId === kind);
      piece = { id: r.piece, objective: r.objective, tasks: [], answers: [], title: planned?.title ?? '', intent: '', ...(pieces.get(r.piece) ?? {}) };
      add(r.t, 'activity', `On the board: ${r.piece} (${r.objective}: ${clip(objectives.get(r.objective) ?? '', 120)})`);
    } else if (e === 'beta-ready' && r.task) {
      const a = askFor(r);
      if (r.activityId === piece.id || !piece.id) piece.tasks.push(r.task);
      const it = add(r.t, 'activity', `Asks: "${clip(r.task, 220)}"`, { detail: { 'lines the agent prepared': r.lines, ...(a ? { 'agent was shown': a.shown } : {}) } });
      // A task about none of the lesson's words: the builder made something off the lesson, or the words differ. A check, not a verdict.
      const lesson = lessonBag(topic, objectives.get(piece.objective) ?? [...objectives.values()].join(' '), piece.title, piece.intent);
      const task = lessonWords(r.task);
      if (lesson.size && task.length >= 2 && !task.some(w => lesson.has(w)) && !offTasks.has(r.task) && offTasks.add(r.task))
        raise(it, 'activity', `check: this task uses no word of the lesson's topic, objective or the piece it was built for${piece.title ? ` ("${clip(piece.title, 80)}")` : ''}`);
    } else if (e === 'beta-answered' && asks.get(r.ask)?.kind === 'spoken') {
      // Pip's reply to a spoken answer goes straight to her voice, with no line of the lesson's own.
      const a = asks.get(r.ask), line = a.reply?.result?.line;
      const it = add(r.t, 'pip', line ? `asked to say: "${clip(line, 220)}"` : 'reply to a spoken answer: none (the app says its fallback)', { source: `the agent (spoken #${r.ask})`, detail: { 'agent was shown': a.shown, 'agent answered': a.reply } });
      if (line) said.push({ line, it, at: r.t });
    } else if (e === 'host-line' && /^\(.*\)$/.test(r.text ?? '') && r.text !== "(the tutor's line)" && !(recorded && /^\(Pip's reply/.test(r.text))) {
      // A line the app sends with no text of its own in the log: the agent's reply to a spoken answer (older runs), the task again.
      const reply = /^\(Pip's reply/.test(r.text);
      said.push({ line: null, it: add(r.t, 'pip', reply ? 'asked to say the agent\'s reply to a spoken answer (not recorded in this run)' : `asked to say ${r.text.slice(1, -1)}`, { source: reply ? 'the agent (spoken)' : 'the app' }), at: r.t });
    } else if (e === 'beta-asked' || e === 'beta-answered') { /* shown with the decision that used it */ }
    else if (['beta-pick', 'beta-lines', 'beta-leave', 'beta-next', 'beta-move', 'beta-note', 'beta-off-target'].includes(e)) {
      const a = askFor(r);
      const what = {
        'beta-pick': () => `Picks ${r.pick ?? 'nothing'} for ${r.objective}${r.why ? `, because "${clip(r.why, 140)}"` : ''}`,
        'beta-lines': () => `Writes Pip's lines for ${r.piece}${r.ok ? '' : ' (none: plain lines)'}`,
        'beta-leave': () => `${r.move === 'go' ? 'Moves on' : 'Stays'}${r.why ? `, because "${clip(r.why, 140)}"` : ''}`,
        'beta-next': () => `After the piece (${r.end}): ${r.move}${r.piece ? ` → ${r.piece}` : ''}${r.why ? `, because "${clip(r.why, 140)}"` : ''}`,
        'beta-move': () => `Child said "${clip(r.said, 80)}" → ${r.move ?? 'no answer'}`,
        'beta-note': () => 'Answers a note from the activity',
        'beta-off-target': () => `Drops ${r.piece}: off the objective (confidence ${r.confidence})`,
      }[e]();
      const shown = a?.shown;
      const it = add(r.t, 'agent', what, { detail: { ...(shown ? { 'agent was shown': shown } : {}), ...(a ? { 'agent answered': a.reply } : {}), decision: strip(r) }, line: r.line ?? r.say ?? null, ms: a?.ms ?? r.ms });
      if (r.by === 'code' || (a && !a.reply)) raise(it, 'agent', `the agent gave no answer${a?.failed ? ` (${a.failed})` : ''}: the app's plain rule decided`);
      // A closing line that tells the child what they did must rest on what the agent was shown they did.
      const line = r.line ?? r.say;
      if ((e === 'beta-next' || e === 'beta-leave') && line && /\byou\b/i.test(line)) {
        const did = shown?.did ?? r.did ?? piece.answers;
        const done = bag(...did, ...(shown?.tries ?? []).map(x => x.title), ...piece.tasks);
        const lesson = bag(topic, shown?.objective ?? objectives.get(piece.objective) ?? '', ...objectives.values());
        // The topic's own words (scale, objects) are the setting; the objective's other words (heavier, lighter, same) are what it asks the child to do.
        const setting = bag(topic);
        const claimed = [...new Set((line.toLowerCase().match(/[a-z][a-z']+/g) ?? []).filter(w => { const k = words(w)[0]; return k && lesson.has(k) && !setting.has(k) && !done.has(k); }))];
        if (claimed.length) raise(it, 'agent', `check: tells the child they did what only the objective says (${claimed.join(', ')}). ${shown ? 'It was shown the child did' : 'The child\'s answers on this piece'}: ${clip(did.join(' | '), 200) || 'nothing'}`);
      }
    } else if (e === 'beta-answer') {
      piece.answers.push(...(r.notes ?? []));
      add(r.t, 'activity', `Judged ${r.verdict === true ? 'right' : r.verdict === false ? 'not right' : 'no verdict'}: ${clip((r.notes ?? []).join(' '), 160)}`);
    } else if (e === 'beta-result') add(r.t, 'activity', `${r.piece} finished: ${r.success ? 'passed' : 'not passed'} (${r.score})`);
    else if (e === 'judge' && r.status !== 'stale') add(r.t, 'activity', `Spoken answer judge: ${r.verdict} (${r.reason})`, { quiet: true });
    else if (e === 'beta-finished') add(r.t, 'agent', `Lesson over: ${(r.runs ?? []).map(x => `${x.id} ${x.status} [${x.tries.join(', ')}]`).join('; ')}`);
    else if (e === 'beta-help') add(r.t, 'agent', `"${clip(r.said, 60)}" answered with the prepared help line`, { line: r.say });
    else if (e === 'child-act') { lastChildAt = r.t; piece.answers.push(...(r.inputs ?? []).map(i => i.label ?? i.text ?? '').filter(Boolean)); add(r.t, 'child', `${(r.inputs ?? []).map(i => `${i.type} ${i.target ?? ''}`.trim()).join(', ') || 'acts'}${r.intent ? ` (means: ${r.intent})` : ''}`); }
    else if (e === 'child-say') { lastChildAt = r.t; piece.answers.push(r.text); add(r.t, 'child', `says "${clip(r.text, 120)}"`); }
    else if (e === 'child-silent') add(r.t, 'child', `stays quiet ${r.seconds} s`);
    else if (e === 'beta-tap') { lastChildAt = r.t; add(r.t, 'child', `taps the ${r.name} on the drawing`); }
    else if (e === 'beta-say') {
      const source = sourceOf(r, items, asks);
      if (r.from === 'runtime') piece.tasks.push(r.line);
      const it = add(r.t, 'pip', `asked to say: "${clip(r.line, 220)}"`, { source });
      said.push({ line: r.line, it, at: r.t });
    } else if (e === 'voice-asked') {
      const last = said.at(-1); if (last) (last.it.detail ??= {})['what the voice model was given'] = r.text;
    } else if (e === 'pip-refused') raise(add(r.t, 'pip', `refused or changed the line: "${clip(r.said, 160)}"`), 'pip', 'the voice model would not say the line as asked');
    else if (e === 'pip-line') {
      // Her words, against the lines she was asked for, oldest first.
      let best = -1, score = 0;
      said.slice(0, 4).forEach((s, i) => { const k = s.line === null ? (r.t - s.at < 6000 ? 0.99 : 0) : kept(s.line, r.text); if (k > score) { score = k; best = i; } });
      if (best >= 0 && score >= 0.5) {
        const s = said.splice(0, best + 1).at(-1);
        s.it.said = r.text; s.it.saidAt = r.t;
        if (score < 0.85 && s.line !== null) raise(s.it, 'pip', `Pip changed the line (kept ${Math.round(score * 100)}% of its words): "${clip(r.text, 200)}"`);
      } else {
        const it = add(r.t, 'pip', `said, with no ask in the log: "${clip(r.text, 220)}"`);
        raise(it, 'app', 'Pip said a line the lesson never logged asking for: an activity speaking on its own, or a path the log misses');
      }
    }
  }
  // Lines never spoken. A line asked with the lesson already over is not hers to say.
  const end = rows.at(-1)?.t ?? 0;
  for (const s of said) if (end - s.at > 15000) raise(s.it, 'pip', 'Pip never said this line');
  return { items: items.sort((a, b) => a.t - b.t), flags, recorded, topic, objectives };
}

const strip = r => { const { t, event, type, activityId, ...rest } = r; return rest; };

/** Who wrote a line Pip was asked to say: the activity's own task, a reply of the agent (by ask id), or the app. */
function sourceOf(r, items, asks) {
  if (r.from === 'runtime') return 'the activity (its own task line)';
  const line = String(r.line ?? '').trim();
  if (!line) return null;
  let hit = null;
  for (const [id, a] of asks) if (a.answeredAt <= r.t && JSON.stringify(a.reply ?? '').includes(JSON.stringify(line).slice(1, -1))) hit = `the agent (${a.kind} #${id})`;
  if (hit) return hit;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    if (it.lane === 'agent' && it.line && it.line.trim() === line) return `the agent (${it.text.split(/[,:(]/)[0].toLowerCase()})`;
    if (it.detail?.['lines the agent prepared'] && JSON.stringify(it.detail['lines the agent prepared']).includes(JSON.stringify(line).slice(1, -1))) return 'the agent (lines prepared for the task)';
  }
  return 'the app';
}

// ── Output ─────────────────────────────────────────────────────────────────
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SIDES = { agent: 'The agent', pip: 'Pip (the voice)', activity: 'The activity', app: 'The app' };

export function html({ items, flags, recorded, topic }, source, title) {
  const bySide = Object.keys(SIDES).map(s => [s, flags.filter(f => f.side === s).length]).filter(([, n]) => n);
  const row = (it, i) => {
    const cell = lane => lane === it.lane ? `<div class="${it.quiet ? 'quiet' : ''}">${esc(it.text)}${it.source ? `<div class="src">written by ${esc(it.source)}</div>` : ''}${it.said !== undefined ? `<div class="said">said: “${esc(it.said)}”</div>` : ''}${it.line && it.lane === 'agent' ? `<div class="src">line: “${esc(it.line)}”</div>` : ''}${it.ms != null && it.lane === 'agent' ? `<div class="src">${(it.ms / 1000).toFixed(1)} s</div>` : ''}${it.detail ? `<details><summary>${it.detail['agent was shown'] ? 'what it was shown' : 'details'}</summary><pre>${esc(JSON.stringify(it.detail, null, 1))}</pre></details>` : ''}</div>` : '';
    return `<tr id="r${i}" class="${it.flags.length ? 'flagged' : ''}"><td class="t">${sec(it.t)}</td>${['child', 'activity', 'agent', 'pip'].map(l => `<td class="${l}">${cell(l)}</td>`).join('')}<td class="f">${it.flags.map(f => `<div class="flag ${f.side}">${esc(SIDES[f.side])}: ${esc(f.what)}</div>`).join('')}</td></tr>`;
  };
  const index = new Map(items.map((it, i) => [it, i]));
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{font:14px/1.45 system-ui,sans-serif;margin:24px;color:#1d2430;background:#fafbfc}h1{font-size:20px;margin:0 0 4px}
.meta{color:#5b6573;margin-bottom:16px}.flags li{margin:3px 0}.flags a{color:inherit}
table{border-collapse:collapse;width:100%;background:#fff}th,td{border-bottom:1px solid #e6e9ee;padding:6px 8px;vertical-align:top;text-align:left}
th{position:sticky;top:0;background:#eef1f5;font-weight:600}td.t{white-space:nowrap;color:#5b6573;width:60px}
td.child,td.activity,td.agent,td.pip{width:20%}td.f{width:20%}.quiet{color:#7a8491}.src,.said{font-size:12px;color:#5b6573;margin-top:2px}
.said{color:#1d2430}tr.flagged{background:#fff8ec}.flag{font-size:12px;border-left:3px solid;padding-left:6px;margin:2px 0}
.flag.agent{border-color:#c2410c}.flag.pip{border-color:#7c3aed}.flag.activity{border-color:#0f766e}.flag.app{border-color:#475569}
details{margin-top:4px}summary{cursor:pointer;font-size:12px;color:#2554c7}pre{white-space:pre-wrap;font-size:11px;background:#f4f6f8;padding:6px;max-height:360px;overflow:auto}
.note{background:#fff3cd;padding:8px 12px;margin-bottom:12px}</style></head><body>
<h1>${esc(title)}</h1><div class="meta">${esc(topic)} · ${esc(source)} · ${items.length} steps</div>
${recorded ? '' : '<div class="note">This run was recorded before the lesson log kept what the agent was shown, so agent rows show its decisions only. Flags about claims use the child\'s answers on the board instead.</div>'}
<h2>Where the sides disagree (${flags.length})</h2>
${bySide.length ? `<p>${bySide.map(([s, n]) => `${esc(SIDES[s])}: ${n}`).join(' · ')}</p>` : '<p>None found.</p>'}
<ul class="flags">${flags.map(f => `<li><a href="#r${index.get(f.item)}">${sec(f.t)}</a> <b>${esc(SIDES[f.side])}</b>: ${esc(f.what)}</li>`).join('')}</ul>
<table><thead><tr><th>time</th><th>Child</th><th>Activity</th><th>Agent</th><th>Pip</th><th>Flags</th></tr></thead><tbody>
${items.map(row).join('\n')}</tbody></table></body></html>`;
}

export function text({ items, flags }) {
  const out = items.map(it => `${sec(it.t).padStart(8)}  ${it.lane.padEnd(8)} ${it.text}${it.said !== undefined && it.said !== null ? `\n${' '.repeat(19)}said: "${clip(it.said, 200)}"` : ''}${it.flags.map(f => `\n${' '.repeat(19)}!! ${SIDES[f.side]}: ${f.what}`).join('')}`);
  return out.join('\n');
}

// ── Run ────────────────────────────────────────────────────────────────────
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('lesson-timeline.mjs')) {
  const file = fs.statSync(arg).isDirectory() ? path.join(arg, 'events.jsonl') : arg;
  const run = (() => { try { return JSON.parse(fs.readFileSync(path.join(path.dirname(file), 'run.json'), 'utf8')); } catch { return {}; } })();
  // Older runs did not log the objectives: the recorded intro has them.
  try {
    const tape = JSON.parse(fs.readFileSync(path.join(path.dirname(file), 'cassette.json'), 'utf8'));
    const intro = tape.entries?.find(x => x.req?.action === 'generateIntroBriefing');
    const objs = intro && JSON.parse(intro.body).objectives;
    if (Array.isArray(objs) && !run.objectives) run.objectives = objs.map(o => ({ id: o.id, text: o.text }));
  } catch { /* no cassette */ }
  const { source, rows } = readRows(file);
  const tl = timeline(rows, run);
  const title = `Lesson timeline: ${path.basename(fs.statSync(arg).isDirectory() ? arg : path.dirname(file))}`;
  const out = opt('out') ?? path.join(path.dirname(file), 'timeline.html');
  fs.writeFileSync(out, html(tl, source, title));
  if (flag('text')) console.log(text(tl), '\n');
  console.log(`${tl.items.length} steps, ${tl.flags.length} flags${tl.recorded ? '' : ' (no record of what the agent was shown in this run)'} → ${out}`);
  for (const f of tl.flags) console.log(`  ${sec(f.t).padStart(8)}  ${SIDES[f.side]}: ${f.what}`);
}
