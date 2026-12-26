/**
 * The ideas a play canvas may ask for, and the canvas that teaches each one (USER 2026-12-26, PRINCIPLES.md 4 and 5:
 * "it takes it one single direction but does not generalize"). The hand-skill ladder (`playMotor.ts`) and the number
 * ladder (`playSteps.ts`) hold each canvas's main move and main step; this file holds what a canvas's asks quietly need
 * on top of that: a colour's name, the biggest of three, how many, a fair share. Bedtime Bear is the bar for day 1:
 * one hand action, nothing to read, at most three things to choose from, and an ask a three-year-old can hold.
 *
 *   - An idea comes in on the canvas that teaches it (`by`), and every other canvas that asks for it is met on a later
 *     day. A hands canvas never smuggles in a number, a colour name or a comparison that no earlier day taught.
 *   - `words` finds the idea in an ask, so a new canvas or a new problem cannot bring it in unnoticed.
 *     `CANVAS_IDEAS` names the ideas a canvas needs that its words do not show.
 *   - An ask fits the child: nine words at age 3 (Bedtime Bear's longest is nine), twelve at age 4.
 *
 * `playIdeas.test.ts` holds the days to all of this.
 */
import type { PlayTier } from './playCanvases';

export type IdeaStep =
  | 'colour-name' | 'size-most' | 'shape-name' | 'top-bottom'
  | 'how-many' | 'give-n' | 'one-for-each' | 'compare' | 'same-as';

export interface IdeaRung {
  /** What the child must know, in plain words. */
  knows: string;
  /** The canvas that teaches it: the idea is its point. */
  by: string;
  /** Words in an ask that need the idea. */
  words: RegExp;
}

const N = '(two|three|four|five|six|seven|eight|nine|ten)';

export const IDEA_LADDER: Record<IdeaStep, IdeaRung> = {
  'colour-name': { knows: 'pick a thing by its colour\'s name', by: 'pop-the-balloon',
    words: /\b(red|blue|green|yellow|orange|purple|pink)\b/i },
  'size-most': { knows: 'find the biggest or smallest of three or more', by: 'big-bell-little-bell',
    words: /\b(biggest|smallest|tiniest|tallest|shortest|longest|heaviest|lightest|largest)\b/i },
  'shape-name': { knows: 'know a circle, a square and a triangle by name', by: 'shape-box',
    words: /\b(circles?|squares?|triangles?|rectangles?|ovals?|diamonds?)\b/i },
  'top-bottom': { knows: 'top, bottom and middle', by: 'up-and-down',
    words: /\b(top|bottom)\b/i },
  'how-many': { knows: 'the last number counted is how many', by: 'how-many-bugs',
    words: /\bhow many\b|\bthat many\b/i },
  'give-n': { knows: 'give one, two or three when asked for that many', by: 'feed-the-hippo',
    words: new RegExp(`\\b(give|put|make|scoop|pick|add|bring|load|dab)\\b[^.!?]*\\b${N}\\b(?! (of them|times))`, 'i') },
  'one-for-each': { knows: 'one to each, with no counting', by: 'bone-for-each-dog',
    words: /\bon each\b|\bfor each\b|\bone each\b/i },
  'compare': { knows: 'tell which group has more or fewer', by: 'who-has-more',
    words: /\b(has|have|had) more\b|\bfewer\b|\bmore than\b/i },
  'same-as': { knows: 'make a group the same as another, a fair share', by: 'give-the-same',
    words: /\b(gets|give each|give everyone) the same\b|\bthe same (for|as)\b|\bas many\b|\bmake it fair\b/i },
};

/** Ideas a canvas needs that its asks do not name. */
export const CANVAS_IDEAS: Record<string, IdeaStep[]> = {};

/** The longest ask a child of the tier can hold, in words. */
export const ASK_WORDS: Partial<Record<PlayTier, number>> = { 'age-3': 9, 'age-4': 12 };

/** The ideas one ask needs. */
export const ideasIn = (ask: string): IdeaStep[] =>
  (Object.keys(IDEA_LADDER) as IdeaStep[]).filter(s => IDEA_LADDER[s].words.test(ask));

/** Words in an ask, the way a listener counts them. */
export const askWords = (ask: string): number => ask.split(/\s+/).filter(w => /[a-z0-9]/i.test(w)).length;
