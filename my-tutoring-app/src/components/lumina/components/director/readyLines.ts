/**
 * Pip's lines for the child's next answer, written by the tutor agent before the answer comes (Chris, 2026-12-28: a tap got no
 * quick reply, because Pip waited for the agent). One set is kept: for the task on the board, or for the miss just made on it.
 */
import type { RuntimeSnapshot } from '../live-activity/runtime/contract';
import { taskLine } from '../live-activity/runtime/contract';
import type { ReadyLines } from '../../service/director/director';
import { askDirector } from './askDirector';
import type { ChildReading } from '../../service/learner/printCheck';

/** The task on the board, as Pip says it, and what the activity knows about it. */
export interface BoardTask { key: string; say: string; answer?: string; choices?: string[];
  /** What the activity says is on its board (`facts`: never the answer), so a line can be true and name what is really there. */
  shown?: string }

const MOST_CHOICES = 8;
const SHOWN_MAX = 1500;
/** Facts about the child's work and the app, which change as the child goes or say nothing about the picture, and rules written for a
 *  tutor: one of those rules' own examples came back as the help line ("Is it light or dark then?" about a birthday cake, 2026-12-29). */
const NOT_SHOWN = new Set(['response', 'presentation', 'learnerWork', 'workHistory', 'lastHold', 'reader', 'afterAMiss', 'constraints', 'revealPolicy', 'howToTeach', 'coaching', 'support']);

/** The task an activity with a boss has open, or undefined: a teaching stretch, a checked answer and a finished activity have none. */
export function boardTask(state: RuntimeSnapshot | undefined, instanceId: string): (BoardTask & { open: boolean }) | undefined {
  if (!state?.task || state.instanceId !== instanceId) return undefined;
  const { say } = taskLine(state.task), w = state.task.workspace;
  if (!say) return undefined;
  const names = Array.from(new Set((w?.objects ?? []).map(o => o.label.trim()).filter(l => l && l.length <= 80)));
  const shown = JSON.stringify(Object.fromEntries(Object.entries(state.task.demand ?? {}).filter(([k]) => !NOT_SHOWN.has(k))));
  return { key: `${instanceId}:${state.task.itemId}:${say}`, say, open: state.task.phase === 'working',
    ...(w?.expectedAnswer ? { answer: w.expectedAnswer } : w?.whenRight ? { answer: w.whenRight } : {}), ...(names.length > 1 && names.length <= MOST_CHOICES ? { choices: names } : {}),
    ...(shown.length > 2 ? { shown: shown.slice(0, SHOWN_MAX) } : {}) };
}

/** The child asks for help rather than answers. It only picks which of Pip's lines comes now; nothing is judged by it. */
export const asksForHelp = (said: string): boolean =>
  !/\b(next|skip)\b/i.test(said) && /\b(don'?t know|do not know|dunno|not sure|i can'?t|help me|need help|can you help|stuck|what (do|should) i do|how do i|which one do i)\b/i.test(said.replace(/[\u2018\u2019]/g, "'"));

export interface About { key: string; kind: string; title: string; task: string; answer?: string; choices?: string[]; shown?: string; missed?: string; gradeLevel: string; recent: string[];
  /** How well the child reads (`service/learner/profile.ts`). */
  child?: ChildReading }

/** "Tapped the engine cover" and "Engine cover" are one thing. */
const plain = (s: string) => s.toLowerCase().replace(/^(?:tapped|picked|chose|put)\s+/, '').replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** The line for this answer: a miss gets the line for the very thing the child tapped, when the note names just one. */
export function lineFor(lines: ReadyLines, right: boolean, note: string): string {
  if (right) return lines.right;
  const did = plain(note.match(/submitted "((?:[^"\\]|\\.)*)"/)?.[1] ?? '');
  const taps = did ? (lines.taps ?? []).filter(t => did === plain(t.name)) : [];
  return taps.length === 1 ? taps[0].line : lines.wrong;
}

/** The lines for one answer. Taken hold of when the answer comes, since the board may have the next task up a moment later. */
export interface Ready { about: About; lines: ReadyLines | null; coming: Promise<void> }

export class ReadyReplies {
  now: Ready | null = null;

  constructor(private log: (event: string, fields: Record<string, unknown>) => void) {}

  /** Asked for as soon as the task is up; asking again about the same one does nothing. */
  prepare(about: About): void {
    if (this.now?.about.key === about.key && this.now.about.missed === about.missed) return;
    const t0 = Date.now(), before = this.now;
    // Until the lines for this miss come, the right one written for the same task still holds.
    const mine: Ready = { about, lines: before?.about.key === about.key && before.lines ? { right: before.lines.right, wrong: '', help: before.lines.help } : null, coming: Promise.resolve() };
    this.now = mine;
    mine.coming = ask(about).then(lines => {
      if (lines) mine.lines = lines;
      if (this.now === mine) this.log('ready', { task: about.task.slice(0, 160), missed: about.missed?.slice(0, 160) ?? null, lines, ms: Date.now() - t0 });
    });
  }

  /** The line for a child who does not know what to do on this task, once: asked again, the tutor answers. */
  help(key: string): string | null {
    const line = this.now?.about.key === key ? this.now.lines?.help?.trim() : undefined;
    if (!line || this.helped === key) return null;
    this.helped = key;
    return line;
  }
  private helped = '';

  /** The answer has been spoken to. A right one closes the task; after a miss the lines for the next try know what this one was. */
  spoken(to: Ready | null, right: boolean, did: string, recent: string[]): void {
    if (!to || this.now !== to) return;
    if (right) this.now = null; else this.prepare({ ...to.about, missed: did, recent });
  }
}

/** The line for an answer, waiting `grace` at most for one on its way. Null when there is none: the caller says its own. */
export async function readyLine(ready: Ready | null, right: boolean, note: string, grace: number): Promise<string | null> {
  if (!ready) return null;
  const line = () => (ready.lines ? lineFor(ready.lines, right, note).trim() || null : null);
  if (!line()) await Promise.race([ready.coming, new Promise(r => setTimeout(r, grace))]);
  return line();
}

async function ask({ kind, title, task, answer, choices, shown, missed, gradeLevel, recent, child }: About): Promise<ReadyLines | null> {
  try {
    const reply = await askDirector<{ result?: Partial<ReadyLines> | null }>({
      kind: 'ready', gradeLevel, activity: { kind, title }, task: task.slice(0, 2000), ...(answer ? { answer: answer.slice(0, 600) } : {}), ...(choices ? { choices } : {}), ...(shown ? { shown } : {}),
      ...(missed ? { missed: missed.slice(0, 2000) } : {}), recent: recent.slice(-6), ...(child ? { child } : {}) });
    const result = reply?.result;
    return typeof result?.right === 'string' && typeof result.wrong === 'string' ? result as ReadyLines : null;
  } catch { return null; }
}
