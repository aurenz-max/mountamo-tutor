/**
 * Which letter each problem asked, and what the child did first: the record behind "she has s, a, t and n, and mixes up
 * i and a" (USER 2026-12-22). Pure code over the host's own watch of the hands (`canvasHands.ts`) and the session's
 * attempts.
 *
 * Only a first answer with no help counts toward the child's tallies (`componentTallies`):
 *   - said: the first thing the child did was say it, and the tutor's verdict is the evidence;
 *   - picked: the first shell or signpost chosen. One right pick of three can be luck, so picks have their own kind
 *     (`letter_sound_pick`), apart from sounds said out loud (`letter_sound`).
 * A try with help, or after the tutor already answered a wrong one, is kept on the record (`helped`) and not counted.
 */
import type { ComponentTally } from '../../../../service/componentMastery/contract';
import { asksFromMemory, letterAsk } from '../../../../service/core/agent-canvas/letterAsk';
import type { TeachingAttempt } from '../../../../components/live-activity/runtime/TeachingSession';

export interface LetterTry {
  challengeId: string;
  ask: 'name' | 'sound';
  letter: string;
  by: 'said' | 'picked';
  right: boolean;
  /** The wrong letter that was picked. */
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
}

export function letterTries(challenges: ReadonlyArray<{ id: string; params?: Record<string, unknown> }>,
  hands: ReadonlyMap<string, LetterHands>, attempts: readonly TeachingAttempt[]): LetterTry[] {
  return challenges.flatMap((c): LetterTry[] => {
    const asked = letterAsk(c.params);
    if (!asked || !asksFromMemory(c.params)) return [];
    const h = hands.get(c.id);
    const own = attempts.filter(a => a.itemId === c.id && !a.practice), first = own[0];
    const seconds = h?.answeredAt ? Math.max(0, Math.round((h.answeredAt - h.shownAt) / 1000)) : undefined;
    const base = { challengeId: c.id, ...asked, ...(seconds !== undefined ? { seconds } : {}) };
    const aided = !!first && (first.assisted || first.answerExposure !== 'none' || !!first.levers?.length);
    // The tutor heard an answer before any pick: that is the first try. A pick after a wrong one has had help.
    if (first?.source === 'speech' && !h?.wrong) {
      return [{ ...base, by: 'said', right: first.correct, ...(aided || h?.touched ? { helped: true as const } : {}) }];
    }
    if (h?.wrong) {
      const helped = h.wrong.helped || first?.source === 'speech';
      return [{ ...base, by: 'picked', right: false, ...(h.wrong.picked ? { picked: h.wrong.picked } : {}), ...(helped ? { helped: true as const } : {}) }];
    }
    return first ? [{ ...base, by: 'picked', right: first.correct, ...(aided ? { helped: true as const } : {}) }] : [];
  });
}

/** The unhelped tries as tallies, in each kind's own unit (`componentMastery/registry.ts`). */
export function letterTallies(tries: readonly LetterTry[]): ComponentTally[] {
  const kinds = new Map<string, Map<string, { unit: string; attempts: number; correct: number }>>();
  for (const t of tries) {
    if (t.helped) continue;
    const kind = t.ask === 'name' ? 'letter_name' : t.by === 'said' ? 'letter_sound' : 'letter_sound_pick';
    const unit = kind === 'letter_sound' ? `letter:${t.letter}` : t.picked ? `${t.letter}>${t.picked}` : t.letter;
    const units = kinds.get(kind) ?? kinds.set(kind, new Map()).get(kind)!;
    const at = units.get(unit) ?? { unit, attempts: 0, correct: 0 };
    at.attempts += 1;
    if (t.right) at.correct += 1;
    units.set(unit, at);
  }
  return Array.from(kinds, ([kind, units]) => ({ kind, units: Array.from(units.values()) }));
}
