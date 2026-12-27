/**
 * "How did you know?" as a boss capability (USER 2026-12-27: "abstract this to a boss mode"). How a learner gets an
 * answer is what moves them along a progression (counting every egg, then counting on from five, then just seeing
 * it), and two learners who both say "seven" can be far apart on it. Any primitive declares it on its boss:
 *
 *   - `ways(item)`: the known ways of solving this item, structured ones first. Empty on an item every learner does
 *     the same way (building three): it is never asked there.
 *   - `what(item)`: what was worked out, said after "how did you know": "there were seven eggs".
 *   - optionally, on the component, `wayShown`: the way the learner's own work already shows (a hop of ten on a
 *     number line), read in code. A shown way is recorded and nothing is asked.
 *
 * The runtime does the rest (`useTeachingWorkspace`): after a solved item whose work did not show the way, it opens a
 * spoken turn on the same screen, never twice in a row and never after help. The tutor judges the
 * answer on a meaning key (any honest way is right; "I don't know" is not a way, and moves on all the same); the
 * `spoken_way` observer names which way it was; the way is kept on the solved item's attempt
 * (`TeachingAttempt.way`, `wayFrom`), and the turn itself is never scored.
 *
 * Pure: the bosses, the catalog's cards and the tests read it.
 */
import type { KnownWay } from './runtime/spokenWayContract';
import type { TeachingItem } from './runtime/useTeachingWorkspace';
import { spokenKeyText, type SpokenKey } from './spokenKey';

export interface BossExplain<I> {
  /** The ways of solving this item that the `spoken_way` observer listens for; empty where there is only one. */
  ways: (item: I) => KnownWay[];
  /** What was worked out, as said after "how did you know": "there were seven eggs", "how many more make ten". */
  what: (item: I) => string;
  /**
   * The next item, changed for the way the learner just showed (`TeachingAttempt.way`): the move that invites the next
   * step on the progression (a child who counted every egg gets five already in the box, to count on from). Same id,
   * same skill, same number asked for; null to leave it as it is. This is what the way is for: a way that changes
   * nothing would be garnish (USER 2026-12-27).
   */
  nextAfter?: (way: string, solved: I, next: I) => I | null;
}

/** The ask: the same words for every primitive, so the learner hears one question across tools. */
export const explainAsk = (what: string) => `Tell me — how did you know ${what}?`;

/** The meaning key: any honest way, in the learner's own words. The ways' own examples are the accepted wordings. */
export function explainKey(what: string, ways: readonly KnownWay[]): SpokenKey {
  const examples = ways.flatMap(w => w.examples ?? []);
  return {
    answer: examples[0] ?? 'I worked it out',
    alsoAccept: examples.slice(1, 6),
    meaning: { idea: `Says how they knew ${what}: what they counted, saw, looked at or did. Any honest way is right, and a few words are enough.`,
      notIt: 'only the answer said again, or "I just did" with nothing about how' },
    acceptRule: 'Showing the way again out loud ("one, two, three...") is right. "I don\'t know" is not a way: '
      + 'say one thing you noticed about their work, without naming a way for them, and move on.',
  };
}

/** The item's "how did you know?" turn, or none where it has one way only. */
export function explainOf<I>(explain: BossExplain<I> | undefined, item: I): TeachingItem['explain'] | undefined {
  const ways = explain?.ways(item) ?? [];
  if (!explain || !ways.length) return undefined;
  const what = explain.what(item);
  return { task: explainAsk(what), expectedAnswer: spokenKeyText(explainKey(what, ways)), ways };
}

/** What the tutor is told once about a card whose boss explains (`Card.explains`). */
export const EXPLAIN_DOCTRINE = 'Some tasks ask how they knew: any honest way is right; never name one.';
