import { describe, expect, it, vi } from 'vitest';
import { LINKED } from '../tries/curriculumLinks';
import type { SavedTry } from '../tries/savedTries';
import { buildProfile, triesAbout } from './profile';
import { ProfileSession } from './profileTools';
import { SUBSKILL_WORDS } from './subskillWords';

vi.mock('@/lib/authApiClient', () => ({ authApi: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));

/** A made-up try. `day` is in December 2026; times are noon UTC so every zone keeps the day. */
const t = (day: number, about: string[], right: SavedTry['right'], more: Partial<SavedTry> = {}): SavedTry => ({
  at: `2026-12-${String(day).padStart(2, '0')}T12:00:00Z`, attempt: `a${day}`, game: 'Say the Sounds', about, right, how: 'picked', helped: false, outOf: 3, ...more,
});

/**
 * Made-up child "Ann": knows the sound of s (right 3 times on 2 days), mixes up p with b (gave b twice), is still learning
 * t, has one helped try on n (not checked), and counted to 5 twice.
 */
const ANN: SavedTry[] = [
  t(20, ['letter:sound:s'], 'yes'), t(21, ['letter:sound:s'], 'yes'), t(21, ['letter:sound:s'], 'yes'),
  t(20, ['letter:sound:p'], 'no', { gave: 'b' }), t(22, ['letter:sound:p'], 'no', { gave: 'b' }),
  t(22, ['letter:sound:t'], 'yes'), t(22, ['letter:sound:t'], 'no', { gave: 'f' }),
  t(22, ['letter:sound:n'], 'yes', { helped: true }),
  t(23, ['number:count:5', 'game:count-the-chicks', 'skill:COUNT001-02-A'], 'yes', { game: 'Count the Chicks' }),
  t(23, ['number:count:5', 'game:count-the-chicks', 'skill:COUNT001-02-A'], 'in the end', { game: 'Count the Chicks' }),
];

describe('the profile', () => {
  const p = buildProfile(ANN, [], 'America/Los_Angeles');

  it('gives each try a ref, oldest first, and the child\'s own date', () => {
    expect(p.tries[0]).toMatchObject({ ref: 't1', on: '2026-12-20' });
    expect(p.tries.at(-1)!.ref).toBe('t10');
  });

  it('writes the rule\'s note for each part', () => {
    const state = (about: string) => p.rules.find(r => r.about === about)?.state;
    expect(state('letter:sound:s')).toBe('knows');
    expect(state('letter:sound:p')).toBe('mixes up');
    expect(state('letter:sound:t')).toBe('still learning');
    expect(state('letter:sound:n')).toBe('not checked');
    // One right pick and one that only finished: not enough to know.
    expect(state('number:count:5')).toBe('still learning');
  });

  it('reads a group, satpin and a subskill', () => {
    expect(p.tries.filter(x => triesAbout('letter:sound', x))).toHaveLength(8);
    expect(p.tries.filter(x => triesAbout('group:satpin', x))).toHaveLength(8);
    expect(p.tries.filter(x => triesAbout('COUNT001-02-A', x))).toHaveLength(2);
  });

  it('has words for every linked subskill', () => {
    expect(Array.from(LINKED).filter(id => !SUBSKILL_WORDS[id])).toEqual([]);
  });
});

describe('the five calls and the checks', () => {
  const session = () => new ProfileSession(buildProfile(ANN, [], 'UTC'));

  it('find turns loose words into ids', () => {
    const s = session();
    const ids = (words: string) => { const r = s.find({ words }); return 'found' in r ? r.found : []; };
    expect(ids('SATPIN').map(f => f.id)).toContain('group:satpin');
    expect(ids('the letter p').map(f => f.id)).toContain('letter:sound:p');
    expect(ids('counting').some(f => f.id === 'number:count' && f.tries === 2)).toBe(true);
  });

  it('count adds up, and a line may use its numbers', () => {
    const s = session();
    const c = s.count({ about: ['letter:sound:p'], by: 'all' });
    expect('groups' in c && c.groups[0]).toMatchObject({ tries: 2, wrongFirstTime: 2, rightFirstTime: 0, days: 2 });
    expect(s.lineFault({ says: 'Your child gave b for the sound of p 2 times, on 2 days.', because: ['t2', 't5'] })).toBeNull();
  });

  it('drops a number no call gave', () => {
    const s = session();
    s.count({ about: ['letter:sound:p'], by: 'all' });
    expect(s.lineFault({ says: 'Your child missed p 7 times.', because: ['t2'] })).toMatch(/number 7/);
  });

  it('drops a try that was not read, or does not exist', () => {
    const s = session();
    expect(s.lineFault({ says: 'Your child gave b for p.', because: ['t2'] })).toMatch(/not read/);
    expect(s.lineFault({ says: 'Your child gave b for p.', because: ['t99'] })).toMatch(/no such try/);
  });

  it('holds "knows" and "mixes up" to the rule', () => {
    const s = session();
    s.readRows({ kind: 'tries' });
    const ref = (about: string) => s.profile.tries.find(x => x.about.includes(about))!.ref;
    expect(s.lineFault({ says: 'Your child knows the sound of s.', because: [ref('letter:sound:s')] })).toBeNull();
    expect(s.lineFault({ says: 'Your child knows the sound of t.', because: [ref('letter:sound:t')] })).toMatch(/disagrees/);
    expect(s.lineFault({ says: 'Your child mixes up p and b.', because: [ref('letter:sound:p')] })).toBeNull();
  });

  it('takes quotes only from the records', () => {
    const s = session();
    s.readRows({ kind: 'tries' });
    expect(s.lineFault({ says: 'In "Count the Chicks" every count finished.', because: ['t9'] })).toBeNull();
    expect(s.lineFault({ says: 'Try "Super Reader" next.', because: ['t9'] })).toMatch(/not a game/);
  });

  it('a note needs two read tries; it is only suggested', () => {
    const s = session();
    expect(s.note({ about: 'letter:sound:p', says: 'Gives b for p.', because: ['t2'] })).toMatchObject({ error: expect.stringMatching(/two/) });
    s.readRows({ kind: 'tries', about: ['letter:sound:p'] });
    expect(s.note({ about: 'letter:sound:p', says: 'Gives b for p.', because: ['t2', 't5'] })).toMatchObject({ ok: true });
  });

  it('sends a failing answer back once, then drops what still fails', () => {
    const s = session();
    s.count({ about: ['letter:sound:p'], by: 'all' });
    const lines = [{ says: 'Your child gave b for p 2 times.', because: ['t2', 't5'] }, { says: 'Your child missed p 9 times.', because: ['t2'] }];
    const first = s.answer({ lines }, false);
    expect('again' in first && (first.again.sentBack as unknown[]).length).toBe(1);
    const second = s.answer({ lines }, true);
    expect('done' in second && second.done).toMatchObject({ lines: [lines[0]], leftOut: 1 });
  });
});
