import { expect, it } from 'vitest';
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { CANVAS_LIBRARY } from '../core/agent-canvas/library';
import { CANVAS_PILOT } from '../core/agent-canvas/library/pilot';
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { aboutProblem, type Params } from './about';
import published from '../../../../../qa/curriculum-coverage/k-subskills.json';
import { isLinked, subskillsFor, subskillsOf } from './curriculumLinks';
import { GAME_LINKS, UNLINKED } from './gameLinks';
import { playEvidence } from './playEvidence';
import { savedTries } from './savedTries';

const GROUP_2 = subskillsOf('letter:name:K')[0];
const play = (day: string, letter: string, right: boolean, over: Partial<PartTriesAttempt> = {}): PartTriesAttempt => ({ id: `${day}${letter}`, at: `2026-12-${day}T18:00:00Z`,
  primitive_type: 'agent-canvas', game_id: 'letter-names-keh', game: 'Letter Names', evidence: [],
  tries: [{ about: [`letter:name:${letter}`, 'game:letter-names-keh'], ask: 'name', letter, by: 'picked', right, ...(right ? {} : { picked: 'H' }) }], ...over });

it('every letter name, capital or small, and every letter sound belongs to exactly one subskill', () => {
  const linked = (asks: string) => Array.from('abcdefghijklmnopqrstuvwxyz').map(l => {
    const [id, ...rest] = subskillsOf(`letter:${asks}:${l}`);
    expect(isLinked(id)).toBe(true);
    expect(rest).toEqual([]);
    expect(subskillsOf(`letter:${asks}:${l.toUpperCase()}`)).toEqual([id]);
    return id;
  });
  const names = new Set(linked('name')), sounds = new Set(linked('sound'));
  expect([names.size, sounds.size, new Set([...Array.from(names), ...Array.from(sounds)]).size]).toEqual([4, 4, 8]);
  expect(['letter:same:k', 'letter:name', 'letter:sound', 'word:read', 'word:read:the', 'word:read:at', 'number:give', 'number:how-many:0', 'number:quick-look:3', 'game:letter-names-keh'].flatMap(subskillsOf)).toEqual([]);
});

it('every play game is linked to live subskills, or listed with the reason it is not', async () => {
  const lost: string[] = [], both: string[] = [], unknown = new Set<string>(), linked = new Set<string>();
  for (const c of [...CANVAS_LIBRARY, ...CANVAS_PILOT].filter(x => PLAY_CANVASES[x.id])) {
    const { problems } = await c.load() as { problems: Array<{ params?: Params }> };
    const found = problems.flatMap(p => subskillsFor(aboutProblem(c.id, p.params)));
    if (!found.length && !UNLINKED[c.id]) lost.push(c.id);
    if (found.length && UNLINKED[c.id]) both.push(c.id);
    for (const id of found) { linked.add(id); if (!(id in published) || !isLinked(id)) unknown.add(id); }
  }
  expect({ lost, both, unknown: Array.from(unknown) }).toEqual({ lost: [], both: [], unknown: [] });
  expect(Object.keys({ ...GAME_LINKS, ...UNLINKED }).filter(id => !PLAY_CANVASES[id])).toEqual([]);
  expect(linked.size).toBeGreaterThan(90);
}, 60_000);

it('a problem is linked by its number, letter or word, and a game linked as a whole only there', () => {
  const at = (id: string, p: Params) => subskillsFor(aboutProblem(id, p));
  expect(at('fuel-the-rocket', { want: 5 })).toEqual(['COUNT001-02-D']);
  expect(at('in-the-tent', { first: 2, then: 1 })).toEqual(['OPS001-01-A']);
  expect(at('in-the-tent', { first: 3, then: -1 })).toEqual(['OPS001-02-A']);
  expect(at('birthday-candles', { age: 4 })).toEqual(['COUNT001-01-A', 'COUNT001-02-D']);
  expect(published[at('trace-curves', { letters: ['u'] })[0] as keyof typeof published]).toMatch(/Letter Formation Group 3/);
  expect(published[at('read-short-a', { text: 'cat', pics: [] })[0] as keyof typeof published]).toMatch(/Decode CVC words with Short 'a'/);
  // "can" is known by sight in this game, not sounded out.
  expect(at('sight-words-can-we-like', { text: 'can', pics: [] })).toEqual(['LA001-03-E']);
});

it('a letter\'s sound and its name are kept apart', () => {
  const sound = (day: string, right: boolean) => play(day, 'k', right, { game_id: 'letter-sounds-keh', tries: [{ about: ['letter:sound:k', 'game:letter-sounds-keh'], ask: 'sound', letter: 'k', by: 'picked', right }] });
  const both = [sound('20', true), sound('21', true), sound('22', true), play('22', 'K', false)];
  const [soundsGroup2] = subskillsOf('letter:sound:k');
  expect(playEvidence(soundsGroup2, both)).toEqual(['Knows the sound of k.']);
  expect(playEvidence(GROUP_2, both).join()).not.toMatch(/^Names|sound/);
  expect(savedTries([both[0]])[0].about).toEqual(['letter:sound:k', 'game:letter-sounds-keh', `skill:${soundsGroup2}`]);
});

it('play says what it saw of a subskill\'s letters, by the two-day rule, and leaves lessons out', () => {
  const seen = [play('20', 'K', true), play('21', 'K', true), play('22', 'K', true), play('21', 'E', false), play('22', 'E', false), play('22', 'S', true)];
  expect(playEvidence(GROUP_2, seen)).toEqual(['Names the capital K.', 'Mixes up the capital E with H: 2 times in 2.']);
  expect(playEvidence(GROUP_2, [play('22', 'S', true), play('22', 'K', true, { primitive_type: 'letter-spotter', game_id: undefined })])).toEqual([]);
  expect(playEvidence('SOMETHING-ELSE', seen)).toEqual([]);
});

it('a play game\'s try takes the linked subskill, not the one guessed when it was saved', () => {
  expect(savedTries([play('22', 'K', true, { subskill_id: 'GUESSED' })])[0].about).toEqual(['letter:name:K', 'game:letter-names-keh', `skill:${GROUP_2}`]);
});

it('any other subskill says how each game went, and does not count a first try it did not see', () => {
  const give = (day: string, tries: PartTriesAttempt['tries'], game = 'Fuel the Rocket', game_id = 'fuel-the-rocket') => play(day, 'x', true, { game, game_id, tries });
  const t = (right: boolean, over = {}) => ({ about: ['number:give:3', 'game:fuel-the-rocket'], by: 'picked', right, needed: 3, moves: 3, ...over });
  const seen = [give('20', [t(true), t(false)]), give('22', [t(true), t(true, { moves: 9 }), t(false, { helped: true })]), give('21', [t(true, { moves: 9 })], 'Digger Scoops', 'digger-scoops')];
  expect(playEvidence('COUNT001-02-D', seen)).toEqual(['Fuel the Rocket: 2 of 3 right first time, last played Dec 22.', 'Digger Scoops: 1 finished, first try not known, last played Dec 21.']);
  expect(playEvidence('COUNT001-02-A', seen)).toEqual([]);
});
