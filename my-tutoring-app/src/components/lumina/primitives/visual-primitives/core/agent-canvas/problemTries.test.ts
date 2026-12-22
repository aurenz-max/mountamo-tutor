import { expect, it } from 'vitest';
import type { TeachingAttempt } from '../../../../components/live-activity/runtime/TeachingSession';
import { CANVAS_LIBRARY } from '../../../../service/core/agent-canvas/library';
import { CANVAS_PILOT } from '../../../../service/core/agent-canvas/library/pilot';
import { PLAY_CANVASES } from '../../../../service/manifest/preschool-play/playCanvases';
import type { PlayStep } from '../../../../service/agent-kit/canvas/stage';
import type { LetterHands } from './letterTries';
import { problemTries } from './problemTries';

const drag = (n: number): PlayStep[] => Array.from({ length: n }, (_, i) => ({ do: 'drag', target: `#ball-${i}`, to: '#rocket' }) as PlayStep);
const FOUR = { id: '1', ask: 'Four fuel balls, please.', params: { want: 4, in: 0, balls: 6 }, proof: drag(4), miss: drag(3) };
const PICK = { id: '1', ask: 'How many now?', params: { counts: [2, 0, 1], want: 0 }, proof: [{ do: 'click', target: '#tray-1' }] as PlayStep[], miss: [{ do: 'click', target: '#tray-0' }] as PlayStep[] };
const hand = (correct = true, over: Partial<TeachingAttempt> = {}) => [{ itemId: '1', response: '', source: 'gesture', correct, assisted: false, answerExposure: 'none', ...over }] as TeachingAttempt[];
const one = (game: string, c: typeof FOUR | typeof PICK, hands: Partial<LetterHands>, attempts: TeachingAttempt[]) =>
  problemTries(game, [c], new Map([['1', { shownAt: 1000, ...hands }]]), attempts)[0];

it('a counting game: the finish, the moves it took, and no claim about the first pick', () => {
  expect(one('fuel-the-rocket', FOUR, { moves: 6, answeredAt: 9400 }, hand())).toEqual({ challengeId: '1', about: ['number:give:4', 'game:fuel-the-rocket'],
    asked: 'Four fuel balls, please.', by: 'picked', right: true, moves: 6, needed: 4, seconds: 8 });
});

it('a one-pick game: the first wrong pick, in words, with the number of choices', () => {
  expect(one('all-gone', PICK, { moves: 2, miss: { what: 'tray: two', helped: false } }, hand())).toEqual({ challengeId: '1', about: ['number:how-many:0', 'game:all-gone'],
    asked: 'How many now?', by: 'picked', right: false, gave: 'tray: two', told: true, outOf: 3, moves: 2, needed: 1 });
  expect(one('all-gone', PICK, { moves: 1 }, hand())).toMatchObject({ right: true, told: true });
});

it('said, helped, wrong on Check, and never answered', () => {
  expect(one('all-gone', PICK, {}, hand(false, { source: 'speech' }))).toMatchObject({ by: 'said', right: false });
  expect(one('all-gone', PICK, {}, hand(true, { levers: ['show'] }))).toMatchObject({ right: true, helped: true });
  expect(one('fuel-the-rocket', FOUR, {}, hand(false))).toMatchObject({ by: 'picked', right: false });
  expect(one('all-gone', PICK, {}, [])).toBeUndefined();
  expect(problemTries(undefined, [FOUR], new Map(), hand())).toEqual([]);
});

it('every problem of every play game gives a row the backend keeps (clean_part_tries)', async () => {
  let rows = 0;
  for (const c of [...CANVAS_LIBRARY, ...CANVAS_PILOT].filter(e => PLAY_CANVASES[e.id])) {
    const { problems } = await c.load() as unknown as { problems: Array<Omit<typeof FOUR, 'id'>> };
    const all = problems.map((p, i) => ({ ...p, id: String(i), proof: p.proof ?? [], miss: p.miss ?? [] }));
    const tries = problemTries(c.id, all, new Map(), all.map(p => ({ ...hand()[0], itemId: p.id })));
    expect(tries.length, c.id).toBe(all.length);
    for (const t of tries) {
      expect(t.about.length, c.id).toBeLessThanOrEqual(12);
      for (const id of t.about) expect(id).toMatch(/^[a-z]+:[A-Za-z0-9:._-]{1,80}$/);
      expect(t.asked.length, c.id).toBeLessThanOrEqual(300);
      if (t.outOf) expect(t.outOf, `${c.id}: ${t.asked}`).toBeLessThanOrEqual(12);
    }
    rows += tries.length;
  }
  expect(rows).toBeGreaterThan(1000);
}, 60_000);
