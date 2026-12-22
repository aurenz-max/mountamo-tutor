import { describe, expect, it } from 'vitest';
import { CANVAS_PILOT } from '../../../../service/core/agent-canvas/library/pilot';
import { asksFromMemory, letterAsk, letterPicked } from '../../../../service/core/agent-canvas/letterAsk';
import type { TeachingAttempt } from '../../../../components/live-activity/runtime/TeachingSession';
import { letterTallies, letterTries, type LetterHands } from './letterTries';

const attempt = (o: Partial<TeachingAttempt>): TeachingAttempt => ({ itemId: '1', response: '', source: 'gesture', correct: true, assisted: false, answerExposure: 'none', ...o });
const P = { mode: 'say', ask: 'sound', target: 'p', shells: ['p', 't', { name: 'p' }] };
const one = (params: Record<string, unknown>, hands: Partial<LetterHands> | null, ...attempts: TeachingAttempt[]) =>
  letterTries([{ id: '1', params }], new Map(hands ? [['1', { shownAt: 1000, ...hands }]] : []), attempts)[0];

describe('letterAsk', () => {
  it('reads the letter of a problem, and only of a letter problem', () => {
    expect(letterAsk(P)).toEqual({ ask: 'sound', letter: 'p' });
    expect(letterAsk({ mode: 'find', ask: 'name', target: 'S' })).toEqual({ ask: 'name', letter: 'S' });
    for (const p of [undefined, {}, { mode: 'say', ask: 'word', target: 'am' }, { mode: 'say', ask: 'word', target: 'a' }, { target: 'm', blocks: [] }]) expect(letterAsk(p)).toBeNull();
  });
  it('does not count a problem that gives the answer', () => {
    expect(asksFromMemory(P)).toBe(true);
    for (const help of [{ told: true }, { show: 'p' }, { key: { word: 'pig' } }, { strip: true }, { of: { word: 'pig' } }]) expect(asksFromMemory({ ...P, ...help })).toBe(false);
  });
  it('names what a shell or a signpost holds', () => {
    expect(letterPicked(P, 'shell-1')).toBe('t');
    expect(letterPicked(P, 'shell-2')).toBe('name p');
    expect(letterPicked({ mode: 'find', ask: 'name', target: 'B', cards: ['B', 'D'] }, 'post-1')).toBe('D');
    for (const id of ['shell-7', 'board', undefined]) expect(letterPicked(P, id)).toBeUndefined();
  });
  it('reads every letter-name and letter-sound canvas: each asks at least two letters from memory', async () => {
    const ids = CANVAS_PILOT.filter(c => /^(letter-(names|sounds)|say-the-(names|sounds))-/.test(c.id));
    expect(ids.length).toBe(27);
    for (const c of ids) {
      const { problems } = await c.load() as { problems: Array<{ params: Record<string, unknown> }> };
      expect(problems.every(p => letterAsk(p.params)), c.id).toBe(true);
      expect(problems.filter(p => asksFromMemory(p.params)).length, c.id).toBeGreaterThanOrEqual(2);
    }
  });
});

describe('letterTries', () => {
  it('a right first pick, a wrong first pick, and a sound said out loud', () => {
    expect(one(P, { touched: true, answeredAt: 5400 }, attempt({}))).toEqual({ challengeId: '1', ask: 'sound', letter: 'p', by: 'picked', right: true, seconds: 4 });
    expect(one(P, { touched: true, wrong: { picked: 't', helped: false } }, attempt({}))).toMatchObject({ by: 'picked', right: false, picked: 't' });
    expect(one(P, {}, attempt({ source: 'speech', correct: false }), attempt({}))).toMatchObject({ by: 'said', right: false });
  });
  it('help, a shell heard before speaking, and a pick after a wrong answer aloud are kept but not counted', () => {
    const helped = [
      one(P, {}, attempt({ levers: ['help'] })), one(P, {}, attempt({ answerExposure: 'full' })), one(P, {}, attempt({ assisted: true })),
      one(P, { touched: true }, attempt({ source: 'speech' })), one(P, { wrong: { picked: 't', helped: true } }, attempt({})),
      one(P, { wrong: { picked: 't', helped: false } }, attempt({ source: 'speech', correct: false }), attempt({})),
    ];
    expect(helped.map(t => t.helped)).toEqual(helped.map(() => true));
    expect(letterTallies(helped)).toEqual([]);
  });
  it('a problem never answered, a practice answer and one that tells the sound leave no try', () => {
    expect(one(P, {})).toBeUndefined();
    expect(one(P, {}, attempt({ practice: true }))).toBeUndefined();
    expect(one({ ...P, told: true }, {}, attempt({}))).toBeUndefined();
  });
});
