/**
 * A child who has gone quiet on an activity: what counts as them doing something, and how long Pip leaves them.
 * Shared by every activity on the board, so none of them says it for itself.
 */
import type { TutorPrimitiveState } from '../../../components/live-activity/runtime/contract';

/** A pre-reader who has done nothing yet on a task: they may not have understood it, so it is asked again soon. */
export const START_QUIET_MS = 10_000;
/** The child has stopped for this long in the middle of a task: Pip asks again what to do. */
export const QUIET_NUDGE_MS = 30_000;
/** Pip has spoken up this many times with nothing from the child: the lesson goes on. */
export const MOST_NUDGES = 3;

/**
 * The child's own work on the task, as one string: it changes when they place, choose, say or answer something. The runtime also
 * changes when a judge or the tutor writes a note, and counting those as the child kept one question on the board for ten minutes
 * (2026-12-29).
 */
export const childsWork = (task: TutorPrimitiveState | null | undefined): string => (!task ? '' : JSON.stringify([task.itemId, task.phase, task.demand,
  (task.workspace?.objects ?? []).map(o => [o.id, o.label, o.selected]), task.evidence.attemptNumber, task.workspace?.pendingResponse?.id ?? null]));

/** How long the child may be quiet before Pip speaks up. A question only answered aloud asks itself again (`directedSpokenAnswer.ts`). */
export const quietAllowed = (o: { preReader: boolean; started: boolean; aloud: boolean }): number =>
  (o.preReader && !o.started && !o.aloud ? START_QUIET_MS : QUIET_NUDGE_MS);
