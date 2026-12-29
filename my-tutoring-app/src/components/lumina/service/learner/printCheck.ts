/**
 * The print check: a child who cannot read yet never has to read print to do the task (PRINCIPLES.md principle 5, plan
 * https://claude.ai/artifact/W8WM5cRRcPTTS6pWxiRB1U). Code, not a prompt: the planner had already asked the story map for
 * "pictorial event cards ... avoid requiring the child to read", and the activity still printed four sentence cards and said
 * "Read the story" (story retell lesson, 2026-12-29).
 *
 * An activity describes its print (`Boss.printed`: each word the learner must read to answer, and whether it is also said or
 * drawn); this file judges it against the learner profile. One rule for every activity.
 */
import { canPrint, type LearnerProfile } from './profile';

/** One thing the learner must read to answer: a choice, a card, a passage. */
export interface Printed {
  text: string;
  /** Said aloud to the learner (in the ask, or read out by the activity). */
  heard?: boolean;
  /** Shown with a picture that carries its meaning. */
  picture?: boolean;
}

/** "Read the story", "Your turn! Read each card": a line that tells the child to read. "I'll read it to you" does not. */
export function tellsToRead(line: string): boolean {
  return /(?:^|[.!?:;]\s*|,\s*)(?:now\s+|please\s+|first\s+|then\s+)?(?:read|spell)\b(?!\s+(?:to|along|with)\b|\s+(?:the\s+)?(?:numbers?|numerals?|time|clock)\b)/i.test(line.replace(/[\u2018\u2019]/g, "'").trim());
}

/** What a child with this profile cannot do on one item, as a sentence each. Empty when the item fits them. */
export function printProblems(p: LearnerProfile, ask: string, printed: readonly Printed[]): string[] {
  if (p.reads === 'reads') return [];
  const out: string[] = [];
  if (tellsToRead(ask)) out.push(`the task tells a child who ${p.reads === 'not yet' ? 'cannot read yet' : 'reads only a few letters'} to read: "${ask.slice(0, 80)}"`);
  const unread = printed.filter(x => x.text.trim() && !x.heard && !x.picture && !canPrint(p, x.text));
  if (unread.length) out.push(`${unread.length} printed ${unread.length === 1 ? 'thing' : 'things'} to read with no picture and nothing said: ${unread.slice(0, 3).map(x => `"${x.text.slice(0, 40)}"`).join(', ')}`);
  return out;
}

/** The items of one activity this child cannot do, by item. `printed` absent: the activity says nothing about its print. */
export function activityPrintProblems<D, I>(p: LearnerProfile, activity: { card?: { readingTask?: true }; items: (d: D) => readonly I[];
  ask: (item: I, d: D) => string; printed?: (item: I, d: D) => readonly Printed[] }, data: D): string[] {
  // An activity that teaches reading asks the child to read on purpose (`Card.readingTask`).
  if (p.reads === 'reads' || activity.card?.readingTask) return [];
  return activity.items(data).flatMap((item, i) => printProblems(p, activity.ask(item, data), activity.printed?.(item, data) ?? [])
    .map(problem => `item ${(item as { id?: string }).id ?? i + 1}: ${problem}`));
}

/** What the lesson tells the agent and Pip's writers about the child: how well they read, and the profile in one line. */
export interface ChildReading { reads: LearnerProfile['reads']; says: string }

/** Lines that tell a child who cannot read to read ("Your turn! Read the story."), one sentence each. Nothing for a reader. */
export function readLineProblems(lines: unknown, child: ChildReading | undefined): string[] {
  if (!child || child.reads === 'reads' || !lines || typeof lines !== 'object') return [];
  return Object.entries(lines as Record<string, unknown>).flatMap(([k, v]) => {
    const said = (Array.isArray(v) ? v : [v]).map(x => (typeof x === 'object' && x && 'line' in x ? (x as { line: unknown }).line : x))
      .filter((x): x is string => typeof x === 'string');
    return said.some(tellsToRead) ? [`${k} tells a child who cannot read to read: they listen and look, so ask them to listen, look or tap`] : [];
  });
}

/** Whether a request's `child` field is well formed. */
export const validChild = (v: unknown): boolean => v === undefined || (!!v && typeof v === 'object'
  && ['not yet', 'letters', 'some words', 'reads'].includes((v as ChildReading).reads) && typeof (v as ChildReading).says === 'string' && (v as ChildReading).says.length <= 400);
