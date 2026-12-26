// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock('@/lib/authApiClient', () => ({ authApi: api }));

import { reportHands } from '../../../primitives/visual-primitives/core/agent-canvas/canvasHands';
import { closePlayNote, currentPlayNote, finishPlayNote, gameLine, gameWent, loadPlayNotes, noteHeadline, reactToPlay, startPlayNote } from './playNotes';

const DAY = { id: 'play-shape-box--numbers', title: 'Toy Box Day: Numbers and shapes' };
const GAMES = ['shape-box', 'bedtime-bear', 'peekaboo-box'];
const wrong = (canvasId: string, problem: string, what: string) => reportHands({ kind: 'wrong', canvasId, problem, what });
const solved = (canvasId: string, problem: string, tells = true) => reportHands({ kind: 'solved', canvasId, problem, needed: 1, tells });
const over = (canvasId: string, problems = 2) => reportHands({ kind: 'over', canvasId, problems });
const move = (canvasId: string) => reportHands({ kind: 'move', canvasId });
const later = (seconds: number) => vi.setSystemTime(Date.now() + seconds * 1000);

beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-22T18:00:00')); api.put.mockResolvedValue({}); api.get.mockResolvedValue({ notes: [] }); });
afterEach(async () => { closePlayNote(); await loadPlayNotes('7'); vi.useRealTimers(); window.localStorage.clear(); vi.clearAllMocks(); });

it('records each game: wrong picks, clean problems, moves, time with long pauses cut, and how it went', () => {
  startPlayNote('7', DAY, GAMES);
  later(20); move('shape-box'); solved('shape-box', 'canvas-1');
  later(20); move('shape-box'); solved('shape-box', 'canvas-2'); over('shape-box');
  later(600); move('bedtime-bear'); wrong('bedtime-bear', 'canvas-1', 'bear holds: the ball');
  later(5); move('bedtime-bear'); solved('bedtime-bear', 'canvas-1'); solved('bedtime-bear', 'canvas-2'); over('bedtime-bear');
  const [box, bear, peek] = currentPlayNote()!.games;
  expect(box).toMatchObject({ of: 2, solved: 2, clean: 2, moves: 2, wrong: 0, seconds: 40, finished: true });
  expect(bear).toMatchObject({ of: 2, solved: 2, clean: 1, moves: 2, wrong: 1, picks: ['bear holds: the ball'], seconds: 65 });
  expect([box, bear, peek].map(gameWent)).toEqual(['easy', 'hard', 'not-reached']);
  expect(gameLine(bear)).toBe('2 solved, 1 wrong pick (bear holds: the ball)');
  expect(noteHeadline(currentPlayNote()!)).toBe('2 minutes, stopped early after 2 of 3 games');
});

it('says where the child stopped, and never calls a game easy when it cannot tell a wrong pick', () => {
  startPlayNote('7', DAY, GAMES);
  move('shape-box'); solved('shape-box', 'canvas-1', false); over('shape-box', 1); move('bedtime-bear');
  const note = currentPlayNote()!;
  expect(note.games.map(gameWent)).toEqual(['played', 'stopped', 'not-reached']);
  expect(noteHeadline(note)).toBe('1 minute, stopped early after 1 of 3 games, in Bedtime Bear');
});

it('saves to that child after a problem, keeps the note when the save fails, and saves it again next time', async () => {
  api.put.mockRejectedValueOnce(new Error('offline'));
  startPlayNote('7', DAY, GAMES);
  move('shape-box'); solved('shape-box', 'canvas-1');
  const { id } = currentPlayNote()!;
  expect((await loadPlayNotes('7')).map(n => n.id)).toEqual([id]);
  await loadPlayNotes('7');
  expect(api.put).toHaveBeenCalledTimes(2);
  expect(api.put.mock.calls[1][0]).toBe(`/api/daily-activities/play-notes/7/${id}`);
  expect(api.put.mock.calls[1][1]).not.toHaveProperty('unsaved');
  expect(await loadPlayNotes('8')).toEqual([]);
});

it('a session opened and left untouched leaves no note; one that was played does', async () => {
  startPlayNote('7', DAY, GAMES);
  closePlayNote();
  expect(await loadPlayNotes('7')).toEqual([]);
  startPlayNote('7', DAY, GAMES);
  move('shape-box');
  closePlayNote();
  expect(await loadPlayNotes('7')).toHaveLength(1);
  // Nothing reaches a note after its session is closed.
  move('shape-box');
  expect((await loadPlayNotes('7'))[0].games[0].moves).toBe(1);
});

it('keeps the tap: loved it, too easy or too hard, and a second tap takes it back', async () => {
  startPlayNote('7', DAY, GAMES);
  move('shape-box');
  finishPlayNote();
  const note = reactToPlay('7', currentPlayNote()!, 'loved');
  closePlayNote();
  expect((await loadPlayNotes('7'))[0]).toMatchObject({ finished: true, reaction: 'loved' });
  reactToPlay('7', note, null);
  expect((await loadPlayNotes('7'))[0].reaction).toBeNull();
});

it('keeps the child agent\'s card for each game, marks a line Pip had ready after a miss, and drops it when the session closes', async () => {
  const { attachCard } = await import('./playNotes');
  const { cardLine } = await import('../../childAgent/cardLines');
  startPlayNote('7', DAY, GAMES);
  attachCard('not-this-session', { games: [] });
  attachCard(currentPlayNote()!.id, { ahead: 'Counting comes next.', games: [{ game: 'bedtime-bear', watch: 'Watch the order.', from: 'plan',
    lines: [{ problem: 'canvas-1', say: 'Look at every picture first.' }, { problem: 'canvas-2', say: 'What happens before bed?' }] }] });
  expect(cardLine('bedtime-bear', 'canvas-1')).toBe('Look at every picture first.');
  move('bedtime-bear'); wrong('bedtime-bear', 'canvas-1', 'the bath');
  const note = currentPlayNote()!;
  expect(note.ahead).toBe('Counting comes next.');
  expect(note.games[1].card!.lines.map(l => !!l.ready)).toEqual([true, false]);
  expect(note.games[0].card).toBeUndefined();
  closePlayNote();
  expect(cardLine('bedtime-bear', 'canvas-1')).toBeUndefined();
});
