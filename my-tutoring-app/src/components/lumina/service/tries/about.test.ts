import { expect, it } from 'vitest';
import { CANVAS_LIBRARY } from '../core/agent-canvas/library';
import { CANVAS_PILOT } from '../core/agent-canvas/library/pilot';
import { PLAY_CANVASES } from '../manifest/preschool-play/playCanvases';
import { ABOUT_GROUPS, aboutGame, aboutProblem, choicesIn, type Params } from './about';

/** Games of these strands that ask nothing of a number, letter, word or sound. */
const NONE = new Set(['same-fish', 'same-sign', 'soft-voice-big-voice']);

it('labels every problem of every number, letter and sound game, in a known group', async () => {
  const seen = new Set<string>(), bare: string[] = [];
  for (const c of [...CANVAS_LIBRARY, ...CANVAS_PILOT]) {
    const strand = PLAY_CANVASES[c.id]?.strand;
    if (!strand || !['Number', 'Letters', 'Sounds'].includes(strand) && !/^(trace-(?!the)|letter-trails|number-roads)/.test(c.id)) continue;
    const { problems } = await c.load() as { problems: Array<{ params?: Params; teach?: unknown }> };
    for (const [i, p] of Array.from(problems.entries())) {
      const about = aboutProblem(c.id, p.params);
      expect(about.at(-1)).toBe(`game:${c.id}`);
      for (const id of about.slice(0, -1)) {
        const group = id.split(':').slice(0, 2).join(':');
        expect(Object.keys(ABOUT_GROUPS), `${c.id} ${i + 1}`).toContain(group);
        expect(id, `${c.id} ${i + 1}`).toMatch(/^[a-z]+:[a-z-]+(:([a-zA-Z]+|\d+))?$/);
        seen.add(group);
      }
      if (about.length === 1 && !NONE.has(c.id)) bare.push(`${c.id} ${i + 1}`);
    }
  }
  expect(bare).toEqual([]);
  expect(Object.keys(ABOUT_GROUPS).filter(g => !seen.has(g))).toEqual([]);
}, 60_000);

it('reads the number, letter or word out of a problem', () => {
  const t = (id: string, p: Params) => aboutProblem(id, p).slice(0, -1);
  expect(t('fuel-the-rocket', { want: 5, in: 2, balls: 6 })).toEqual(['number:give:5']);
  expect(t('in-the-tent', { first: 3, then: -1 })).toEqual(['number:take:2']);
  expect(t('number-doors', { doors: [3, 4], knock: 4, friends: 4 })).toEqual(['number:numeral:4', 'number:how-many:4']);
  expect(t('number-train', { order: [5, 4, 3], gaps: [1, 2] })).toEqual(['number:order:4', 'number:order:3']);
  expect(t('all-gone', { counts: [2, 0], want: 0 })).toEqual(['number:how-many:0']);
  expect(t('say-the-sounds-satip', { mode: 'say', ask: 'sound', target: 'p', shells: ['p', 't'] })).toEqual(['letter:sound:p']);
  expect(t('say-the-sounds-satip', { mode: 'say', ask: 'sound', target: 'p', shells: ['p', 't'], told: true })).toEqual(['letter:same:p']);
  expect(t('last-sound', { mode: 'say', ask: 'sound', target: 's', of: { word: 'bus', at: 'last' }, shells: ['b', 's'] })).toEqual(['sound:last']);
  expect(t('read-short-a', { text: 'cat', pics: [] })).toEqual(['word:read:cat']);
  expect(t('read-one-sentence', { text: 'I can run.', pics: [] })).toEqual(['sentence:read']);
  // A game it does not know, or a problem with no values, keeps its game and nothing made up.
  expect(aboutProblem('paint-pots', { want: 3 })).toEqual(['game:paint-pots']);
  expect(aboutProblem('fuel-the-rocket', {})).toEqual(['game:fuel-the-rocket']);
});

it('an older record of a game gets only what all its problems share', () => {
  expect(aboutGame('fuel-the-rocket', [{ params: { want: 2 } }, { params: { want: 4 } }])).toEqual(['number:give', 'game:fuel-the-rocket']);
  expect(aboutGame('in-the-tent', [{ params: { first: 1, then: 1 } }, { params: { first: 3, then: -1 } }])).toEqual(['game:in-the-tent']);
});

it('counts the choices of a problem', () => {
  expect(choicesIn({ shells: ['p', 't', 's'] })).toBe(3);
  expect(choicesIn({ want: 5, balls: 6 })).toBeUndefined();
});
