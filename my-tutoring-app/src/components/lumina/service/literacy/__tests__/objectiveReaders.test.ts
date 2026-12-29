/**
 * Objective-text readers — the generator reads the objective the manifest
 * passed; nothing here is a field the curator has to remember.
 */
import { describe, expect, it } from 'vitest';
import {
  asksIndependentProduction,
  isCvcSpelling,
  lessonLetters,
  letterGroupFromText,
  lettersNamedIn,
  resolveObjectiveLetterGroup,
} from '../letterGroups';

const GROUP_1 = `Letter-Sound Group 1: s, a, t, i, p, n

**New Sounds Introduced:**
/s/, /ă/, /t/, /ĭ/, /p/, /n/

**Full Practice Set (Cumulative):**
s, a, t, i, p, n

**Focus:** Produce the correct, most common sound for each letter in the set when shown the grapheme (the letter shape). For example, when shown 'a', the student says /ă/ (as in 'apple'). It is crucial to teach clean sounds (e.g., a crisp /t/ sound, not "tuh").`;

const GROUP_2 = `Letter-Sound Group 2: c, k, e, h, r, m, d

**Full Practice Set (Cumulative):**
s, a, t, i, p, n, c, k, e, h, r, m, d`;

describe('lettersNamedIn', () => {
  it('reads a comma list as the set, in order, deduped', () => {
    expect(lettersNamedIn(GROUP_1)).toEqual(['s', 'a', 't', 'i', 'p', 'n']);
  });
  it('never treats the article "a" or prose letters as members', () => {
    expect(lettersNamedIn('Say a crisp sound. I can hear it. Not "tuh".')).toEqual([]);
  });
  it('expands "Group N" and keeps quoted letters', () => {
    expect(lettersNamedIn('Practice Group 1 with the letter \'m\'')).toEqual(['s', 'a', 't', 'i', 'p', 'n', 'm']);
  });
});

describe('a letter named in words (letter S lesson asked for P, Z, V and B, 2026-12-29)', () => {
  it.each([
    ['Letter S and its sound /s/', ['s']], ['Say the /s/ sound when shown the letter S.', ['s']], ['Say /s/ when shown the letter S or s.', ['s']],
    ['the letters M and s', ['m', 's']], ['Letter Bb', ['b']], ['Trace a big S', ['s']], ['trace uppercase B, C and D', ['b', 'c', 'd']],
    ["Say S's Sound", ['s']], ['Letter A', ['a']], ['the letter a makes', ['a']], ['Meet the letter I.', ['i']],
  ])('%s', (text, letters) => expect(lettersNamedIn(text as string)).toEqual(letters));
  it.each(['a letter a child knows', 'Tap the letter I say', 'letter sounds', 'Letter So far', 'capital letters', 'the small apple', 'a big truck', 'letter recognition', 'write a story'])('names none: %s', text =>
    expect(lettersNamedIn(text)).toEqual([]));
  it('takes the lesson letters from the objective first, never the contrast letter in an intent', () => {
    expect(lessonLetters(['Say the /s/ sound when shown the letter S.', 'Letters', 'model with the letter M first, then the letter S'])).toEqual(['s']);
    expect(lessonLetters(['Say the /m/ sound.', 'First sounds'])).toEqual(['m']);
    expect(lessonLetters([GROUP_1])).toBeNull();
    expect(lessonLetters(['letter sounds', undefined])).toBeNull();
  });
});

describe('letterGroupFromText / resolveObjectiveLetterGroup', () => {
  it('finds the smallest group containing every named letter', () => {
    expect(letterGroupFromText(GROUP_1)).toBe(1);
    expect(letterGroupFromText(GROUP_2)).toBe(2);
    expect(letterGroupFromText('short o words: hop, top')).toBeNull();
    expect(letterGroupFromText('the letters o, u, l')).toBe(3);
  });
  it('honors an explicit manifest group and lets the objective only raise it', () => {
    expect(resolveObjectiveLetterGroup(undefined, [GROUP_2])).toEqual({ group: 2, source: 'objective' });
    expect(resolveObjectiveLetterGroup(3, [GROUP_2])).toEqual({ group: 3, source: 'config' });
    expect(resolveObjectiveLetterGroup(1, [GROUP_2])).toEqual({ group: 2, source: 'objective' });
    expect(resolveObjectiveLetterGroup(undefined, ['letter sounds', undefined])).toEqual({ group: 4, source: 'default' });
  });
});

describe('asksIndependentProduction', () => {
  it('reads the assess-cold objective and not the teaching one', () => {
    expect(asksIndependentProduction('Independently produce the most common sound for each letter. Assess without first saying its sound.')).toBe(true);
    expect(asksIndependentProduction('Assess without saying its sound')).toBe(true);
    expect(asksIndependentProduction(GROUP_1)).toBe(false);
    expect(asksIndependentProduction(undefined)).toBe(false);
  });
});

describe('isCvcSpelling', () => {
  it('accepts consonant-vowel-consonant words', () => {
    for (const w of ['cat', 'dig', 'mud', 'fox', 'web', 'yes', 'Jet']) expect(isCvcSpelling(w)).toBe(true);
  });

  it('rejects theme nouns and vowel teams that only look short', () => {
    for (const w of ['truck', 'dump', 'saw', 'cow', 'bay', 'bah', 'quiz', 'ox', 'an', '']) {
      expect(isCvcSpelling(w)).toBe(false);
    }
  });
});
