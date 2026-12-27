import { expect, it } from 'vitest';
import { decideSpokenWay, spokenWayQuestions } from './observeSpokenWay';
import { validSpokenWayRequest, WAY_GATE, type SpokenWayRequest } from '../../components/live-activity/runtime/spokenWayContract';

const input: SpokenWayRequest = { scope: { sessionEpoch: 's', instanceId: 'frame', itemId: 'b2~how' },
  task: 'How did you know there were seven eggs?', learner: 'five and two more',
  ways: [{ id: 'five_and_more', pattern: 'Sees a full row of five and some more.' }, { id: 'counted_each', pattern: 'Counts each egg one at a time.' }] };
const choice = (p: Record<string, number>) => ({ type: 'choice', confidence: .5, probabilities: p, choice: Object.entries(p).sort((a, b) => b[1] - a[1])[0][0] });
const noul = (p: number) => ({ type: 'noul', noul: p });
const which = (p: Partial<Record<string, number>>) => choice({ five_and_more: 0, counted_each: 0, other_way: 0, no_way: 0, ...p } as Record<string, number>);

it('asks one Choice over the item\'s ways and one Noul per way', () => {
  const q = spokenWayQuestions(input) as any;
  expect(Object.keys(q)).toEqual(['which', 'fits_five_and_more', 'fits_counted_each']);
  expect(Object.keys(q.which.criteria)).toEqual(['five_and_more', 'counted_each', 'other_way', 'no_way']);
});

it.each([
  ['a way both judgments agree on is named', { five_and_more: .9 }, .9, .2, 'five_and_more', 'named'],
  ['list order breaks an overlap', { counted_each: .6, five_and_more: .35 }, .8, .9, 'five_and_more', 'named'],
  ['the answer said again names nothing', { no_way: .95 }, .05, .05, null, 'no_way'],
  ['the Choice alone is not enough', { five_and_more: .75, no_way: .25 }, .5, .1, null, 'below_gate'],
])('%s', (_, w, five, each, way, reason) => {
  const d = decideSpokenWay(input, { which: which(w), fits_five_and_more: noul(five as number), fits_counted_each: noul(each as number) }, 10);
  expect(d).toMatchObject({ accepted: true, way, reason });
  if (way) expect(d.p).toBeGreaterThanOrEqual(WAY_GATE);
});

it('abstains on a malformed answer set and validates the wire request', () => {
  expect(decideSpokenWay(input, {}, 1)).toMatchObject({ accepted: false, way: null, reason: 'invalid' });
  expect(validSpokenWayRequest(input)).toBe(true);
  expect(validSpokenWayRequest({ ...input, ways: [] })).toBe(false);
  expect(validSpokenWayRequest({ ...input, ways: [{ id: 'no_way', pattern: 'x' }] })).toBe(false);
  expect(validSpokenWayRequest({ ...input, learner: ' ' })).toBe(false);
});
