/**
 * Open spoken answers, written once for every agent primitive (2026-11-29): the child says ANY word a rule holds for (a
 * word that rhymes with cat, one that starts like sun, an animal), or a whole sentence that uses a word with its
 * meaning. The author names the rule; code writes the judge's words, so no author writes key prose. wonder-walk's
 * `say-any` stops and a canvas's `lumina.answer({ any: ... })` / `lumina.answer({ use: ... })` read the same text.
 *
 * The examples a judge is shown come from the word library at authoring time (`sayAnyWords.ts`, server-only); the
 * rule covers every word beyond them. An open key has no closed set of options, so the blind hearing (`spoken_hear`)
 * does not run on it: credit is the tutor's, on the rule. Pure and client-safe.
 */

/** Where a sound sits in a word. A say-any rule on a sound uses the first or the last. */
export type SayAnyAt = 'first' | 'last';

/** The rules with many right words. `word` is the reference word as the child hears it ("cat"). */
export type SayAnyRule =
  | { type: 'rhymes'; word: string }
  | { type: 'same-sound'; at: SayAnyAt; word: string }
  | { type: 'kind'; is: string };

/** A whole sentence that uses `word` with the meaning `means` (vocabulary in use). */
export interface UseInSentence { word: string; means: string }

/** What the judge accepts and what only sounds right, for a say-any rule. */
export function sayAnyRuleText(rule: SayAnyRule): { acceptRule: string; signatureError?: string } {
  switch (rule.type) {
    case 'rhymes': return { acceptRule: `Any real word that rhymes with "${rule.word}" counts, made up by the learner or one of the cards.`,
      signatureError: `"${rule.word}" itself, or a word that only starts the same way, is not a rhyme.` };
    case 'same-sound': return { acceptRule: `Any real word whose ${rule.at} sound is the ${rule.at} sound of "${rule.word}" counts, made up by the learner or one of the cards.`,
      signatureError: `"${rule.word}" itself does not count, and neither does a word that only has the sound somewhere else.` };
    case 'kind': return { acceptRule: `Any real ${kindNoun(rule.is)} counts, named by the learner or one of the cards.` };
  }
}

/** "a doing-word (something you do)", "animal (a kind of animal)". */
export const kindNoun = (is: string) => (is === 'action' ? 'doing-word (something you do)' : `${is} (a kind of ${is})`);

/** The key's answer line: what the learner should say, as a description (never one required word). */
export function sayAnyAnswer(rule: SayAnyRule): string {
  switch (rule.type) {
    case 'rhymes': return `any real word that rhymes with ${rule.word}`;
    case 'same-sound': return `any real word that ${rule.at === 'first' ? 'starts' : 'ends'} with the same sound as ${rule.word}`;
    case 'kind': return `any ${rule.is === 'action' ? 'doing-word' : rule.is}`;
  }
}

/** The meaning key of a sentence that uses a word: the idea, and what does not show it. */
export function useInSentenceMeaning(u: UseInSentence): { idea: string; notIt: string } {
  return {
    idea: `A whole sentence that uses the word "${u.word}" to mean ${u.means}.`,
    notIt: `the word "${u.word}" said alone or in a list, a sentence where "${u.word}" means something else, a sentence without "${u.word}", or a sentence read back from the screen`,
  };
}

/**
 * What a told sentence must do (K grammar, 2026-12-30): the child tells a sentence of their own about something on the
 * canvas, and it has to have these parts. `who-does`: who it is about and what they do. `describes`: a describing word
 * for the thing. `and` / `but`: two ideas joined by that word. `question`: it asks. `he` / `she` / `they`: that word
 * stands for who it is about.
 */
export type SentenceHas = 'who-does' | 'describes' | 'and' | 'but' | 'question' | 'he' | 'she' | 'they';
export const SENTENCE_HAS: readonly SentenceHas[] = ['who-does', 'describes', 'and', 'but', 'question', 'he', 'she', 'they'];
/** A sentence the child tells about `about` (a few words naming what is on the canvas), with the parts in `has`. */
export interface TellSentence { about: string; has: SentenceHas[] }

const HAS_IDEA: Record<SentenceHas, string> = {
  'who-does': 'says who it is about and what they do',
  describes: 'has a describing word for it (big, red, fluffy, happy)',
  and: 'joins two ideas with "and"',
  but: 'joins two ideas with "but", the second turning from the first',
  question: 'asks a question',
  he: 'uses "he" for who it is about',
  she: 'uses "she" for who it is about',
  they: 'uses "they" for who it is about',
};
const HAS_NOT: Record<SentenceHas, string> = {
  'who-does': 'a sentence with no doer or no action',
  describes: 'a sentence with no describing word',
  and: 'one idea alone, or two joined by another word',
  but: 'one idea alone, or two joined by another word',
  question: 'a telling sentence',
  he: 'a sentence that says the name or "she" or "they" where "he" goes',
  she: 'a sentence that says the name or "he" or "they" where "she" goes',
  they: 'a sentence that says the names or "he" or "she" where "they" goes',
};

/** The meaning key of a told sentence: the idea, and what does not show it. */
export function tellSentenceMeaning(t: TellSentence): { idea: string; notIt: string } {
  return {
    idea: `A whole sentence of the learner's own about ${t.about} that ${t.has.map(h => HAS_IDEA[h]).join(' and ')}. Any wording that fits the canvas counts; small slips in grammar the skill is not about do not matter.`,
    notIt: [`a word or a list of words, a sentence about something else, or a sentence read back from the screen`, ...t.has.map(h => HAS_NOT[h])].join('; '),
  };
}

const QUESTION_START = /^(who|what|where|when|why|how|which|can|could|do|does|did|is|are|am|was|were|will|would|should|may|have|has)\b/i;

/** Why an example sentence does not show what the told sentence must do, as sentences an author can act on. */
export function tellExampleIssues(t: TellSentence, example: string): string[] {
  const e: string[] = [];
  const words = example.toLowerCase().replace(/[^a-z' ]+/g, ' ').split(/\s+/).filter(Boolean);
  if (words.length < 3) e.push('the example is not a whole sentence: give one of three words or more');
  for (const h of t.has) {
    if ((h === 'and' || h === 'but' || h === 'he' || h === 'she' || h === 'they') && !words.includes(h)) e.push(`the example does not use "${h}"`);
    if (h === 'question' && !(/\?\s*$/.test(example) && QUESTION_START.test(example.trim()))) e.push('the example is not a question: start it with a question word and end it with ?');
  }
  if (!t.has.includes('question') && /\?\s*$/.test(example)) e.push('the example is a question, and the ask is for a telling sentence');
  if (t.has.includes('and') && t.has.includes('but')) e.push('a told sentence joins with and or with but, not both');
  if (t.has.filter(h => h === 'he' || h === 'she' || h === 'they').length > 1) e.push('a told sentence uses one of he, she and they');
  return e;
}
