/**
 * The wire contract of the `spoken_way` observation (USER 2026-12-27: "can we elevate what they are doing?"). After a
 * "how did you know?" ask, which of the item's known ways of solving does the learner's explanation describe? It is
 * the right-answer counterpart of `spoken_miss`: the family's domain lists the ways (counted each one, saw five and
 * more, counted on), the model maps the learner's words onto one of them or onto none, and code gates the answer. It
 * names how the learner says they solved it; it never judges credit (the tutor does) and never moves the lesson.
 *
 * Client-safe: the runtime (`useTeachingWorkspace`) posts it and the server route validates it.
 */
import { boundedText as text, probability, validItemScope, type ItemScope, type ObservationAssessment }
  from './observationContract';

/** One way of solving THIS item, stated concretely by the family's domain. */
export interface KnownWay {
  /** A stable id the record keeps, e.g. `counted_each`. */
  id: string;
  /** What an explanation of this way says on this item: "Counts the eggs one at a time up to 7." */
  pattern: string;
  /** What a young learner might say, e.g. ["I counted them", "one two three four five six seven"]. */
  examples?: string[];
}

export interface SpokenWayRequest {
  scope: ItemScope;
  /** The question the learner answered ("How did you know there were seven eggs?"). */
  task: string;
  /** What the learner said, as transcribed (may be noisy). */
  learner: string;
  /** In precedence order: when an explanation fits two, the first listed wins. */
  ways: KnownWay[];
}

/** The readings that name no way. A way id may not reuse one. */
export const NON_WAY = ['other_way', 'no_way'] as const;

export interface SpokenWayDecision {
  /** The named way, or null: another way, no way said, or below the gate. */
  way: string | null;
  /** The likeliest reading whether or not it cleared the gate. */
  reading: string | null;
  p: number | null;
  accepted: boolean;
  reason: string;
  ms: number;
  model?: string;
  assessment?: ObservationAssessment;
}

/** Code holds the policy, as `spoken_miss` does: a way is named only when the pick and that way's own fit both reach this. */
export const WAY_GATE = 0.7;
export const MAX_WAYS = 8;

const ID = /^[a-z][a-z0-9_]{0,39}$/;
const validWay = (w: any): w is KnownWay => !!w && typeof w.id === 'string' && ID.test(w.id)
  && !(NON_WAY as readonly string[]).includes(w.id) && text(w.pattern, 400) && !!w.pattern.trim()
  && (w.examples === undefined || Array.isArray(w.examples) && w.examples.length <= 6 && w.examples.every((e: unknown) => text(e, 200)));

export function validSpokenWayRequest(v: any): v is SpokenWayRequest {
  return !!v && validItemScope(v.scope) && text(v.task, 1500) && !!v.task.trim() && text(v.learner, 2000) && !!v.learner.trim()
    && Array.isArray(v.ways) && v.ways.length >= 1 && v.ways.length <= MAX_WAYS && v.ways.every(validWay)
    && new Set(v.ways.map((w: KnownWay) => w.id)).size === v.ways.length;
}

export const abstainSpokenWay = (reason: string, ms = 0): SpokenWayDecision =>
  ({ way: null, reading: null, p: null, accepted: false, reason, ms });

export const validWayReading = (p: unknown): p is number => probability(p);
