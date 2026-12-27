import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SavedTry } from '../tries/savedTries';

vi.mock('@/lib/authApiClient', () => ({ authApi: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));
const allowed = { learner: true };
vi.mock('../aiProvider/router', () => ({ aiAllowed: () => allowed.learner }));

/** The model's turns, scripted: each is the list of calls it makes. What the tools answered is kept to check. */
const script: Array<Array<{ name: string; args: Record<string, unknown> }>> = [];
const seen: unknown[][] = [];
vi.mock('../aiClient', () => ({
  ai: { models: { generateContent: vi.fn(async (req: { contents: Array<{ parts?: Array<{ functionResponse?: { response?: { output?: unknown } } }> }> }) => {
    const last = req.contents.at(-1)?.parts ?? [];
    seen.push(last.flatMap(p => (p.functionResponse ? [p.functionResponse.response?.output] : [])));
    const calls = (script.shift() ?? []).map((c, i) => ({ id: `c${seen.length}-${i}`, ...c }));
    return { functionCalls: calls, candidates: [{ content: { role: 'model', parts: calls.map(functionCall => ({ functionCall })) } }], usageMetadata: { usd: 0.001 } };
  }) } },
}));

import { askChild } from './askChild';

const t = (day: number, about: string[], right: SavedTry['right'], more: Partial<SavedTry> = {}): SavedTry => ({
  at: `2026-12-${day}T12:00:00Z`, attempt: `a${day}`, game: 'Say the Sounds', about, right, how: 'picked', helped: false, outOf: 3, ...more,
});
/** Made-up child "Bo": gave b for the sound of p twice; got t right once. */
const BO: SavedTry[] = [t(20, ['letter:sound:p'], 'no', { gave: 'b' }), t(22, ['letter:sound:p'], 'no', { gave: 'b' }), t(22, ['letter:sound:t'], 'yes')];
const ask = (question: string) => askChild({ question, today: '2026-12-27', zone: 'UTC', tries: BO, notes: [] });

describe('the child agent, with a scripted model', () => {
  beforeEach(() => { script.length = 0; seen.length = 0; allowed.learner = true; });

  it('reads, counts, and keeps only the lines that pass, after one send-back', async () => {
    script.push(
      [{ name: 'find', args: { words: 'satpin' } }],
      [{ name: 'count', args: { about: ['group:satpin'], by: 'part' } }],
      [{ name: 'answer', args: { lines: [
        { says: 'Your child gave "b" for the sound of p 2 times, on 2 days.', because: ['t1', 't2'] },
        { says: 'Your child knows the sound of t.', because: ['t3'] },
        { says: 'Your child missed 5 sounds.', because: ['t1'] },
      ] } }],
      [{ name: 'answer', args: { lines: [
        { says: 'Your child gave "b" for the sound of p 2 times, on 2 days.', because: ['t1', 't2'] },
        { says: 'Your child knows the sound of t.', because: ['t3'] },
      ] } }],
    );
    const reply = await ask('how is she doing with satpin');
    expect(reply.answer).toEqual({ lines: [{ says: 'Your child gave "b" for the sound of p 2 times, on 2 days.', because: ['t1', 't2'] }], notes: [], leftOut: 1 });
    // The first answer went back with the faults of lines 2 and 3.
    const sentBack = (seen[3][0] as { sentBack: Array<{ line: number }> }).sentBack.map(f => f.line);
    expect(sentBack).toEqual([1, 2]);
  });

  it('runs only where a child\'s records may go', async () => {
    allowed.learner = false;
    expect(await ask('counting')).toEqual({ answer: null, why: 'not allowed' });
  });

  it('gives no answer when the model never answers', async () => {
    script.push(...Array.from({ length: 12 }, () => [{ name: 'find', args: { words: 'p' } }]));
    expect((await ask('the letter p')).answer).toBeNull();
  });
});
