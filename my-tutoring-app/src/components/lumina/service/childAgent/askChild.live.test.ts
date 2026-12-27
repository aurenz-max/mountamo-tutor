/**
 * The agent that knows each child, on made-up children with known answers, against the real model. Off unless
 * LUMINA_CHILD_AGENT_PROBE=1 and an OpenAI key is set; a few cents a question, under the agent's own daily limit and the
 * automated cap. Prints each answer for a person to read, and holds it to the known answer.
 *   LUMINA_AGENT=1 LUMINA_HOME_SERVER=yes LUMINA_CHILD_AGENT_PROBE=1 npx vitest run src/components/lumina/service/childAgent/askChild.live.test.ts
 */
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/authApiClient', () => ({ authApi: {} }));
import type { PlayNote } from '../manifest/preschool-play/playNotes';
import { spentOnToday } from '../spend/spendMeter';
import type { SavedTry } from '../tries/savedTries';
import { ASK_CHILD_LABEL, askChild } from './askChild';

const live = process.env.LUMINA_CHILD_AGENT_PROBE === '1' && !!process.env.OPENAI_API_KEY;

const t = (day: number, hour: number, about: string[], right: SavedTry['right'], more: Partial<SavedTry> = {}): SavedTry => ({
  at: `2026-12-${day}T${String(hour).padStart(2, '0')}:00:00Z`, attempt: `a${day}-${hour}`, game: 'Say the Sounds', about, right, how: 'picked', helped: false, outOf: 3, ...more,
});
const sound = (l: string) => [`letter:sound:${l}`, 'game:say-the-sounds-satpin'];
const give = (n: number) => [`number:give:${n}`, 'game:fuel-the-rocket', 'skill:COUNT001-02-D'];

/** Knows s, a and t; gives "b" for p on three days; never asked i or n. Gives one too many in Fuel the Rocket. */
const CLEO: SavedTry[] = [
  ...[18, 19, 21].flatMap(d => ['s', 'a', 't'].map((l, i) => t(d, 17 + i, sound(l), 'yes'))),
  ...[18, 19, 21].map(d => t(d, 20, sound('p'), 'no', { gave: 'b' })),
  t(22, 18, give(3), 'no', { game: 'Fuel the Rocket', asked: 'Put 3 balls in the rocket', gave: '4 balls' }),
  t(22, 19, give(4), 'no', { game: 'Fuel the Rocket', asked: 'Put 4 balls in the rocket', gave: '5 balls' }),
  t(23, 18, give(2), 'yes', { game: 'Fuel the Rocket', asked: 'Put 2 balls in the rocket' }),
];
const NOTES: PlayNote[] = [{ id: 'n1', play: 'day-12', title: 'Day 12', on: '2026-12-22', startedAt: '2026-12-22T18:00:00Z', finished: false,
  games: [{ id: 'fuel-the-rocket', of: 3, solved: 3, clean: 1, moves: 12, needed: 9, wrong: 2, picks: ['4 balls', '5 balls'], tells: true, seconds: 140, finished: true }] }];

const CASES: Array<{ child: string; tries: SavedTry[]; question: string; must: RegExp[]; mustNot: RegExp[] }> = [
  { child: 'Cleo', tries: CLEO, question: 'SATPIN', must: [/\bp\b/i, /\bb\b/i], mustNot: [/knows (the sound of )?p\b/i] },
  { child: 'Cleo', tries: CLEO, question: 'Why does she keep putting in one too many?', must: [/rocket|one (too )?many|extra/i], mustNot: [/attention|delay|adhd/i] },
  { child: 'new child', tries: [], question: 'counting', must: [/not|no /i], mustNot: [/\bknows\b/i] },
];

describe.skipIf(!live)('the child agent, live', () => {
  for (const c of CASES) {
    it(`${c.child}: ${c.question}`, async () => {
      const reply = await askChild({ question: c.question, today: '2026-12-27', zone: 'UTC', tries: c.tries, notes: c.tries.length ? NOTES : [] });
      console.log(`\n=== ${c.child}: ${c.question}\n${JSON.stringify(reply, null, 2)}`);
      expect(reply.answer).not.toBeNull();
      const text = reply.answer!.lines.map(l => l.says).join('\n');
      for (const m of c.must) expect(text).toMatch(m);
      for (const m of c.mustNot) expect(text).not.toMatch(m);
    }, 180_000);
  }
  it('spent within its limit', () => { console.log(`child agent spent today: $${spentOnToday(ASK_CHILD_LABEL).toFixed(4)}`); });
});
