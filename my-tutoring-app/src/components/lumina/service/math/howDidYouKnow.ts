/**
 * "How did you know?" for the number tools (USER 2026-12-27: "relatively ancient primitives compared to AI now, can we
 * elevate what they are doing?"). After some solved items the tool asks the child how they worked it out. Any honest
 * way is right, so the key is a meaning key the tutor judges; which way it was is named by the `spoken_way` observer
 * from the child's words and kept on the attempt (`TeachingAttempt.way`). Lessons read the ways to choose what comes
 * next (`nextFromWays`).
 *
 * Pure: the domains, the bosses, the generators and the tests read it.
 */
import type { SpokenKey } from '../../components/live-activity/spokenKey';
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

/** The key of a "how did you know?" item: any honest way of working it out, in the learner's own words. */
export const howKey = (what: string): SpokenKey => ({
  answer: 'I counted them',
  alsoAccept: ['I saw five and two more', 'I just saw it', 'I counted on'],
  meaning: { idea: `Says how they worked out ${what}: what they counted, saw, looked at or did. Any honest way is right, and a few words are enough.`,
    notIt: 'only the answer said again, "I don\'t know", or "I just did" with nothing about how' },
  acceptRule: 'Counting out loud again ("one, two, three...") shows how, so it is right.',
});

/**
 * Which solved items get a "how did you know?" after them: the second one, then every third, so a lesson of six asks
 * twice. Few enough that a five-year-old is not stopped after every answer.
 */
export const asksHowAfter = (nth: number): boolean => nth === 2 || (nth > 2 && (nth - 2) % 3 === 0);
