/**
 * What the activity on the board tells the tutor, said by Pip. Under the lesson director she speaks only exact lines, so the
 * notes activities write for the tutor ("a true/false question came up", "the answer was right") would be dropped: the child
 * got a comparison panel's question right in silence (Chris, 2026-12-28). Every directed session uses this hook, so every
 * activity is heard, whether or not it has a boss:
 * what happened goes to the tutor agent (`/api/lumina/director` kind `note`), which decides what Pip says about it, or that
 * nothing needs saying (Chris, 12-28: "it should really be coming from the tutor"). The activity has already judged the answer.
 * The app is only the net: an answer the tutor has not spoken to in `NET_MS` gets a short plain line of ours, logged as `net`.
 */
import { useEffect, useRef } from 'react';
import type { ActivityNote } from '@/contexts/LuminaAIContext';
import { exactWords, noteVerdict, praiseLine, tryAgainLine } from '../../service/director/praise';
import { SoundManager } from '../../utils/SoundManager';

/** Notes and sounds this close together are one moment: a tap that also brings up a question. */
const BURST_MS = 120;
/** How long an answer waits for the tutor's words before the app says something short itself. */
export const NET_MS = 2500;

/** An answer this recent is the one that finished the activity. */
const JUST_NOW_MS = 6000;
/** From this many misses running the tutor is asked whether to go on with the activity at all. The boss shows help after the second and
 *  an easier item after the third, so the child has had both. */
export const WEARING_MISSES = 4;

export interface ActivityNotesOptions {
  subscribe: ((listener: (note: ActivityNote) => void) => () => void) | undefined;
  /** The activity on the board, or null when none is (its notes are then nobody's). */
  active: () => { instanceId: string; kind: string; title: string } | null;
  /** An activity with a boss says each checked answer in its notes, so its sounds add nothing. */
  hasBoss: (instanceId: string) => boolean;
  /** Pip is still opening the activity and the child has not touched it: what it says on arrival waits for her to finish. */
  opening?: () => boolean;
  gradeLevel: string;
  recent: () => string[];
  /** Pip says it; `still` is asked just before, so a line whose moment has passed is not said. An answer's line cuts in on whatever
   *  she is saying: the child has already moved past it. */
  say: (line: string, still: () => boolean, answer: boolean) => void | Promise<void>;
  /** The task on the board as Pip says it, so what the tutor says about an answer is about that task. */
  task?: (instanceId: string) => string | undefined;
  /** Pip has spoken to a wrong answer: the task opens for another try, so the child's next tap counts. */
  reopen?: (instanceId: string) => void;
  /** The activity judged an answer, before anything is said about it. */
  answered?: (right: boolean, what: string) => void;
  /** The tutor stops an activity that is wearing the child out; Pip has said so. Without it the tutor is not asked. */
  stop?: (instanceId: string) => void;
  log: (event: string, fields: Record<string, unknown>) => void;
}

/** Returns `answered`: resolves once Pip has said her line for an answer just given, and tells whether there was one. */
export function useActivityNotes(options: ActivityNotesOptions): { answered: () => Promise<boolean> } {
  const lastAnswer = useRef<{ at: number; said: Promise<unknown> } | null>(null);
  const latest = useRef(options); latest.current = options;
  const { subscribe } = options;
  useEffect(() => {
    if (!subscribe) return;
    let notes: string[] = [], correct: boolean | null = null, spoke = false;
    let timer: ReturnType<typeof setTimeout> | null = null, moment = 0, live = true;
    let misses = { on: '', n: 0 };
    let asking = false, next: (() => void) | null = null;
    const arm = () => { timer ??= setTimeout(flush, BURST_MS); };
    const flush = () => {
      timer = null;
      const o = latest.current, on = o.active();
      const batch = notes.slice(-6), judged = batch.map(noteVerdict);
      const verdict = correct === false || judged.includes(false) ? false : correct === true || judged.includes(true) ? true : null;
      if (on && verdict === null && notes.length && o.opening?.()) { arm(); return; }
      const own = spoke;
      notes = []; correct = null; spoke = false;
      // An activity that says its own line for this moment needs nothing added.
      if (!on || (own && !batch.length)) return;
      // An activity that only plays the sound: the tutor is told what it means.
      if (!batch.length) batch.push(verdict ? 'The child just got an answer right.' : 'The child just got an answer wrong and can try again.');
      if (misses.on !== on.instanceId) misses = { on: on.instanceId, n: 0 };
      if (verdict !== null) { misses.n = verdict ? 0 : misses.n + 1; o.answered?.(verdict, batch[judged.findIndex(j => j === verdict)] ?? batch[0]); }
      const missesInARow = verdict === false && o.stop && misses.n >= WEARING_MISSES ? misses.n : undefined;
      const mine = ++moment, task = o.task?.(on.instanceId)?.slice(0, 600);
      // An answer is always spoken to while its activity is up; anything else only until the next thing happens.
      const still = () => live && latest.current.active()?.instanceId === on.instanceId && (verdict !== null || mine === moment);
      // A scripted activity writes the exact words itself: they are said as they are.
      const script = batch.map(exactWords).filter(Boolean).pop();
      if (script) { o.log('note', { notes: batch.map(n => n.slice(0, 160)), verdict, line: script, wrote: false }); void o.say(script, still, false); return; }
      const ask = () => {
        if (!still()) { done(); return; }
        asking = true;
        const t0 = Date.now();
        // The net: an answer is never met with silence, however slow the tutor is.
        let netted = false, stopping = false;
        const told: (void | Promise<void>)[] = [];
        const net = (why: string) => {
          if (netted || verdict === null || !still()) return;
          netted = true;
          const line = verdict ? praiseLine() : tryAgainLine();
          latest.current.log('net', { why, verdict, line, ms: Date.now() - t0 });
          told.push(latest.current.say(line, still, true));
        };
        const slow = setTimeout(() => net('slow'), NET_MS);
        const write = (about: string[], answer: boolean | null) => writeLine({ gradeLevel: o.gradeLevel, activity: { kind: on.kind, title: on.title },
          notes: about.map(n => n.slice(0, 2000)), ...(task ? { task } : {}), ...(missesInARow && answer === false ? { missesInARow } : {}), ...(answer === null ? {} : { answer: answer ? 'right' : 'wrong' }), recent: latest.current.recent().slice(-6) });
        // What came with the answer (the next question) must be said even when the net has spoken for the answer itself.
        const rest = verdict === null ? [] : batch.filter((_, i) => judged[i] === null && judged.some(j => j !== null));
        const said = write(batch, verdict).then(async ({ line, stop }) => {
          stopping = Boolean(stop && missesInARow && !netted);
          clearTimeout(slow);
          latest.current.log('note', { notes: batch.map(n => n.slice(0, 160)), verdict, line, ...(missesInARow ? { missesInARow, stop: stopping } : {}), late: netted, ms: Date.now() - t0 });
          if (line === null) net('no answer');
          if (line && !netted) told.push(latest.current.say(line, still, verdict !== null));
          else if (netted && rest.length && still()) { const { line: more } = await write(rest, null); if (more) told.push(latest.current.say(more, still, false)); }
        }).finally(done).then(() => Promise.all(told))
          .then(() => { if (verdict !== false || !still()) return;
            if (stopping && misses.n >= WEARING_MISSES) { misses.n = 0; latest.current.stop?.(on.instanceId); } else latest.current.reopen?.(on.instanceId); });
        if (verdict !== null) lastAnswer.current = { at: t0, said };
      };
      const done = () => { asking = false; const n = next; next = null; n?.(); };
      // One at a time; what waits behind it is the newest, except that an answer is not dropped for a tap.
      if (!asking) ask(); else if (verdict !== null || !next) next = ask;
    };
    const offNotes = subscribe(note => {
      const on = latest.current.active();
      if (!on || (note.from && note.from !== on.instanceId)) return;
      if (note.said) spoke = true; else notes.push(note.text);
      arm();
    });
    const offAnswers = SoundManager.onAnswer(right => {
      const on = latest.current.active();
      if (!on || latest.current.hasBoss(on.instanceId)) return;
      correct = right;
      arm();
    });
    return () => { live = false; next = null; if (timer) clearTimeout(timer); offNotes(); offAnswers(); };
  }, [subscribe]);
  return useRef({
    answered: async () => {
      // The moment is still being gathered when the activity finishes in the same breath.
      await new Promise(r => setTimeout(r, BURST_MS * 2));
      const last = lastAnswer.current;
      if (!last || Date.now() - last.at > JUST_NOW_MS) return false;
      await last.said;
      return true;
    },
  }).current;
}

async function writeLine(body: Record<string, unknown>): Promise<{ line: string | null; stop?: boolean }> {
  try {
    const res = await fetch('/api/lumina/director', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'note', ...body }) });
    const result = res.ok ? ((await res.json()) as { result?: { line?: unknown; stop?: unknown } | null }).result : null;
    return { line: typeof result?.line === 'string' ? result.line.trim() : null, stop: result?.stop === true };
  } catch { return { line: null }; }
}
