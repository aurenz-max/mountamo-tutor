/** Every canvas that asks a letter or a word, held to its own right and wrong plays: the wrong one is named, the right one never is. */
import { expect, it } from 'vitest';
import { CANVAS_LIBRARY } from '../../../../service/core/agent-canvas/library';
import { CANVAS_PILOT } from '../../../../service/core/agent-canvas/library/pilot';
import { asksUnaided, judgedByPick, letterAsk, partAsk, partPicked } from '../../../../service/core/agent-canvas/letterAsk';
import type { PlayStep } from '../../../../service/agent-kit/canvas/stage';

type Problem = { params?: Record<string, unknown>; proof: PlayStep[]; miss: PlayStep[]; proofScene?: unknown; missScene?: unknown; teach?: unknown };
/** What the host would call a pick in a playthrough: the things moved, seen beside the last scene. */
const picks = (p: Problem, steps: PlayStep[], scene: unknown) => {
  const how = judgedByPick(p.params);
  if (how === 'scene') return [partPicked(p.params, undefined, scene)];
  const moved = steps.filter(s => s.do === 'drag' || (s.do === 'click' && !/shell/.test(s.target ?? ''))).map(s => s.target!.slice(1));
  return moved.map(id => partPicked(p.params, id, scene));
};

it('names the wrong pick of every letter and word problem, and none in a right play', async () => {
  const seen: Record<string, number> = {}, silent: string[] = [];
  for (const c of [...CANVAS_LIBRARY, ...CANVAS_PILOT]) {
    const { problems } = await c.load() as { problems: Problem[] };
    for (const [i, p] of Array.from(problems.entries())) {
      const asked = partAsk(p.params);
      if (!asked || !asksUnaided(p.params) || p.teach) continue;
      const at = `${c.id} ${i + 1}`;
      seen[c.id] = (seen[c.id] ?? 0) + 1;
      expect(picks(p, p.proof, p.proofScene).filter(Boolean), at).toEqual([]);
      const wrong = picks(p, p.miss, p.missScene).filter(Boolean);
      if (!wrong.length) silent.push(at);
      for (const w of wrong) expect(w, at).toMatch(asked.word ? /^[a-z]+$/i : /^([a-z]|(name|sound) [a-z])$/i);
    }
  }
  expect(Object.keys(seen).length).toBeGreaterThan(50);
  for (const id of ['letter-hunt', 'first-letter', 'middle-letter', 'short-a-words', 'read-short-a', 'read-two-letters', 'slide-and-read', 'sight-words-i-see-the', 'say-the-sounds-satip', 'letter-names-sat']) expect(seen[id], id).toBeGreaterThan(0);
  // This hunt's own wrong play stops early: it leaves a letter behind and picks no wrong one.
  expect(silent).toEqual(['letter-hunt 2']);
});

it('leaves alone what it cannot read: several answers, sentences, a word with a letter to change', () => {
  for (const p of [undefined, {}, { want: { pictures: ['cat', 'hat'] }, letters: 'ch', frame: '_at' }, { want: { rhymes: 'cat' }, letters: 'mh', frame: '_at' },
    { want: { pictures: ['hat'] }, letters: 'hb', start: 'cat' }, { want: { pictures: ['van'] }, letters: 'vn', frame: '_a_' }, { text: 'I see a pig.', pics: [] }]) expect(partAsk(p)).toBeNull();
  expect(partAsk({ want: { pictures: ['pan'] }, letters: 'aei', frame: 'p_n' })).toEqual({ ask: 'sound', letter: 'a' });
  expect(partAsk({ want: { pictures: ['sun'] }, letters: 'sm', frame: '_' })).toEqual({ ask: 'sound', letter: 's' });
  expect(partPicked({ want: { pictures: ['bat'] }, letters: 'bdat', frame: '___' }, undefined, { onTheMat: 'd _ _' })).toBeUndefined();
  expect(letterAsk({ target: 'm', blocks: [] })).toBeNull();
});
