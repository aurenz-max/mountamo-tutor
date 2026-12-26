import { expect, it } from 'vitest';
import { vi } from 'vitest';
vi.mock('@/lib/authApiClient', () => ({ authApi: { get: vi.fn(), put: vi.fn() } }));
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import type { CanvasChallenge } from '../../primitives/visual-primitives/core/agent-canvas/agentCanvasWorkspace';
import { builtGames, cardPacket } from './cardPacket';
import { validCardRequest } from './playCard';

const problem = (id: string, want: number): CanvasChallenge => ({ id, title: 'Fuel the Rocket', ask: `Put ${want} fuel balls in.`, goal: `exactly ${want} balls`,
  params: { want }, proof: [], miss: [], scene: { balls: 0 }, proofScene: { balls: want } });
const attempt = (day: string, tries: PartTriesAttempt['tries'], game_id = 'fuel-the-rocket'): PartTriesAttempt =>
  ({ id: day, at: `2026-12-${day}T18:00:00Z`, primitive_type: 'agent-canvas', game_id, game: 'Fuel the Rocket', evidence: [], tries });
const t = (want: number, right: boolean, gave?: string) => ({ about: [`number:give:${want}`, 'game:fuel-the-rocket'], by: 'picked', right, needed: want, moves: want, ...(gave ? { gave } : {}) });

it('sends today\'s problems as the tutor sees them, the child\'s own tries on the same things with refs, and counts code made', () => {
  const games = builtGames([{ componentId: 'agent-canvas', data: { canvasId: 'fuel-the-rocket', challenges: [problem('canvas-1', 3), problem('canvas-2', 5)] } },
    { componentId: 'curator-brief' }]);
  const saved = [attempt('20', [t(3, true), t(4, false, '5 balls')]), attempt('22', [t(5, false, '6 balls'), t(2, true)]),
    attempt('21', [{ about: ['letter:name:K', 'game:letter-names-keh'], by: 'picked', right: true }], 'letter-names-keh')];
  const packet = cardPacket(games, saved, [], 'play-ladder-up--numbers');
  expect(validCardRequest(packet)).toBe(true);
  const [g] = packet.games;
  expect(g).toMatchObject({ id: 'fuel-the-rocket', title: 'Fuel the Rocket', before: true });
  expect(g.problems.map(p => [p.id, p.about])).toEqual([['canvas-1', ['number:give:3', 'game:fuel-the-rocket']], ['canvas-2', ['number:give:5', 'game:fuel-the-rocket']]]);
  // The letter game is about something else, so it is not sent.
  expect(g.tries.map(x => [x.ref, x.on, x.right, x.gave])).toEqual([['t1', '2026-12-20', 'yes', undefined], ['t2', '2026-12-20', 'no', '5 balls'],
    ['t3', '2026-12-22', 'no', '6 balls'], ['t4', '2026-12-22', 'yes', undefined]]);
  expect(g.record[0]).toBe('Gives or makes the number asked for (number:give): 2 of 4 right first time, on 2 day(s), last 2026-12-22');
  expect(g.record).toContain('number:give:5: missed 1 of 1, gave 6 balls');
  expect(JSON.stringify(packet)).not.toMatch(/"balls":5|exactly/);
  expect(packet.next.length).toBeGreaterThan(0);
});

it('a child with no results gets a packet that says so', () => {
  const packet = cardPacket(builtGames([{ componentId: 'agent-canvas', data: { canvasId: 'fuel-the-rocket', challenges: [problem('canvas-1', 3)] } }]), [], [], 'nowhere');
  expect(packet.games[0]).toMatchObject({ before: false, record: [], tries: [] });
  expect(packet.next).toEqual([]);
});
