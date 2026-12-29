/**
 * letterGroups — the cumulative phonics letter-group progression, in ONE place.
 *
 * WHY THIS EXISTS (2026-08-10). `PRD_KINDERGARTEN_PHONICS_AND_ALPHABET.md`
 * defines a four-group cumulative progression and names its consumers:
 * *"Used by `letter-spotter`, `letter-sound-link`, `letter-tracing`,
 * `cvc-speller`."* Three of those hold private copies that agree; `cvc-speller`
 * had forked into something else entirely and nobody noticed, because its fork
 * only became visible once its answer was spoken aloud.
 *
 * ⚠️ THE FORK, AND WHY IT MATTERED. cvc-speller's private `LETTER_GROUP_SETS`
 * was CONSONANT-ONLY — group 1 was `s t m p` (with `m` pulled forward out of
 * group 2, and `n` missing) — and it re-added exactly ONE vowel through a
 * separate `vowelFocus` axis that defaulted to `short-a` whenever the topic
 * string did not literally match /short[ -]?[aeiou]/. The two together left a
 * group-1 lesson a legal word space of about {sat, sam, sap, tap, tam, map,
 * mat, pat, pam} — so a real draw came back `sat, pat, mat, map`, three of them
 * sharing a rime, every answer the same sound. **The pool was exhausted by
 * design, not by chance.**
 *
 * The canonical groups carry their own vowels, which is the entire point of the
 * progression: group 1 (`s a t i p n`) already spans TWO vowels and yields
 * `sat sit sip tip tap nap pan pin tin pit tan`, so variety and a changing
 * answer come for free rather than needing a difficulty lever bolted on.
 *
 * WHAT THE CURRICULUM ACTUALLY SAYS, since that is what settles the scoping
 * question (`backend/data/detailed_objectives_language-arts.csv`):
 *  - `LA001-03-B` — *"Match short vowel sounds (a, e, i, o, u) to their
 *    corresponding written letters"*. **All five, named.**
 *  - *"Spell simple CVC words and common sight words correctly"* — no vowel
 *    scoping at all. Its one named narrowing is WORD FAMILY (*"-at: cat,
 *    hat"*), which is a different axis from vowel focus and is not implemented
 *    here (filed against cvc-speller, not invented in passing).
 * So a single-vowel cap is something the curriculum never asks for, and a
 * default single-vowel cap is a hardcoded cap below lesson intent.
 *
 * ⚠️ NOT YET SHARED BY ITS OTHER CONSUMERS. `generate-letter-spotter.ts` and
 * `generate-letter-sound-link.ts` still hold identical private copies, differing
 * from each other only in group 4's tail (`q` vs `qu`). Re-pointing them is a
 * pure dedupe but it is a SWEEP across two primitives with their own live
 * tests, so it is filed rather than done here (pilot-then-sweep). This module
 * uses `qu`, the teachable unit, and `cvcUsableLetters` drops it anyway.
 */

/** Letters introduced AT each group. */
export const NEW_LETTERS: Record<number, readonly string[]> = {
  1: ['s', 'a', 't', 'i', 'p', 'n'],
  2: ['c', 'k', 'e', 'h', 'r', 'm', 'd'],
  3: ['g', 'o', 'u', 'l', 'f', 'b'],
  4: ['j', 'z', 'w', 'v', 'y', 'x', 'qu'],
};

/** Everything available BY each group — what a lesson at that group may use. */
export const LETTER_GROUPS: Record<number, readonly string[]> = {
  1: NEW_LETTERS[1],
  2: [...NEW_LETTERS[1], ...NEW_LETTERS[2]],
  3: [...NEW_LETTERS[1], ...NEW_LETTERS[2], ...NEW_LETTERS[3]],
  4: [...NEW_LETTERS[1], ...NEW_LETTERS[2], ...NEW_LETTERS[3], ...NEW_LETTERS[4]],
};

export type LetterGroup = 1 | 2 | 3 | 4;

const VOWELS = ['a', 'e', 'i', 'o', 'u'] as const;

/** Clamp anything to a real group. */
export const normalizeLetterGroup = (value: unknown): LetterGroup | null => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 4 ? (n as LetterGroup) : null;
};

/**
 * Is this word spelled consonant-vowel-consonant with one letter per sound?
 * The opening consonant is never q or x, the closing one never h, j, q, w or y
 * (those do not close a short-vowel syllable: "saw", "cow" and "bay" are not
 * CVC). Used as a code gate wherever a K band promises CVC words, because a
 * themed intent pulls the model toward the theme's own nouns ("truck").
 */
export const isCvcSpelling = (word: string): boolean =>
  /^[bcdfghjklmnprstvwyz][aeiou][bcdfgklmnprstvxz]$/.test(word.toLowerCase());

export const cumulativeLetters = (group: LetterGroup): string[] => [...LETTER_GROUPS[group]];

/**
 * The vowels a group carries — the answer space of any "which vowel sound?"
 * task scoped to it. G1 → a,i · G2 → a,i,e · G3+ → all five.
 */
export const groupVowels = (group: LetterGroup): string[] =>
  VOWELS.filter((v) => LETTER_GROUPS[group].includes(v));

/**
 * Letters usable in a CVC slot. `qu` is a two-letter digraph and cannot sit in
 * one Elkonin box, so it is excluded — the only group-4 letter that needs it.
 */
export const cvcUsableLetters = (group: LetterGroup): string[] =>
  LETTER_GROUPS[group].filter((l) => l.length === 1);

/**
 * The smallest group that contains `letter`. Used to RAISE a group that would
 * otherwise sit below what the lesson explicitly asked for — a cap below stated
 * intent is a bug, not a safety margin, so an objective naming "short o" pulls
 * the group up to 3 rather than silently dropping the o.
 */
export const smallestGroupContaining = (letter: string): LetterGroup | null => {
  const target = letter.toLowerCase();
  for (const group of [1, 2, 3, 4] as LetterGroup[]) {
    if (LETTER_GROUPS[group].includes(target)) return group;
  }
  return null;
};

// ============================================================================
// Objective-text readers (2026-09-05). The manifest passes the objective
// through unchanged; the GENERATOR reads it. Nothing here asks the curator to
// remember a field — a lesson-journey run found letter-sound-link and
// letter-spotter defaulting to Group 1 for a "Letter-Sound Group 2" objective
// because the group was only ever read from `config.letterGroup`.
// ============================================================================

/** One letter as print names it: S, s or Ss. A and I are words too, so they count only where the phrase ends or goes on about the letter. */
const LETTER = `(?:(?:${Array.from('BCDEFGHJKLMNOPQRSTUVWXYZ', (c) => `${c}${c.toLowerCase()}?`).join('|')}|[b-hj-z])(?![A-Za-z])`
  + `|(?:Aa?|Ii?|a|i)(?=['"’”]|\\s*(?:$|[.,;:!?)/\\n]|(?:and|or|makes?|says|sounds?|is|has|with|in|on|from)\\b)))`;
/** "letter S", "letters M, s and t", "trace uppercase B", "a big S"; then "the S sound", "S's sound". */
const NAMED_IN_WORDS = new RegExp(
  `\\b(?:[Ll]etters?|[Uu]pper-?case|[Ll]ower-?case|[Cc]apital|[Tt]race|[Tt]racing|[Bb]ig|[Ss]mall|[Ll]ittle)\\s+(?:(?:the|letters?|upper-?case|lower-?case|capital|big|small|little)\\s+)*`
  + `['"‘“]?(${LETTER}(?:['"’”]?\\s*(?:,\\s*(?:and\\s+)?|/|&|\\band\\s|\\bor\\s)\\s*['"‘“]?${LETTER})*)`
  + `|\\b([B-HJ-Zb-hj-z])(?:['’]s)?\\s+[Ss]ounds?\\b`, 'g');
/** Sounds written as "/s/": the one letter in the slashes. */
const soundsNamedIn = (text: string): string[] =>
  Array.from(new Set(Array.from(text.toLowerCase().matchAll(/(?:^|[\s("'“])\/([a-z])\/(?![a-z/])/g), (m) => m[1])));

/**
 * Letters an objective NAMES as a set: comma lists ("s, a, t, i, p, n"), a
 * quoted letter ('a'), or the expansion of "Group N". Deliberately NOT a loose
 * single-letter scan — the article "a" and "I" would poison it. Lowercase,
 * deduped, in order of first mention.
 */
export const lettersNamedIn = (text: string): string[] => {
  const t = text.toLowerCase();
  const hits: Array<{ at: number; letters: string[] }> = [];
  for (const m of Array.from(t.matchAll(/(?:^|[^a-z])([a-z](?:\s*,\s*(?:and\s+)?[a-z])+)(?![a-z])/g))) {
    hits.push({ at: m.index ?? 0, letters: m[1].replace(/\band\b/g, '').split(',').map((l) => l.replace(/[^a-z]/g, '')) });
  }
  // Three or more single letters separated by spaces ("s a t i p n"); three keeps "a" and "I" out.
  for (const m of Array.from(t.matchAll(/(?:^|[^a-z,])([a-z](?:[ \t]+[a-z]){2,})(?![a-z])/g))) {
    hits.push({ at: m.index ?? 0, letters: m[1].split(/\s+/) });
  }
  // "SATPIN" names group 1 by its letters.
  for (const m of Array.from(t.matchAll(/\bsatpin\b/g))) hits.push({ at: m.index ?? 0, letters: [...NEW_LETTERS[1]] });
  for (const m of Array.from(t.matchAll(/['"‘“]([a-z])['"’”]/g))) hits.push({ at: m.index ?? 0, letters: [m[1]] });
  // "Letter S and its sound", "the letters m and s", "uppercase S", "the S sound": one letter named in words. Unread, a
  // letter S lesson was built on every letter there is and asked for P, Z, V and B (2026-12-29).
  for (const m of Array.from(text.matchAll(NAMED_IN_WORDS))) {
    const letters = (m[1] ?? m[2]).split(/\s*(?:,|\/|&|\band\b|\bor\b)\s*/).map((l) => l.replace(/[^A-Za-z]/g, '')).filter(Boolean);
    hits.push({ at: m.index ?? 0, letters: letters.map((l) => l[0].toLowerCase()) });
  }
  for (const m of Array.from(t.matchAll(/\bgroup\s*([1-4])\b/g))) hits.push({ at: m.index ?? 0, letters: [...LETTER_GROUPS[Number(m[1]) as LetterGroup]] });
  const found: string[] = [];
  for (const hit of hits.sort((a, b) => a.at - b.at)) {
    for (const l of hit.letters) if (/^[a-z]$/.test(l) && !found.includes(l)) found.push(l);
  }
  return found;
};

/**
 * The one to five letters a lesson is ABOUT, or null when it names none, a whole group or a longer set. Texts come in order
 * of authority (objective, then topic, then intent): the first that names letters decides, so an intent's contrast letter
 * ("then compare it with M") never becomes the lesson. "/s/" counts only where no letter is named, as s.
 */
export const lessonLetters = (texts: ReadonlyArray<string | undefined | null>): string[] | null => {
  const given = texts.filter((t): t is string => Boolean(t?.trim()));
  if (given.some((t) => /\b(?:group\s*[1-4]|satpin)\b/i.test(t))) return null;
  for (const read of [lettersNamedIn, soundsNamedIn]) {
    for (const text of given) {
      const letters = read(text);
      if (letters.length) return letters.length <= 5 ? letters : null;
    }
  }
  return null;
};

/** A title that says which letters: "The Letter S", "Letters S and M". */
export const lettersTitle = (letters: readonly string[]): string => {
  const caps = letters.map((l) => l.toUpperCase());
  return caps.length === 1 ? `The Letter ${caps[0]}` : `Letters ${caps.slice(0, -1).join(', ')} and ${caps[caps.length - 1]}`;
};

/** The smallest cumulative group that contains every letter the text names. */
export const letterGroupFromText = (text: string): LetterGroup | null => {
  let group: LetterGroup | null = null;
  for (const m of Array.from(text.toLowerCase().matchAll(/\bgroup\s*([1-4])\b/g))) {
    const g = Number(m[1]) as LetterGroup;
    if (!group || g > group) group = g;
  }
  const named = lettersNamedIn(text);
  for (const letter of named.length ? named : soundsNamedIn(text)) {
    const needed = smallestGroupContaining(letter);
    if (needed && (!group || needed > group)) group = needed;
  }
  return group;
};

/**
 * The group a generator should use: an explicit manifest value is honored,
 * the objective/intent/topic text can only RAISE it (a cap below stated
 * intent is a bug — `resolveCvcLetterGroup`'s rule), and the fallback is the
 * legacy Group 1. `source` says which won, for the generator's log line.
 */
export const resolveObjectiveLetterGroup = (
  configured: unknown,
  texts: ReadonlyArray<string | undefined | null>,
): { group: LetterGroup; source: 'config' | 'objective' | 'default' } => {
  const explicit = normalizeLetterGroup(configured);
  const fromText = letterGroupFromText(texts.filter(Boolean).join('\n'));
  if (fromText && (!explicit || fromText > explicit)) return { group: fromText, source: 'objective' };
  if (explicit) return { group: explicit, source: 'config' };
  // No group named: the whole alphabet. "Match uppercase and lowercase letters" and "one-to-one letter-sound
  // correspondences" (K 46, 47) name no group, and group 1's six letters were a cap below that intent (H3 #5).
  return { group: 4, source: 'default' };
};

/**
 * The smallest group that spells every example word an objective lists ("Examples: cat, map, van",
 * "(e.g., sit, pig)"), or null when it lists none. A group below this would refuse the curriculum's own words.
 */
export const letterGroupForExamples = (texts: ReadonlyArray<string | undefined | null>): LetterGroup | null => {
  let group: LetterGroup | null = null;
  for (const text of texts) {
    for (const m of Array.from((text ?? '').toLowerCase().matchAll(/(?:examples?:|e\.g\.,?)\s*([^\n.)]*)/g))) {
      for (const word of m[1].split(/[^a-z]+/).filter((w) => isCvcSpelling(w))) {
        for (const letter of word) {
          const needed = smallestGroupContaining(letter);
          if (needed && (!group || needed > group)) group = needed;
        }
      }
    }
  }
  return group;
};

/**
 * Does the objective ask for a COLD attempt — production without the tutor
 * saying the sound first? ("Independently produce…", "Assess without first
 * saying its sound"). A generator that reads this withdraws its model line
 * regardless of the manifest's support tier: the tier is a student property,
 * the objective is the contract.
 */
export const asksIndependentProduction = (text: string | undefined | null): boolean =>
  /\b(independently|unprompted|without\s+(?:first\s+)?(?:saying|modeling|modelling|telling|giving|hearing))\b/i.test(text ?? '');
