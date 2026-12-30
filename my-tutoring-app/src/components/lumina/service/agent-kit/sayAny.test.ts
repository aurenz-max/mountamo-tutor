import { describe, expect, it } from 'vitest';
import { canvasSay, canvasSpokenKey, canvasSpokenMisses, readSpoken, spokenIssues } from './canvas/canvasSpoken';
import { sayAnyExamplesFor, sayAnyIssues } from './sayAnyWords';
import { hearKeyOf } from '../../components/live-activity/boss';
import { spokenKeyText } from '../../components/live-activity/spokenKey';

const ASK = 'Say a word that rhymes with cat.';
const rhyme = { value: { any: 'rhymes', with: 'cat' }, misrules: [{ says: 'cap', because: 'same first sounds, not the same end' }], choices: null };

describe('open spoken answers on a canvas', () => {
  it('reads a rule the page passed, and the same rule back from a stored problem', () => {
    const s = readSpoken(rhyme)!;
    expect(s.open).toEqual({ say: { type: 'rhymes', word: 'cat' } });
    expect(s.answer).toBe('any real word that rhymes with cat');
    expect(readSpoken({ ...s, examples: ['hat', 'bat'] })).toEqual({ ...s, examples: ['hat', 'bat'] });
    expect(readSpoken({ value: { any: 'kind', is: 'dinosaurs' } })).toBeNull();
    expect(readSpoken({ value: { any: 'same-sound', at: 'middle', as: 'cat' } })).toBeNull();
  });

  it('judges any word the rule holds for, and never runs the blind hearing on it', () => {
    const s = { ...readSpoken(rhyme)!, examples: ['hat', 'bat', 'mat'] };
    const key = canvasSpokenKey(s);
    expect(key.alsoAccept).toEqual(['hat', 'bat', 'mat']);
    expect(spokenKeyText(key)).toContain('Any real word that rhymes with "cat" counts');
    expect(canvasSpokenMisses(s)[0].examples).toBeUndefined();
    expect(hearKeyOf(key, canvasSpokenMisses(s))).toBeUndefined();
    expect(canvasSay(s)).toEqual({ correct: 'hat', plainWrong: 'cap' });
    expect(spokenIssues(ASK, rhyme)).toEqual([]);
    expect(spokenIssues(ASK, { ...rhyme, choices: ['hat', 'dog'] })).toContain('an open answer takes no choices: any word that fits is right');
  });

  it('finds library words for the rule, leaves out the ask, and refuses a misrule that fits', () => {
    const rule = { type: 'rhymes', word: 'cat' } as const;
    const ex = sayAnyExamplesFor(rule, ASK, 'K');
    expect(ex.length).toBeGreaterThanOrEqual(3);
    expect(ex).not.toContain('cat');
    expect(ex.every(w => w.endsWith('at'))).toBe(true);
    expect(sayAnyIssues(rule, ex, ['cap'])).toEqual([]);
    expect(sayAnyIssues(rule, ex, ['hat'])[0]).toContain('fits the rule');
    expect(sayAnyIssues({ type: 'rhymes', word: 'zyxq' }, [])[0]).toContain('not in the word library');
    const sun = sayAnyExamplesFor({ type: 'same-sound', at: 'first', word: 'sun' }, '', 'K');
    expect(sun.length).toBeGreaterThanOrEqual(3);
    expect(sayAnyExamplesFor({ type: 'kind', is: 'animal' }, '', 'K').length).toBe(8);
  });

  it('judges a sentence that uses a word on its meaning', () => {
    const r = { value: { use: 'huge', means: 'very big', example: 'The elephant is huge.' }, misrules: [] };
    const s = readSpoken(r)!;
    const key = canvasSpokenKey(s);
    expect(key.meaning?.idea).toBe('A whole sentence that uses the word "huge" to mean very big.');
    expect(key.answer).toBe('The elephant is huge.');
    expect(hearKeyOf(key, canvasSpokenMisses(s))).toBeUndefined();
    expect(canvasSay(s)).toEqual({ correct: 'The elephant is huge.', plainWrong: 'huge' });
    expect(spokenIssues('Tell a sentence with the word huge.', r)).toEqual([]);
    expect(spokenIssues('x', { value: { use: 'huge', means: 'very big', example: 'The elephant is big.' } })).toContain('the example sentence does not use "huge"');
  });

  it('judges a told sentence on its parts (K grammar)', () => {
    const r = { value: { tell: 'the dog', has: ['describes'], example: 'The big dog runs.' } };
    const s = readSpoken(r)!;
    expect(s.open).toEqual({ tell: { about: 'the dog', has: ['describes'] }, example: 'The big dog runs.' });
    const key = canvasSpokenKey(s);
    expect(key.meaning?.idea).toContain('about the dog that has a describing word');
    expect(key.meaning?.notIt).toContain('a sentence with no describing word');
    expect(hearKeyOf(key, canvasSpokenMisses(s))).toBeUndefined();
    expect(canvasSay(s)).toEqual({ correct: 'The big dog runs.', plainWrong: 'the dog' });
    expect(spokenIssues('Tell me about the dog. Use a word that describes it.', r)).toEqual([]);
    // A stored problem holds it as { tell: { about, has } } and reads back the same.
    expect(readSpoken({ answer: s.answer, open: s.open })?.open).toEqual(s.open);
    expect(spokenIssues('x', { value: { tell: 'the cat', has: ['but'], example: 'The cat sleeps and the dog runs.' } })).toContain('the example does not use "but"');
    expect(spokenIssues('x', { value: { tell: 'the cat', has: ['question'], example: 'The cat sleeps.' } })[0]).toContain('not a question');
    expect(spokenIssues('x', { value: { tell: 'the cat', has: ['who-does'], example: 'Can the cat sleep?' } })).toContain('the example is a question, and the ask is for a telling sentence');
    expect(spokenIssues('Say: The big dog runs.', r)).toContain('the ask says the example sentence');
    expect(readSpoken({ value: { tell: 'the dog', has: ['loud'], example: 'The dog barks.' } })).toBeNull();
  });
});
