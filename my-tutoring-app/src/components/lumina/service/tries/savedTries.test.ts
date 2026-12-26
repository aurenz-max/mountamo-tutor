import { expect, it } from 'vitest';
import type { PartTriesAttempt } from '@/lib/studentAnalyticsAPI';
import { savedTries, type CanvasProblems } from './savedTries';

const attempt = (over: Partial<PartTriesAttempt>): PartTriesAttempt => ({ id: 'a1', at: '2026-12-22T18:00:00Z', tries: [], evidence: [], ...over });
const canvas: CanvasProblems = id => (id === 'fuel-the-rocket' ? [{ ask: 'Two fuel balls, please.', params: { want: 2 } }, { ask: 'Four fuel balls, please.', params: { want: 4 } }] : undefined);

it('a saved try keeps what the game recorded, and says when the first pick was not seen', () => {
  const about = ['number:give:4', 'game:fuel-the-rocket'];
  const rows = savedTries([attempt({ game: 'Fuel the Rocket', subskill_id: 'PK-1', tries: [
    { about, asked: 'Four fuel balls, please.', by: 'picked', right: true, moves: 4, needed: 4, seconds: 9 },
    { about, asked: 'Four fuel balls, please.', by: 'picked', right: true, moves: 7, needed: 4 },
    { about, asked: 'Four fuel balls, please.', by: 'picked', right: false, gave: 'in tank: three', helped: true },
    { about, asked: 'How many?', by: 'picked', right: true, told: true, outOf: 3, moves: 7, needed: 1 }] })]);
  expect(rows[0]).toEqual({ at: '2026-12-22T18:00:00Z', attempt: 'a1', game: 'Fuel the Rocket', about: [...about, 'skill:PK-1'], asked: 'Four fuel balls, please.', right: 'yes', how: 'picked', helped: false, seconds: 9 });
  expect(rows.map(r => [r.right, r.gave, r.helped, r.outOf])).toEqual([['yes', undefined, false, undefined], ['in the end', undefined, false, undefined], ['no', 'in tank: three', true, undefined], ['yes', undefined, false, 3]]);
});

it('a letter or word saved before labels gets the label it stands for', () => {
  const rows = savedTries([attempt({ game_id: 'letter-hunt', tries: [{ ask: 'name', letter: 'b', by: 'picked', right: false, picked: 'd' }, { ask: 'spell', word: 'cat', by: 'picked', right: true }] })]);
  expect(rows.map(r => [r.about, r.right, r.gave])).toEqual([[['letter:name:b', 'game:letter-hunt'], 'no', 'd'], [['word:build:cat', 'game:letter-hunt'], 'yes', undefined]]);
});

it('an older record is labelled only as far as it is known', () => {
  const r = (over: object) => ({ item: '1', asked: 'Four fuel balls, please.', wanted: '', gave: 'the picture', by: 'picked' as const, right: true, ...over });
  const play = savedTries([attempt({ primitive_type: 'agent-canvas', game_id: 'fuel-the-rocket', responses: [r({}), r({ asked: 'A changed ask.', right: false })] })], canvas);
  expect(play.map(t => [t.about, t.right, t.gave])).toEqual([[['number:give:4', 'game:fuel-the-rocket', 'skill:COUNT001-02-D'], 'in the end', undefined], [['number:give', 'game:fuel-the-rocket'], 'no', undefined]]);
  const other = savedTries([attempt({ primitive_type: 'ten-frame', subskill_id: 'K-2', responses: [r({ asked: 'Show 7.', wanted: '7', gave: '6', right: false, helped: true })] })]);
  expect(other[0]).toMatchObject({ about: ['activity:ten-frame', 'skill:K-2'], asked: 'Show 7.', wanted: '7', gave: '6', right: 'no', helped: true });
  // A canvas that is gone keeps its name.
  expect(savedTries([attempt({ primitive_type: 'agent-canvas', game_id: 'gone', responses: [r({})] })], canvas)[0].about).toEqual(['game:gone']);
});
