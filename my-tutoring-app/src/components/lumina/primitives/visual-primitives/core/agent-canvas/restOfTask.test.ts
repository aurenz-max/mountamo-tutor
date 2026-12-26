import { readFileSync } from 'fs';
import { expect, it } from 'vitest';
import { canvasScene, restOfTask, type CanvasChallenge } from './agentCanvasWorkspace';

/** The canvases as they are served, with the scenes their own playthroughs reported. */
const problem = (id: string, ask: string): CanvasChallenge => {
  const find = (v: unknown): CanvasChallenge | null => {
    if (!v || typeof v !== 'object') return null;
    if ((v as CanvasChallenge).ask === ask && 'proofScene' in v) return v as CanvasChallenge;
    for (const x of Object.values(v)) { const hit = find(x); if (hit) return hit; }
    return null;
  };
  const hit = find(JSON.parse(readFileSync(`src/components/lumina/service/core/agent-canvas/library/pilot/${id}.json`, 'utf8')));
  if (!hit) throw new Error(`${id} no longer asks "${ask}"`);
  return hit;
};
const withNow = (item: CanvasChallenge, change: Record<string, unknown>) => ({ ...(item.scene as object), ...change });

const curtains = problem('open-the-curtains', 'Two curtains! Open them both.');
const oneOpen = withNow(curtains, { curtains: ['left curtain open', 'right curtain 0% open'], pullsSoFar: 1 });

it.each([
  ['one of two curtains', curtains, oneOpen, 'Now the other one!'],
  ['the other curtain first', curtains, withNow(curtains, { curtains: ['left curtain 40% open', 'right curtain open'] }), 'Now the other one!'],
  ['one of two cups', problem('fill-the-cup', 'Fill both cups to the top.'),
    { cups: ['the big cup is full to the top', 'the little cup is empty'], pouring: 'no' }, 'Now the other one!'],
])('two things, one done: %s', (_, item, now, line) => expect(restOfTask(item, now)).toBe(line));

const lunch = problem('lunch-for-friends', 'Lunch for three. Who eats what?');
const pack = problem('pack-for-grandma', 'Three things for Kitty: the apple, the ball and the hat!');
const bones = problem('bone-for-each-dog', 'Three dogs! One bone for each dog.');
it.each([
  ['a plate filled', lunch, withNow(lunch, { onThePlates: { cat: ['a fish'], bunny: [], dog: [] } })],
  ['two things packed', pack, withNow(pack, { inTheSuitcase: ['hat', 'apple'] })],
  ['a bone in one bowl', bones, withNow(bones, { bonesInEachBowl: [0, 1, 0] })],
])('more than two: %s', (_, item, now) => expect(restOfTask(item, now)).toBe("There's more to do!"));

it.each([
  ['nothing done yet', curtains, withNow(curtains, { curtains: ['left curtain 30% open', 'right curtain 0% open'], pullsSoFar: 1 })],
  ['only a wrong thing done', pack, withNow(pack, { inTheSuitcase: ['banana'] })],
  ['the food on the wrong plate', lunch, withNow(lunch, { onThePlates: { cat: ['a bone'], bunny: [], dog: [] } })],
  ['all of it done', curtains, curtains.proofScene],
  ['one big curtain', problem('open-the-curtains', 'A big curtain! Pull it all the way open.'), { curtains: ['curtain 50% open'], pullsSoFar: 1 }],
])('says nothing when no part is done, or no part is left: %s', (_, item, now) => expect(restOfTask(item, now)).toBeNull());

it('reaches the tutor for a preschooler only, and not once the task is solved', () => {
  const view = { scene: oneOpen, tries: [], solved: false };
  expect(canvasScene(curtains, { ...view, preschool: true }).facts!.restOfTask).toBe('Now the other one!');
  expect(canvasScene(curtains, view).facts).not.toHaveProperty('restOfTask');
  expect(canvasScene(curtains, { ...view, preschool: true, solved: true }).facts).not.toHaveProperty('restOfTask');
});

it('passes the child agent\'s line to the tutor on an open problem, says when the child has missed it, and drops it once solved', () => {
  const item: CanvasChallenge = { id: 'p1', title: 'Fish', ask: 'Feed the tank that has more fish.', goal: 'the orange tank', proof: [], miss: [], scene: {} };
  const facts = (view: Partial<Parameters<typeof canvasScene>[1]>) => canvasScene(item, { scene: {}, tries: [], solved: false, ...view }).facts!;
  expect(facts({}).afterAMiss).toBeUndefined();
  expect(facts({ afterAMiss: 'Count each tank.' })).toMatchObject({ afterAMiss: 'Count each tank.' });
  expect(facts({ afterAMiss: 'Count each tank.' }).missed).toBeUndefined();
  expect(facts({ afterAMiss: 'Count each tank.', missed: true }).missed).toBe('yes');
  expect(facts({ afterAMiss: 'Count each tank.', missed: true, solved: true }).afterAMiss).toBeUndefined();
});
