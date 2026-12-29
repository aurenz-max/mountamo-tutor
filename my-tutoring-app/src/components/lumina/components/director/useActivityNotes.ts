/**
 * What the activity on the board tells the tutor, said by Pip. Under the lesson director she speaks only exact lines, so the
 * notes activities write for the tutor ("a true/false question came up", "the answer was right") would be dropped: the child
 * got a comparison panel's question right in silence (Chris, 2026-12-28). Every directed session uses this hook, so every
 * activity is heard, whether or not it has a boss:
 * what happened goes to the tutor agent (`/api/lumina/director` kind `note`), which decides what Pip says about it, or that
 * nothing needs saying (Chris, 12-28: "it should really be coming from the tutor"). The activity has already judged the answer.
 * An answer is never kept waiting for the agent (Chris, 12-28, "it feels unnatural"): the agent writes Pip's replies when the task
 * comes up (`readyLines.ts`), and Pip says the one that fits the moment the activity has judged. The app is only the net: a child who
 * answers before the lines are there gets a short plain one of ours, logged `by: code`.
 */
import { useCallback, useEffect, useRef } from 'react';
import type { ActivityNote } from '@/contexts/LuminaAIContext';
import { exactWords, noteVerdict, praiseLine, tryAgainLine } from '../../service/director/praise';
import { SoundManager } from '../../utils/SoundManager';
import { readyLine, ReadyReplies, type BoardTask, type Ready } from './readyLines';
import { askDirector } from './askDirector';
import type { ChildReading } from '../../service/learner/printCheck';

/** Notes and sounds this close together are one moment: a tap that also brings up a question. */
const BURST_MS = 120;
/** A boss's note and its wrong sound this close together are one answer. */
const SAME_ANSWER_MS = 600;
/** How long an answer waits for a prepared line that is still on its way. */
const GRACE_MS = 250;
/** How long the tutor has, after several misses, to say whether to go on before the app says something short itself. */
export const NET_MS = 2500;

/** An answer this recent is the one that finished the activity: its result can take several seconds to come (12-28: 7 to 15). */
const JUST_NOW_MS = 20_000;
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
  /** How well the child reads, once known: Pip's prepared lines never tell a child who cannot read to read. */
  child?: () => ChildReading | undefined;
  recent: () => string[];
  /** Pip says it; `still` is asked just before, so a line whose moment has passed is not said. An answer's line cuts in on whatever
   *  she is saying: the child has already moved past it. */
  say: (line: string, still: () => boolean, answer: boolean) => void | Promise<void>;
  /** The task on the board, so the tutor can write the replies to its answer ahead (`boardTask`). */
  task?: (instanceId: string) => (BoardTask & { open: boolean }) | undefined;
  /** Calls back when the task may have changed: the lesson workspace's runtime. */
  subscribeTask?: (listener: () => void) => () => void;
  /** Pip has spoken to a wrong answer: the task opens for another try, so the child's next tap counts. */
  reopen?: (instanceId: string) => void;
  /** The activity judged an answer, before anything is said about it. */
  answered?: (right: boolean, what: string) => void;
  /** The tutor stops an activity that is wearing the child out; Pip has said so. Without it the tutor is not asked. */
  stop?: (instanceId: string) => void;
  log: (event: string, fields: Record<string, unknown>) => void;
}

/** Returns `answered`: resolves once Pip has said her line for an answer just given, and tells whether there was one; and `help`: the
 *  tutor's prepared line for a child who does not know what to do, once a task. */
export function useActivityNotes(options: ActivityNotesOptions): { answered: () => Promise<boolean>; help: (taskKey: string) => string | null } {
  const lastAnswer = useRef<{ at: number; said: Promise<unknown> } | null>(null);
  const latest = useRef(options); latest.current = options;
  const { subscribe, subscribeTask } = options;
  const ready = useRef<ReadyReplies | null>(null);
  ready.current ??= new ReadyReplies((event, fields) => latest.current.log(event, fields));

  // The task on the board has changed: the tutor writes the replies to its answer now, while the child is still looking.
  useEffect(() => {
    const look = () => {
      const o = latest.current, on = o.active(), task = on ? o.task?.(on.instanceId) : undefined;
      if (on && task?.open && ready.current!.now?.about.key !== task.key)
        ready.current!.prepare({ ...task, task: task.say, kind: on.kind, title: on.title, gradeLevel: o.gradeLevel, recent: o.recent(), child: o.child?.() });
    };
    look();
    return subscribeTask?.(look);
  }, [subscribeTask]);

  useEffect(() => {
    if (!subscribe) return;
    let notes: string[] = [], correct: boolean | null = null, spoke = false;
    let timer: ReturnType<typeof setTimeout> | null = null, moment = 0, live = true;
    let misses = { on: '', n: 0 };
    let asking = false, next: (() => void) | null = null, answers = 0;
    let held: Ready | null | undefined, judgedAt = 0;
    const hold = () => { if (held === undefined) held = ready.current!.now; };
    const arm = (ms = BURST_MS) => { if (timer && ms < BURST_MS) { clearTimeout(timer); timer = null; } timer ??= setTimeout(flush, ms); };
    const flush = () => {
      timer = null;
      const o = latest.current, on = o.active();
      const batch = notes.slice(-6), judged = batch.map(noteVerdict);
      const verdict = correct === false || judged.includes(false) ? false : correct === true || judged.includes(true) ? true : null;
      if (on && verdict === null && notes.length && o.opening?.()) { arm(); return; }
      const own = spoke, lines = held ?? null;
      notes = []; correct = null; spoke = false; held = undefined;
      // An activity that says its own line for this moment needs nothing added.
      if (!on || (own && !batch.length)) return;
      // An activity that only plays the sound: the tutor is told what it means.
      if (!batch.length) batch.push(verdict ? 'The child just got an answer right.' : 'The child just got an answer wrong and can try again.');
      if (misses.on !== on.instanceId) misses = { on: on.instanceId, n: 0 };
      const mine = ++moment, task = o.task?.(on.instanceId);
      // An answer is always spoken to while its activity is up; anything else only until the next thing happens.
      const still = () => live && latest.current.active()?.instanceId === on.instanceId && (verdict !== null || mine === moment);
      // A scripted activity writes the exact words itself: they are said as they are.
      const script = batch.map(exactWords).filter(Boolean).pop();
      const write = (about: string[], answer: boolean | null, missesInARow?: number) => writeLine({ gradeLevel: o.gradeLevel, activity: { kind: on.kind, title: on.title },
        notes: about.map(n => n.slice(0, 2000)), ...(task ? { task: task.say.slice(0, 600) } : {}), ...(missesInARow ? { missesInARow } : {}), ...(answer === null ? {} : { answer: answer ? 'right' : 'wrong' }), recent: latest.current.recent().slice(-6) });

      /** An activity with no boss tells of its question only in its notes: the replies to its answer are written from the question as asked. */
      const asked = (line: string | null, about: string[]) => {
        if (!task && line?.includes('?')) ready.current!.prepare({ key: `${on.instanceId}#${mine}`, kind: on.kind, title: on.title, task: `${line}\n${about.join('\n')}`, gradeLevel: o.gradeLevel, recent: o.recent(), child: o.child?.() });
      };

      if (verdict !== null) {
        misses.n = verdict ? 0 : misses.n + 1;
        const what = batch[judged.findIndex(j => j === verdict)] ?? batch[0];
        o.answered?.(verdict, what);
        if (script) { o.log('note', { notes: batch.map(n => n.slice(0, 160)), verdict, line: script, wrote: false }); void o.say(script, still, false); return; }
        lastAnswer.current = { at: Date.now(), said: answer(verdict, what) };
        return;
      }
      if (script) { o.log('note', { notes: batch.map(n => n.slice(0, 160)), verdict, line: script, wrote: false }); void o.say(script, still, false); return; }
      const ask = () => {
        if (!still()) { done(); return; }
        asking = true;
        const t0 = Date.now();
        void write(batch, null).then(({ line }) => {
          asked(line, batch);
          latest.current.log('note', { notes: batch.map(n => n.slice(0, 160)), verdict, line, ms: Date.now() - t0 });
          if (line) return latest.current.say(line, still, false);
        }).finally(done);
      };
      const done = () => { asking = false; const n = next; next = null; n?.(); };
      // One at a time; what waits behind it is the newest.
      if (!asking) ask(); else next = ask;

      /** The child has answered. Pip says the line that was written for this, at once; the tutor's part comes after it. */
      async function answer(right: boolean, what: string): Promise<void> {
        const at = Date.now(), mineOf = ++answers, told: (void | Promise<void>)[] = [];
        // After this many misses the tutor chooses whether to go on at all, and its line says so.
        const wearing = !right && latest.current.stop && misses.n >= WEARING_MISSES;
        let stopping = false, line: string | null;
        if (wearing) {
          const wrote = await Promise.race([write(batch, false, misses.n), new Promise<null>(r => setTimeout(() => r(null), NET_MS))]);
          line = wrote?.line ?? null; stopping = Boolean(line && wrote?.stop);
        } else line = await readyLine(lines, right, what, GRACE_MS);
        const own = !line;
        line ??= right ? praiseLine() : tryAgainLine();
        latest.current.log('answer', { notes: batch.map(n => n.slice(0, 160)), verdict: right, line, by: own ? 'code' : 'tutor', ...(wearing ? { missesInARow: misses.n, stop: stopping } : {}), ms: Date.now() - at });
        told.push(latest.current.say(line, still, true));
        ready.current!.spoken(lines, right, what, latest.current.recent());
        // The next question came up with the answer: it is asked after the reply.
        const rest = batch.filter((_, i) => judged[i] === null && judged.some(j => j !== null));
        if (rest.length && still()) {
          const { line: more } = await write(rest, null);
          asked(more, rest);
          if (more) told.push(latest.current.say(more, still, false));
        }
        await Promise.all(told);
        // A newer answer has come while she spoke: opening the task again would undo it.
        if (right || !still() || mineOf !== answers) return;
        if (stopping && misses.n >= WEARING_MISSES) { misses.n = 0; latest.current.stop?.(on!.instanceId); } else latest.current.reopen?.(on!.instanceId);
      }
    };
    const offNotes = subscribe(note => {
      const on = latest.current.active();
      if (!on || (note.from && note.from !== on.instanceId)) return;
      if (note.said) spoke = true; else { notes.push(note.text); if (noteVerdict(note.text) !== null) { judgedAt = Date.now(); hold(); } }
      // A boss tells of an answer in one note, so there is nothing more to gather.
      arm(held !== undefined && latest.current.hasBoss(on.instanceId) ? 0 : BURST_MS);
    });
    const offAnswers = SoundManager.onAnswer(right => {
      const on = latest.current.active();
      if (!on) return;
      if (latest.current.hasBoss(on.instanceId)) {
        // Its answers come as notes. A wrong step it only plays the sound for (a wrong cell on the way to an answer) sends none, and the
        // child got a buzz and no word: no note in this moment means the sound is the report.
        if (!right) setTimeout(() => { if (live && latest.current.active()?.instanceId === on.instanceId && Date.now() - judgedAt > SAME_ANSWER_MS) { correct = false; hold(); arm(0); } }, SAME_ANSWER_MS / 2);
        return;
      }
      correct = right;
      hold();
      arm();
    });
    return () => { live = false; next = null; if (timer) clearTimeout(timer); offNotes(); offAnswers(); };
  }, [subscribe]);
  return useRef({
    help: (key: string) => ready.current?.help(key) ?? null,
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
    const result = (await askDirector<{ result?: { line?: unknown; stop?: unknown } | null }>({ ...body, kind: 'note' }))?.result;
    return { line: typeof result?.line === 'string' ? result.line.trim() : null, stop: result?.stop === true };
  } catch { return { line: null }; }
}
