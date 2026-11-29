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
