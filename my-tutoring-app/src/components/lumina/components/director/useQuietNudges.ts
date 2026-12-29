/**
 * A child who has gone quiet on a task, in a directed lesson whose order is already planned (a preschool play day, a lesson): Pip
 * speaks up, and the board stays. The beta tutor does the same and may also choose to move on (`BetaTutorSession` quietEnd); a
 * planned lesson keeps its order, so here she only says the task again, then the tutor's prepared help line, and then waits.
 * What counts as the child doing something, and how long she leaves them, is shared with the beta (`service/director/beta/quiet.ts`).
 */
import { useEffect, useRef } from 'react';
import { childsWork, quietAllowed } from '../../service/director/beta/quiet';
import type { TutorPrimitiveState } from '../live-activity/runtime/contract';
import type { BoardTask } from './readyLines';

/** Pip speaks up this many times on one pause run; then the child is left to it. A child who has walked away is not called back. */
export const PLANNED_NUDGES = 2;
const TICK_MS = 1000;

export interface QuietNudgeOptions {
  /** The activity whose task the child is on now, or null when Pip has the turn (her lines, the map, a part to tap). */
  active: () => string | null;
  /** The runtime's task for it, when it has a boss. */
  task: (instanceId: string) => TutorPrimitiveState | null;
  /** The task as Pip says it, and its key for the prepared lines (`boardTask`). */
  board: (instanceId: string) => (BoardTask & { open: boolean }) | undefined;
  /** Pip is talking, the child is talking, or a line of the session's is on its way: nobody is waiting on the child. */
  busy: () => boolean;
  preReader: boolean;
  /** The tutor's prepared help line for this task, once (`useActivityNotes().help`). */
  help: (key: string) => string | null;
  say: (line: string) => void;
  log: (event: string, fields: Record<string, unknown>) => void;
}

/** Returns `acted`: the child did or said something that the runtime may not show (a spoken word, a judged answer). */
export function useQuietNudges(o: QuietNudgeOptions): { acted: () => void } {
  const latest = useRef(o); latest.current = o;
  const state = useRef({ on: null as string | null, at: 0, work: '', item: null as string | null, started: false, nudges: 0 });
  useEffect(() => {
    const timer = setInterval(() => {
      const opt = latest.current, s = state.current, now = Date.now();
      const on = opt.active();
      if (on !== s.on) { state.current = { on, at: now, work: '', item: null, started: false, nudges: 0 }; return; }
      if (!on) return;
      const task = opt.task(on);
      // No boss task open (teaching, a checked answer, an activity without a boss), or a question answered aloud, which asks itself
      // again through its boss mode: nothing here to say.
      if (!task || task.phase !== 'working' || task.demand?.response === 'speech') { s.at = now; return; }
      const work = childsWork(task);
      if (work !== s.work) {
        // A new item starts afresh (a pre-reader who has not touched it is asked again soon); any other change is the child's work.
        const item = task.itemId ?? null;
        if (item !== s.item) { s.item = item; s.started = false; } else s.started = true;
        s.work = work; s.at = now; s.nudges = 0; return;
      }
      if (opt.busy()) { s.at = now; return; }
      const quiet = now - s.at;
      if (s.nudges >= PLANNED_NUDGES || quiet < quietAllowed({ preReader: opt.preReader, started: s.started || s.nudges > 0, aloud: false })) return;
      const board = opt.board(on);
      if (!board?.open) return;
      const help = s.nudges > 0 ? opt.help(board.key) : null;
      const line = help ?? board.say;
      opt.log('nudge', { on, nudge: s.nudges + 1, quietMs: quiet, line, by: help ? 'tutor' : 'task' });
      opt.say(line);
      s.nudges++;
      s.at = now;
    }, TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return useRef({ acted: () => { const s = state.current; s.at = Date.now(); s.started = true; s.nudges = 0; } }).current;
}
