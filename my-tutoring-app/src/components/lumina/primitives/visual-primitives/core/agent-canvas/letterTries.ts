/**
 * Which letter or word each problem asked, and what the child did first: the record behind "she has s, a, t and n, and mixes up
 * i and a" (USER 2026-12-22). Pure code over the host's own watch of the hands (`canvasHands.ts`) and the session's
 * attempts.
 *
 * Only a first answer with no help counts toward the child's tallies (`componentTallies`):
 *   - said: the first thing the child did was say it, and the tutor's verdict is the evidence;
 *   - picked: the first shell or signpost chosen. One right pick of three can be luck, so picks have their own kind
 *     (`letter_sound_pick`), apart from sounds said out loud (`letter_sound`).
 * A word read out loud counts toward its letter sounds, and a whole word built toward its spelling. A picture picked for a
 * printed word is kept on the record only: the first letter alone can find it.
 * A try with help, or after the tutor already answered a wrong one, is kept on the record (`helped`) and not counted.
 */
import type { ComponentTally } from '../../../../service/componentMastery/contract';
import { firstReadWords, wordReadTally } from '../../literacy/readingRecord';
import { asksUnaided, partAsk } from '../../../../service/core/agent-canvas/letterAsk';
import type { TeachingAttempt } from '../../../../components/live-activity/runtime/TeachingSession';

export interface LetterTry {
  challengeId: string;
  ask: 'name' | 'sound' | 'read' | 'spell';
  /** The letter asked, or the word read or built. */
  letter?: string;
  word?: string;
  by: 'said' | 'picked';
  right: boolean;
  /** The wrong letter picked, or the word said, picked or built in its place. */
  picked?: string;
  helped?: true;
  /** From the problem appearing to the first answer. */
  seconds?: number;
}

/** What the host saw the hands do on one problem. */
export interface LetterHands {
  shownAt: number;
  /** The child touched the canvas: a sound said after that may be a shell's, repeated. */
  touched?: boolean;
  /** When the problem was first answered, by a pick or by a right Check. */
  answeredAt?: number;
  /** The first wrong pick. */
  wrong?: { picked?: string; helped: boolean };
  /** The first wrong pick of any kind, in words (`canvasHands.ts`). */
  miss?: { what: string; helped: boolean };
  /** Taps and drags made. */
  moves?: number;
}

export const firstAttempt = (attempts: readonly TeachingAttempt[], id: string): TeachingAttempt | undefined => attempts.find(a => a.itemId === id && !a.practice);
export const wasHelped = (a: TeachingAttempt | undefined): boolean => !!a && (a.assisted || a.answerExposure !== 'none' || !!a.levers?.length);
export const secondsTo = (h: LetterHands | undefined): number | undefined => (h?.answeredAt ? Math.max(0, Math.round((h.answeredAt - h.shownAt) / 1000)) : undefined);

export function letterTries(challenges: ReadonlyArray<{ id: string; params?: Record<string, unknown> }>,
  hands: ReadonlyMap<string, LetterHands>, attempts: readonly TeachingAttempt[]): LetterTry[] {
  return challenges.flatMap((c): LetterTry[] => {
    const part = partAsk(c.params);
    if (!part || !asksUnaided(c.params)) return [];
    const { sounded, ...asked } = part;
    const h = hands.get(c.id);
    const first = firstAttempt(attempts, c.id);
    const seconds = secondsTo(h);
    const base = { challengeId: c.id, ...asked, ...(seconds !== undefined ? { seconds } : {}) };
    const aided = !!sounded || wasHelped(first);
    // The tutor heard an answer before any pick: that is the first try. A pick after a wrong one has had help.
    if (first?.source === 'speech' && !h?.wrong) {
      const said = asked.word && !first.correct ? firstReadWords([{ id: c.id, text: asked.word }], attempts)[0]?.said : undefined;
      return [{ ...base, by: 'said', right: first.correct, ...(said ? { picked: said } : {}), ...(aided || h?.touched ? { helped: true as const } : {}) }];
    }
    if (h?.wrong) {
      const helped = !!sounded || h.wrong.helped || first?.source === 'speech';
      return [{ ...base, by: 'picked', right: false, ...(h.wrong.picked ? { picked: h.wrong.picked } : {}), ...(helped ? { helped: true as const } : {}) }];
    }
    return first ? [{ ...base, by: 'picked', right: first.correct, ...(aided ? { helped: true as const } : {}) }] : [];
  });
}

/** The unhelped tries as tallies, in each kind's own unit (`componentMastery/registry.ts`). */
export function letterTallies(tries: readonly LetterTry[], attempts: readonly TeachingAttempt[] = []): ComponentTally[] {
  const kinds = new Map<string, Map<string, { unit: string; attempts: number; correct: number }>>();
  for (const t of tries) {
    // A word read is tallied below, by the same rule as every other reading activity.
    if (t.helped || t.ask === 'read') continue;
    const kind = t.ask === 'name' ? 'letter_name' : t.ask === 'spell' ? 'spelling' : t.by === 'said' ? 'letter_sound' : 'letter_sound_pick';
    const asked = (t.letter ?? t.word)!, unit = kind === 'letter_sound' ? `letter:${asked}` : t.picked ? `${asked}>${t.picked}` : asked;
    const units = kinds.get(kind) ?? kinds.set(kind, new Map()).get(kind)!;
    const at = units.get(unit) ?? { unit, attempts: 0, correct: 0 };
    at.attempts += 1;
    if (t.right) at.correct += 1;
    units.set(unit, at);
  }
  const read = tries.filter(t => t.ask === 'read' && t.by === 'said' && !t.helped).map(t => ({ id: t.challengeId, text: t.word! }));
  return [...Array.from(kinds, ([kind, units]) => ({ kind, units: Array.from(units.values()) })), ...wordReadTally(read, attempts)];
}
