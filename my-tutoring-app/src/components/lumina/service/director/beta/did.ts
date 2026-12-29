/**
 * What the child did on an activity, in the words the tutor agent reads (`did`). Taps reach it as the activity's notes; an answer said
 * out loud is judged by the boss path and sends no note, so the agent chose what comes next, and closed the activity, without knowing
 * that the child had answered at all (the weight lesson's timeline, 2026-12-29: ten spoken answers, "worked on it").
 */
export interface Attempt { itemId: string; response: string; source: 'speech' | 'gesture'; correct: boolean; practice?: true; explain?: true }

const same = (a: Attempt, b: Attempt) => a.itemId === b.itemId && a.response === b.response && a.source === b.source && a.correct === b.correct;

/** The attempts that came since the last look. The runtime shows only the newest twenty, so the two lists are laid over each other. */
export function newAttempts<T extends Attempt>(before: readonly T[], now: readonly T[]): T[] {
  for (let k = 0; k <= before.length; k++) {
    const kept = before.slice(k);
    if (kept.length <= now.length && kept.every((a, i) => same(a, now[i]))) return now.slice(kept.length);
  }
  return now.slice();
}

/** One spoken answer as a line of `did`, or null for a tap, which the activity's own note tells. */
export function spokenDid(a: Attempt, task?: string): string | null {
  if (a.source !== 'speech') return null;
  const said = `said "${a.response.trim().slice(0, 80)}"`;
  if (a.explain) return `asked how they knew, ${said}`;
  return `${a.correct ? 'right' : 'wrong'}: ${said}${task ? ` when asked: ${task.trim().slice(0, 100)}` : ''}`;
}

const SMALL = new Set(['the', 'and', 'that', 'this', 'with', 'which', 'what', 'when', 'where', 'they', 'them', 'their', 'your', 'you', 'for', 'from', 'using', 'use', 'how', 'can', 'are', 'was', 'not', 'one', 'two', 'both', 'more']);
const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{3,}/g) ?? []).filter(w => !SMALL.has(w)));

/**
 * The objective's own words, claimed for the child with nothing they did to show it: "You used heavier, lighter, and same" to one who
 * had tapped an apple and a block. One such word can be plain talk about the lesson; two are the objective read back as done.
 */
export function claimedFromObjective(say: string | undefined, objective: string, known: readonly string[]): string[] {
  const shown = words(known.join(' ')), goal = words(objective);
  const claimed = Array.from(words(say ?? '')).filter(w => goal.has(w) && !shown.has(w));
  return claimed.length >= 2 ? claimed : [];
}
