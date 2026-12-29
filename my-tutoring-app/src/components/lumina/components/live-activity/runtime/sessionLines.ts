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

/** The running session says the runtime's lines. Returns the call that stops it, for an effect's cleanup. */
export function speakSessionLines(as: SessionLines): () => void {
  lines = as;
  return () => { if (lines === as) lines = null; };
}

/** The session's line queue, or null when Pip is sent lines directly. */
export const sessionLines = (): SessionLines | null => lines;
