import { beforeAll, expect, it } from 'vitest';
import { containsPhrase, keyAnswers } from '../../../../components/live-activity/spokenKey';
import { canvasSpokenKey } from '../../../../service/agent-kit/canvas/canvasSpoken';
import { CANVAS_LIBRARY } from '../../../../service/core/agent-canvas/library';
import { CANVAS_PILOT } from '../../../../service/core/agent-canvas/library/pilot';
import { canvasLesson } from '../../../../service/core/agent-canvas/canvasLesson';
import { libraryLesson } from '../../../../service/core/agent-canvas/agent-canvas';
import { findCanvas } from '../../../../service/core/agent-canvas/canvasCandidates';
import { canvasScene, LEARNER_FINDS_THIS, type CanvasChallenge } from './agentCanvasWorkspace';
import { TUTOR_HIDES } from './canvasTutorFacts';

type Row = { canvas: string; item: CanvasChallenge };
let problems: Row[] = [];
beforeAll(async () => {
  problems = (await Promise.all([...CANVAS_LIBRARY, ...CANVAS_PILOT].map(async (c): Promise<Row[]> => {
    const program = await c.load() as { ask: string; goal: string; problems: CanvasChallenge[] };
    return program.problems.map((p, i) => ({ canvas: c.id, item: { ...p, ask: p.ask ?? program.ask, goal: p.goal ?? program.goal, id: `${c.id}-${i}`, title: c.title, tutorHides: TUTOR_HIDES[c.id] } }));
  }))).flat();
});
const opening = ({ item }: Row) => canvasScene(item, { scene: item.scene, tries: [], solved: false }).facts!;
const of = (canvas: string) => problems.filter(p => p.canvas === canvas);

it('lists only canvases and facts that exist', () => {
  const gone: string[] = [];
  for (const [canvas, facts] of Object.entries(TUTOR_HIDES)) {
    if (!of(canvas).length) gone.push(canvas);
    for (const f of facts) if (!of(canvas).some(p => f in (p.item.scene as object))) gone.push(`${canvas}.${f}`);
  }
  expect(gone).toEqual([]);
});

it('hides what a preschooler is asked to work out, however the page words it', () => {
  expect(opening(of('more-fish')[0]).shownWork).not.toContain('4 orange fish');
  expect(opening(of('my-day-strip')[0]).shownWork).not.toContain('night sky;');
  expect(opening(of('count-the-chicks')[0]).shownWork).toContain(`"chicks":"${LEARNER_FINDS_THIS}"`);
  const book = opening(of('book-fox-and-hen')[0]).shownWork;
  expect(book).toContain(`"tagSays":"${LEARNER_FINDS_THIS}"`);
  expect(book).toContain('The fox is on a bed.'); // the pictures to choose from stay
});

it('tells the tutor a plain fact that only happens to equal the answer', () => {
  expect(opening(of('fill-the-truck')[0]).shownWork).toContain('"truckHoldsBags":6');
  expect(of('ten-and-some').map(opening).some(f => String(f.shownWork).includes('"numberCard":"no card"'))).toBe(true);
});

it('gives everything back once the problem is solved', () => {
  const { item } = of('more-fish')[0];
  expect(canvasScene(item, { scene: item.scene, tries: [], solved: true }).facts!.shownWork).toContain('4 orange fish');
});

it('never sends a title that says the answer', () => {
  expect(opening(of('read-short-a')[0])).not.toHaveProperty('name');
  expect(opening(of('more-fish')[0]).name).toBe('More Fish');
  const leaks = problems.filter(p => p.item.spoken && !p.item.spoken.open && !p.item.teach && opening(p).name
    && keyAnswers(canvasSpokenKey(p.item.spoken)).some(a => containsPhrase(String(opening(p).name), a)));
  expect(leaks.map(p => p.item.id)).toEqual([]);
});

it('keeps every fact inside the 500 characters the outcome observer accepts', () => {
  const long = problems.flatMap(p => Object.entries(opening(p)).filter(([, v]) => String(v).length > 500).map(([k]) => `${p.item.id} ${k}`));
  expect(long).toEqual([]);
});

it('hides them on every way a canvas opens: a lesson or play day, and the developer Canvas tab', async () => {
  const lesson = await libraryLesson(findCanvas('more-fish')!.entry, 'preschool');
  const saved = await findCanvas('more-fish')!.entry.load();
  const tab = canvasLesson(saved as never, { rebuild: true, id: 'more-fish' }); // what /api/lumina/canvas?name= serves
  for (const { challenges } of [lesson, tab])
    for (const item of challenges.flatMap(c => [c, ...(c.levers ?? []).map(l => l.item)]))
      expect(String(canvasScene(item, { scene: item.scene, tries: [], solved: false }).facts!.shownWork)).not.toMatch(/\d \w+ fish/);
});
