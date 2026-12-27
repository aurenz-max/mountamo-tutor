/**
 * "How did you know?" for the number tools (USER 2026-12-27: "relatively ancient primitives compared to AI now, can we
 * elevate what they are doing?"). The ways a child may work out a count, for the number tools' `BossExplain.ways`
 * (`components/live-activity/bossExplain.ts` owns the ask, its key and when it is asked).
 *
 * Pure: the domains, the bosses, the generators and the tests read it.
 */
import type { KnownWay } from '../../components/live-activity/runtime/spokenWayContract';

/** The ways of solving a count, in precedence order: the more structured way first, since "five and two more" is
 *  also counting. Each tool picks the ones that can happen on its item. */
export type CountWay = 'saw_it' | 'five_and_more' | 'ten_and_more' | 'empty_spaces' | 'counted_on' | 'counted_back'
  | 'counted_each' | 'jumped_by_tens';

const WAY_TEXT: Record<CountWay, (what: string) => Omit<KnownWay, 'id'>> = {
  saw_it: what => ({ pattern: `Says they saw how many ${what} at once, without counting: they just saw it, it looked like that number, or it is a shape they know (like dice).`,
    examples: ['I just saw it', 'it looks like five', 'like on a dice'] }),
  five_and_more: what => ({ pattern: `Uses five: a full row of five ${what} and some more, or five and five.`,
    examples: ['five and two more', 'the top row is five', 'five and five is ten'] }),
  ten_and_more: what => ({ pattern: `Uses ten: a full ten of ${what} and some more ones.`, examples: ['ten and four more', 'the full one is ten'] }),
  empty_spaces: () => ({ pattern: 'Looks at the empty spaces: how many are missing, or how many more fit to fill it up.',
    examples: ['there were three empty ones', 'I counted the empty boxes'] }),
  counted_on: () => ({ pattern: 'Starts from a number they already had and counts on from it, not from one.',
    examples: ['I started at five and went six, seven', 'I counted on'] }),
  counted_back: () => ({ pattern: 'Starts from the bigger number and counts back.', examples: ['I went back, seven, six, five'] }),
  counted_each: what => ({ pattern: `Counts the ${what} one at a time from one, or says they counted them.`,
    examples: ['I counted', 'one two three four five six seven', 'I counted them all'] }),
  jumped_by_tens: () => ({ pattern: 'Moves or counts in tens: ten more, a row down, a whole ten at a time.',
    examples: ['I jumped ten', 'I went down a row', 'ten, twenty, thirty'] }),
};

/** The item's known ways, in the order given (the caller lists the more structured ways first). */
export const countWays = (ways: readonly CountWay[], what: string): KnownWay[] =>
  ways.map(id => ({ id, ...WAY_TEXT[id](what) }));
