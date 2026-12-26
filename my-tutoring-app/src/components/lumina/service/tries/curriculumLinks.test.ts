import { expect, it } from 'vitest';
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { CANVAS_LIBRARY } from '../core/agent-canvas/library';
import { CANVAS_PILOT } from '../core/agent-canvas/library/pilot';
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { aboutProblem, type Params } from './about';
import { isLinked, playEvidence, subskillsOf } from './curriculumLinks';
import { savedTries } from './savedTries';

const GROUP_2 = subskillsOf('letter:name:K')[0];
const play = (day: string, letter: string, right: boolean, over: Partial<PartTriesAttempt> = {}): PartTriesAttempt => ({ id: `${day}${letter}`, at: `2026-12-${day}T18:00:00Z`,
  primitive_type: 'agent-canvas', game_id: 'letter-names-keh', game: 'Letter Names', evidence: [],
  tries: [{ about: [`letter:name:${letter}`, 'game:letter-names-keh'], ask: 'name', letter, by: 'picked', right, ...(right ? {} : { picked: 'H' }) }], ...over });

it('every letter name, capital or small, and every letter sound belongs to exactly one subskill, and nothing else is linked', () => {
  const linked = (asks: string) => Array.from('abcdefghijklmnopqrstuvwxyz').map(l => {
    const [id, ...rest] = subskillsOf(`letter:${asks}:${l}`);
    expect(isLinked(id)).toBe(true);
    expect(rest).toEqual([]);
    expect(subskillsOf(`letter:${asks}:${l.toUpperCase()}`)).toEqual([id]);
    return id;
  });
  const names = new Set(linked('name')), sounds = new Set(linked('sound'));
  expect([names.size, sounds.size, new Set([...Array.from(names), ...Array.from(sounds)]).size]).toEqual([4, 4, 8]);
  expect(['letter:same:k', 'letter:name', 'letter:sound', 'sound:first', 'game:letter-names-keh', 'number:give:4'].flatMap(subskillsOf)).toEqual([]);
});

it('every play game that asks a letter\'s name or sound is linked', async () => {
  const asked = new Set<string>();
  for (const c of [...CANVAS_LIBRARY, ...CANVAS_PILOT].filter(x => PLAY_CANVASES[x.id])) {
    const { problems } = await c.load() as { problems: Array<{ params?: Params }> };
    for (const p of problems) for (const label of aboutProblem(c.id, p.params)) if (/^letter:(name|sound):/.test(label)) asked.add(label);
  }
  expect(Array.from(asked).filter(l => l.startsWith('letter:name:')).length).toBeGreaterThan(25);
  expect(Array.from(asked).filter(l => l.startsWith('letter:sound:')).length).toBeGreaterThan(20);
  expect(Array.from(asked).filter(l => subskillsOf(l).length !== 1)).toEqual([]);
}, 60_000);

it('a letter\'s sound and its name are kept apart', () => {
  const sound = (day: string, right: boolean) => play(day, 'k', right, { game_id: 'letter-sounds-keh', tries: [{ about: ['letter:sound:k', 'game:letter-sounds-keh'], ask: 'sound', letter: 'k', by: 'picked', right }] });
  const both = [sound('20', true), sound('21', true), sound('22', true), play('22', 'K', false)];
  const [soundsGroup2] = subskillsOf('letter:sound:k');
  expect(playEvidence(soundsGroup2, both)!.knows.map(c => c.text)).toEqual(['Knows the sound of k.']);
  expect(playEvidence(GROUP_2, both)!.knows).toEqual([]);
  expect(savedTries([both[0]])[0].about).toEqual(['letter:sound:k', 'game:letter-sounds-keh', `skill:${soundsGroup2}`]);
});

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
