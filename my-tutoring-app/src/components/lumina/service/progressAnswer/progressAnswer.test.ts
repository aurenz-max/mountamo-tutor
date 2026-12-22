import { describe, expect, it } from 'vitest';
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { answerLetters, answerWords, tryWords } from './answer';
import { firstDay } from './firstDay';
import { readTopic } from './topic';
import { isSoundedOut, readTries, wrongLetters } from './tries';

type T = PartTriesAttempt['tries'][number];
let n = 0;
const on = (day: number, tries: T[], more: Partial<PartTriesAttempt> = {}): PartTriesAttempt => ({ id: `a${n++}`, at: `2026-12-${String(day).padStart(2, '0')}T18:00:00+00:00`, game: 'A game', tries, evidence: [], ...more });
const sound = (letter: string, right: boolean, picked?: string, more: Partial<T> = {}): T => ({ ask: 'sound', letter, by: 'picked', right, ...(picked ? { picked } : {}), ...more });
const ask = (attempts: PartTriesAttempt[], letters = 'satpin') => answerLetters(letters.split(''), ['sound'], readTries(attempts));
const texts = (cs: Array<{ text: string }>) => cs.map(c => c.text);

describe('what the grown-up asks', () => {
  const t = (q: string) => readTopic(q, PLAY_CANVASES);
  it('reads SATPIN however it is spelled, and single letters', () => {
    for (const q of ['SATPIN', 'hows my daughter doing with sitpin reading', 'sat pin']) expect(t(q)).toMatchObject({ kind: 'letters', letters: ['s', 'a', 't', 'p', 'i', 'n'], skills: ['capital', 'small', 'sound', 'word'] });
    expect(t('satpin sounds')).toMatchObject({ skills: ['sound'] });
    expect(t('the letter p')).toMatchObject({ letters: ['p'] });
    expect(t('sounds of i and a')).toMatchObject({ letters: ['i', 'a'], skills: ['sound'] });
    expect(t('b and d')).toMatchObject({ letters: ['b', 'd'] });
  });
  it('reads a skill across the alphabet, and other topics as games', () => {
    expect(t('letter names')).toMatchObject({ kind: 'letters', skills: ['capital', 'small'] });
    expect(t('Letter sounds')).toMatchObject({ kind: 'letters', skills: ['sound'] });
    expect(t('Reading words')).toMatchObject({ kind: 'letters', skills: ['word'] });
    expect(t('hows my daughter doing with counting')).toMatchObject({ kind: 'games', title: 'counting' });
    expect((t('Counting') as { games: string[] }).games).toContain('count-the-chicks');
    expect((t('rhyming') as { games: string[] }).games).toContain('rhyme-pairs');
    for (const q of ['fractions', '', 'how is she']) expect(t(q).kind).toBe('unknown');
  });
});

describe('what the tries show', () => {
  it('knows a letter only after three right picks on two days, or two said out loud', () => {
    expect(texts(ask([on(1, [sound('s', true), sound('s', true)]), on(2, [sound('s', true)])]).knows)).toEqual(['Knows the sound of s.']);
    for (const few of [[on(1, [sound('s', true), sound('s', true), sound('s', true)])], [on(1, [sound('s', true)]), on(2, [sound('s', true)])],
      [on(1, [sound('s', true), sound('s', true)]), on(2, [sound('s', true, undefined, { helped: true })])]]) expect(ask(few).knows).toEqual([]);
    const said = { by: 'said' };
    expect(texts(ask([on(1, [sound('s', true, undefined, said)]), on(3, [sound('s', true, undefined, said)])]).knows)).toEqual(['Knows the sound of s.']);
  });
  it('names a mix-up from the second time, and drops it once the letter is known', () => {
    const wrong = [on(1, [sound('p', false, 't'), sound('p', true)]), on(2, [sound('p', false, 't')])];
    const a = ask(wrong);
    expect(texts(a.mixesUp)).toEqual(['Mixes up the sound of p with t: 2 times in 3.']);
    expect(a.mixesUp[0].tries).toHaveLength(3);
    expect(a.tryThis).toContain('Write p and t');
    expect(texts(ask(wrong.slice(0, 1)).learning)).toEqual(['Still learning the sound of p: right 1 of 2 times.']);
    const later = ask([...wrong, on(3, [sound('p', true), sound('p', true)]), on(4, [sound('p', true)])]);
    expect([later.mixesUp, texts(later.knows)]).toEqual([[], ['Knows the sound of p.']]);
    expect(texts(ask([on(1, [sound('p', false, 'name p'), sound('p', false, 'name p')])]).mixesUp)).toEqual(['Mixes up the sound of p with its name: 2 times in 2.']);
  });
  it('says a letter that was right every time is right so far, and one left over is one', () => {
    expect(texts(ask([on(1, [sound('s', true)])]).learning)).toEqual(['Right so far with the sound of s: 1 time.']);
    expect(ask([on(1, 'satpi'.split('').map(l => sound(l, true)))]).unchecked).toEqual(['The sound of n.']);
  });
  it('a picture of another word altogether is a miss, not a letter mix-up', () => {
    const miss: T = { ask: 'read', word: 'cat', by: 'picked', right: false, picked: 'sun' };
    const a = answerLetters(['a'], ['word'], readTries([on(1, [miss]), on(2, [miss])]));
    expect([a.mixesUp, texts(a.learning)]).toEqual([[], ['Still learning a in words: right 0 of 2 times.']]);
  });
  it('says what has not been asked, and helped tries do not count as asked', () => {
    expect(ask([on(1, [sound('s', true), sound('a', true, undefined, { helped: true })])]).unchecked).toEqual(['The sounds of a, t, p, i and n.']);
    expect(answerLetters('abcdefghijklmnopqrstuvwxyz'.split(''), ['sound'], []).unchecked).toEqual(['The sound of any letter.']);
  });
  it('a word read as another is about the letters that differ, and a sight word is about none', () => {
    const read = (word: string, right: boolean, picked?: string): T => ({ ask: 'read', word, by: 'picked', right, ...(picked ? { picked } : {}) });
    const tries = readTries([on(1, [read('pan', false, 'pin'), read('pat', false, 'pit'), read('the', true), read('sit', true)])]);
    expect(tries.map(t => t.letters)).toEqual([['a'], ['a'], [], ['s', 'i', 't']]);
    const a = answerLetters('satpin'.split(''), ['word'], tries);
    expect(texts(a.mixesUp)).toEqual(['Mixes up a in words with i: 2 times in 2.']);
    expect(a.tryThis).toMatch(/Write "pa[nt]" and "pi[nt]"/);
    expect(wrongLetters('sits', 'sat')).toEqual(['s', 'i', 't']);
    expect(['cat', 'at', 'six', 'bus'].map(isSoundedOut)).toEqual([true, true, true, true]);
    expect(['the', 'is', 'see', 'my', 'his', 'we', 'like', 'was', 'of', 'put'].filter(isSoundedOut)).toEqual([]);
    const w = answerWords(tries);
    expect(texts(w.knows)).toEqual(['Right the last time: the and sit.']);
    expect(texts(w.mixesUp)).toEqual(['Missed the last time: pan, taken for pin.', 'Missed the last time: pat, taken for pit.']);
  });
  it('counts older reading activities from their tallies, once', () => {
    const e = [{ kind: 'letter_sound', id: 's/S', attempts: 2, correct: 1 }, { kind: 'letter_sound', id: 'sh/SH', attempts: 1, correct: 1 }, { kind: 'spelling', id: 's/S', attempts: 1, correct: 1 }];
    const tries = readTries([on(1, [], { game: null, primitive_type: 'di-letter-sounds', evidence: e }), on(1, [], { game: null, primitive_type: 'di-word-reading', evidence: e }), on(2, [sound('s', true)], { evidence: e })]);
    expect(tries.map(t => [t.game, t.skill, t.right])).toEqual([['Letter sounds lesson', 'sound', true], ['Letter sounds lesson', 'sound', false],
      ['Word reading lesson', 'word', true], ['Word reading lesson', 'word', false], ['A game', 'sound', true]]);
    expect(tryWords(tries[2])).toBe('read s in a word');
  });
  it('writes a try as it happened', () => {
    const [a, b, c, d] = readTries([on(1, [sound('p', false, 't'), { ask: 'name', letter: 'B', by: 'said', right: true }, { ask: 'spell', word: 'cat', by: 'picked', right: false, picked: 'kat' }, { ask: 'read', word: 'pan', by: 'said', right: true, helped: true }])]);
    expect([a, b, c, d].map(tryWords)).toEqual(['picked t for p', 'named B', 'built "kat" for "cat"', 'read "pan" out loud, with help']);
  });
  it('knows which play day each skill starts on', () => {
    expect([firstDay('capital'), firstDay('sound'), firstDay('word')].every(d => d! > 1)).toBe(true);
    expect(firstDay('sound')!).toBeGreaterThan(firstDay('capital')!);
  });
});
