/**
 * The child agent on made-up children, against the real model. Off unless LUMINA_PLAY_CARD_PROBE=1 and an OpenAI key is set; a few
 * cents a run, under the agent's own daily cap. Prints each card and what the checks left out, for a person to read.
 *   LUMINA_AGENT=1 LUMINA_HOME_SERVER=yes LUMINA_PLAY_CARD_PROBE=1 npx vitest run src/components/lumina/service/childAgent/writePlayCard.live.test.ts
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/authApiClient', () => ({ authApi: {} }));
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { CANVAS_LIBRARY } from '../core/agent-canvas/library';
import { CANVAS_PILOT } from '../core/agent-canvas/library/pilot';
import { spentOnToday } from '../spend/spendMeter';
import { builtGames, cardPacket } from './cardPacket';
import { withoutAnswers } from '../../primitives/visual-primitives/core/agent-canvas/agentCanvasWorkspace';
import { keepSafeLines } from './playCard';
import { PLAY_CARD_LABEL, writePlayCard } from './writePlayCard';

const live = process.env.LUMINA_PLAY_CARD_PROBE === '1' && !!process.env.OPENAI_API_KEY;
const GAMES = ['fuel-the-rocket', 'more-fish', 'letter-names-keh'];

async function session() {
  const blocks = [];
  for (const id of GAMES) {
    const entry = [...CANVAS_LIBRARY, ...CANVAS_PILOT].find(c => c.id === id)!;
    const { problems } = await entry.load() as { problems: Array<{ id?: string }> };
    blocks.push({ componentId: 'agent-canvas', data: { canvasId: id, challenges: problems.slice(0, 4).map((p, i) => ({ ...p, id: p.id ?? `canvas-${i + 1}` })) } });
  }
  return builtGames(blocks as never);
}
const at = (day: string, game_id: string, tries: PartTriesAttempt['tries']): PartTriesAttempt =>
  ({ id: `${game_id}${day}`, at: `2026-12-${day}T18:00:00Z`, primitive_type: 'agent-canvas', game_id, game: game_id, evidence: [], tries });
const give = (want: number, right: boolean, gave?: string) =>
  ({ about: [`number:give:${want}`, 'game:fuel-the-rocket'], by: 'picked', right, needed: want, moves: want, ...(gave ? { gave } : {}) });
const name = (letter: string, right: boolean, picked?: string) =>
  ({ about: [`letter:name:${letter}`, 'game:letter-names-keh'], ask: 'name', letter, by: 'picked', right, ...(picked ? { picked } : {}) });

const CHILDREN: Record<string, PartTriesAttempt[]> = {
  'new child, nothing saved': [],
  'gives one too many, and mixes up E and H': [
    at('20', 'fuel-the-rocket', [give(3, false, '4 balls'), give(4, false, '5 balls'), give(2, true)]),
    at('22', 'fuel-the-rocket', [give(5, false, '6 balls'), give(3, true)]),
    at('21', 'letter-names-keh', [name('E', false, 'H'), name('K', true), name('H', true)]),
    at('23', 'letter-names-keh', [name('E', false, 'H'), name('K', true)]),
  ],
  'gets them all right': [
    at('20', 'fuel-the-rocket', [give(3, true), give(4, true), give(5, true)]),
    at('22', 'fuel-the-rocket', [give(5, true), give(2, true)]),
    at('21', 'more-fish', [{ about: ['number:more', 'game:more-fish'], by: 'picked', right: true }]),
  ],
};

describe.skipIf(!live)('the play card, on made-up children', () => {
  for (const [who, saved] of Object.entries(CHILDREN)) it(who, async () => {
    const games = await session();
    const reply = await writePlayCard(cardPacket(games, saved, [], 'play-ladder-up--numbers'));
    if (!reply.card) throw new Error(`no card: ${reply.why}`);
    const card = keepSafeLines(reply.card, (game, id) => {
      const c = games.find(g => g.id === game)?.challenges.find(x => x.id === id);
      return c && { ask: c.ask, secret: [c.goal, c.params, c.proofScene, c.spoken?.answer], seen: [c.title, withoutAnswers(c, c.scene)] };
    });
    console.log(`\n=== ${who}\n${JSON.stringify(card, null, 1)}\nleft out by the server: ${JSON.stringify(reply.dropped)}\n`
      + `spent today on cards: $${spentOnToday(PLAY_CARD_LABEL).toFixed(4)}`);
    expect(card.games.length).toBe(GAMES.length);
    if (!saved.length) expect(card.games.every(g => g.from === 'plan')).toBe(true);
  }, 120_000);
});
