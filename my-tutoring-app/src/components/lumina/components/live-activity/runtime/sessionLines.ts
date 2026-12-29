import type { RuntimeSnapshot } from './contract';

/**
 * Where the boss runtime's own lines go. A teaching part's line (`TeachingWorkspace.teachLine`) is said by the runtime, not the
 * activity (Chris, 2026-12-29: "boss modes are designed to entirely control the wiring"). A session that keeps its own line queue
 * (the beta tutor: one line at a time, logged, after Pip's opening and after her answer to the child) says it for the runtime, and
 * reports whether the line was said in full. With no such session the runtime sends it to Pip itself.
 */

/** Says `line` for the activity `instanceId` when its turn comes. Resolves true once Pip has said it in full, false when the
 *  activity left the board first. A line her answer cut short is the session's to say again. */
export type SessionLines = (instanceId: string, line: string) => Promise<boolean>;
let lines: SessionLines | null = null;
let leave: ((instanceId: string) => void) | null = null;

/** The running session says the runtime's lines, and `moveOn` leaves an activity whose child asked to go on. Returns the call that
 *  stops it, for an effect's cleanup. */
export function speakSessionLines(as: SessionLines, moveOn?: (instanceId: string) => void): () => void {
  lines = as;
  leave = moveOn ?? null;
  return () => { if (lines === as) { lines = null; leave = null; } };
}
/** How the running session leaves an activity, or null when it cannot. */
export const sessionMoveOn = () => leave;

/**
 * What the child says now is an answer to the activity's spoken question: the boss mode owns the whole exchange (Pip's reply, the
 * verdict, moving on), and a session says nothing of its own to it. A session that looked for the word "next" to answer it as well
 * praised every retelling twice: "First ... Next ... Last" (story retell lesson, 2026-12-29).
 */
export const bossAnswers = (state: RuntimeSnapshot | undefined): boolean =>
  state?.task?.demand?.response === 'speech' && !state.task.workspace?.teaching;

/** The session's line queue, or null when Pip is sent lines directly. */
export const sessionLines = (): SessionLines | null => lines;
