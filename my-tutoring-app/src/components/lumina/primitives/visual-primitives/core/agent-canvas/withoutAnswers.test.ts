import { beforeAll, expect, it } from 'vitest';
import { CANVAS_LIBRARY } from '../../../../service/core/agent-canvas/library';
import { CANVAS_PILOT } from '../../../../service/core/agent-canvas/library/pilot';
import { canvasScene, LEARNER_FINDS_THIS, withoutAnswers, type CanvasChallenge } from './agentCanvasWorkspace';

type Row = { canvas: string; item: CanvasChallenge };
let problems: Row[] = [];
let orchard: CanvasChallenge;
beforeAll(async () => {
  problems = (await Promise.all([...CANVAS_LIBRARY, ...CANVAS_PILOT].map(async (c): Promise<Row[]> => {
    const program = await c.load() as { problems: CanvasChallenge[] };
    return program.problems.map((p, i) => ({ canvas: c.id, item: { ...p, id: `${c.id}-${i}`, title: c.title } }));
  }))).flat();
  orchard = problems.find(p => p.canvas === 'apple-orchard')!.item;
});

it('keeps the count the child must write from the tutor until it is written', () => {
  expect((orchard.scene as Record<string, unknown>).objectsOnMat).toBe(47);
  const open = canvasScene(orchard, { scene: orchard.scene, tries: [], solved: false }).facts!;
  expect(open.shownWork).not.toContain('47');
  expect(open.shownWork).toContain(LEARNER_FINDS_THIS);
  expect(canvasScene(orchard, { scene: orchard.scene, tries: [], solved: true }).facts!.shownWork).toContain('47');
});

it('still tells the tutor what the learner did', () => {
  const now = { ...(orchard.scene as object), objectsOnMat: 37, numberWritten: 46 };
  expect(withoutAnswers(orchard, now)).toMatchObject({ objectsOnMat: 37, numberWritten: 46 });
});

it('leaves a page with nothing to hide as it is', () => {
  const item = { ...orchard, ask: 'Put 47 apples in crates.' };
  expect(withoutAnswers(item, item.scene)).toEqual(item.scene);
  expect(withoutAnswers(orchard, 'a red ball')).toBe('a red ball');
});

it('keeps the word on a reading canvas and the letter on a naming canvas from the tutor', () => {
  for (const [canvas, fact] of [['read-short-a', 'tagSays'], ['letter-names-sat', 'onTheBoard']]) {
    const { item } = problems.find(p => p.canvas === canvas && fact in (p.item.scene as object))!;
    expect(withoutAnswers(item, item.scene)).toMatchObject({ [fact]: LEARNER_FINDS_THIS });
  }
});

it('leaves no canvas opening with its spoken answer unless the prompt says it', () => {
  const leaks: string[] = [];
  for (const { canvas, item } of problems) {
    const answer = item.spoken?.answer;
    if (typeof answer !== 'number' || answer <= 12) continue; // small numbers may be spelled out in the prompt
    if (new RegExp(`\\b${answer}\\b`).test(item.ask.replace(/,/g, ''))) continue;
    if (Object.values(withoutAnswers(item, item.scene) as object).some(v => Number(v) === answer)) leaks.push(canvas);
  }
  expect(leaks).toEqual([]);
});
