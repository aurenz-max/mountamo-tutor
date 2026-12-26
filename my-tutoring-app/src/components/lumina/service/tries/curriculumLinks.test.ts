import { expect, it } from 'vitest';
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { CANVAS_LIBRARY } from '../core/agent-canvas/library';
import { CANVAS_PILOT } from '../core/agent-canvas/library/pilot';
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { aboutProblem, type Params } from './about';
import { lettersOf, playEvidence, subskillsOf } from './curriculumLinks';
import { savedTries } from './savedTries';

const GROUP_2 = subskillsOf('letter:name:K')[0];
const play = (day: string, letter: string, right: boolean, over: Partial<PartTriesAttempt> = {}): PartTriesAttempt => ({ id: `${day}${letter}`, at: `2026-12-${day}T18:00:00Z`,
  primitive_type: 'agent-canvas', game_id: 'letter-names-keh', game: 'Letter Names', evidence: [],
  tries: [{ about: [`letter:name:${letter}`, 'game:letter-names-keh'], ask: 'name', letter, by: 'picked', right, ...(right ? {} : { picked: 'H' }) }], ...over });

it('every letter name, capital or small, belongs to exactly one subskill, and nothing else is linked', () => {
  for (const l of 'abcdefghijklmnopqrstuvwxyz') {
    const [id, ...rest] = subskillsOf(`letter:name:${l}`);
    expect(rest).toEqual([]);
    expect(lettersOf(id)).toContain(l);
    expect(subskillsOf(`letter:name:${l.toUpperCase()}`)).toEqual([id]);
  }
  expect(['letter:sound:k', 'letter:name', 'game:letter-names-keh', 'number:give:4'].flatMap(subskillsOf)).toEqual([]);
});

it('every play game that asks a letter\'s name is linked', async () => {
  const names = new Set<string>();
  for (const c of [...CANVAS_LIBRARY, ...CANVAS_PILOT].filter(x => PLAY_CANVASES[x.id])) {
    const { problems } = await c.load() as { problems: Array<{ params?: Params }> };
    for (const p of problems) for (const label of aboutProblem(c.id, p.params)) if (label.startsWith('letter:name:')) names.add(label);
  }
  expect(names.size).toBeGreaterThan(25);
  expect(Array.from(names).filter(l => subskillsOf(l).length !== 1)).toEqual([]);
}, 60_000);

it('play says what it saw of a subskill\'s letters, by the two-day rule, and leaves lessons out', () => {
  const seen = [play('20', 'K', true), play('21', 'K', true), play('22', 'K', true), play('21', 'E', false), play('22', 'E', false), play('22', 'S', true)];
  const found = playEvidence(GROUP_2, seen)!;
  expect(found.knows.map(c => c.text)).toEqual(['Names the capital K.']);
  expect(found.mixesUp.map(c => c.text)).toEqual(['Mixes up the capital E with H: 2 times in 2.']);
  expect(playEvidence(GROUP_2, [play('22', 'S', true), play('22', 'K', true, { primitive_type: 'letter-spotter', game_id: undefined })])).toBeNull();
  expect(playEvidence('SOMETHING-ELSE', seen)).toBeNull();
});

it('a play game\'s try takes the linked subskill, not the one guessed when it was saved', () => {
  expect(savedTries([play('22', 'K', true, { subskill_id: 'GUESSED' })])[0].about).toEqual(['letter:name:K', 'game:letter-names-keh', `skill:${GROUP_2}`]);
});
