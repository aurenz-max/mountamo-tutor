import { afterEach, describe, expect, it, vi } from 'vitest';
import { PRESCHOOL_LESSON, canvasPool, canvasesMatchedFor, findCanvas, gradeBelow, gradesFor, isPreschoolLesson, practiceCandidates, preschoolRun, type CanvasOffer } from './canvasCandidates';
import { CANVAS_LIBRARY } from './library';
import { CANVAS_PILOT } from './library/pilot';
import heldList from './awaitingJudge.json';
import { UNIVERSAL_CATALOG, applyCanvasPicks, withCanvasOffers } from '../../manifest/generate-manifest';
import { flattenManifestToLayout } from '../../manifest/flattenManifest';
import type { ExhibitManifest } from '../../../types';

const awaitingJudge: string[] = heldList; // typed here, because an empty list in JSON has no element type

vi.mock('./pilotVotes', async (orig) => ({ ...(await orig<typeof import('./pilotVotes')>()), heldCanvasIds: () => held }));
// Generated ids come from the model; only the schema's reply is faked, and code's own filters run for real.
const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock('../../aiClient', () => ({ ai: { models: { generateContent } } }));
let held = new Set<string>();
afterEach(() => { held = new Set(); generateContent.mockReset(); });

describe('canvas pool', () => {
  it('offers every unvoted canvas to every child, never a held or promoted one', () => {
    expect(CANVAS_PILOT.length).toBeGreaterThan(0);
    const unvoted = CANVAS_PILOT.filter(c => !CANVAS_LIBRARY.some(l => l.id === c.id) && !awaitingJudge.includes(c.id)).length;
    for (const who of ['2001', null, '1004']) expect(canvasPool(who).filter(p => p.pilot).length).toBe(unvoted);
    expect(canvasPool('2001').filter(p => !p.pilot).length).toBe(CANVAS_LIBRARY.length);
    for (const id of awaitingJudge) {
      expect(CANVAS_PILOT.some(c => c.id === id), id).toBe(true);
      expect(canvasPool('2001').some(p => p.entry.id === id), id).toBe(false);
    }
    held = new Set([CANVAS_PILOT[0].id]);
    expect(canvasPool('2001').some(p => p.entry.id === CANVAS_PILOT[0].id)).toBe(false);
  });

  it('names the grade below an objective, none below preschool', () => {
    expect(gradeBelow(['K'])).toEqual(['PK']);
    expect(gradeBelow(['1'])).toEqual(['K']);
    expect(gradeBelow(['4'])).toEqual(['3']);
    expect(gradeBelow(['1', '2', '3', '4', '5'])).toEqual(['K']);
    expect(gradeBelow(['PK', 'K'])).toEqual([]);
    expect(gradeBelow(null)).toEqual([]);
  });

  it('reads grades from the objective first, then the lesson band', () => {
    expect(gradesFor('K')).toEqual(['K']);
    expect(gradesFor('Grade 04')).toEqual(['4']);
    expect(gradesFor(undefined, 'middle-school')).toEqual(['6', '7', '8']);
    expect(gradesFor(undefined, 'undergraduate')).toBeNull();
    for (const g of ['PK', 'Pre-K', 'preschool']) expect(gradesFor(g)).toEqual(['PK', 'K']);
    expect(gradesFor(undefined, 'toddler')).toEqual(['PK', 'K']);
    expect(gradesFor(undefined, 'kindergarten')).toEqual(['K']);
  });
});

describe('preschool lessons', () => {
  const K = CANVAS_LIBRARY.filter(c => c.grades.includes('K') && !c.grades.includes('PK')).slice(0, 8);
  const ids = K.map(c => c.id), pkIds = ids.slice(0, 5), kIds = ids.slice(5);
  const before = K.map(c => c.grades);
  const tagPk = () => { for (const c of K.slice(0, 5)) c.grades = ['PK', 'K']; };
  afterEach(() => { K.forEach((c, i) => { c.grades = before[i]; }); });
  const objectives = [{ id: 'obj1', text: 'Count up to 3' }, { id: 'obj2', text: 'Give one to each' }];
  const reply = (...lists: string[][]) => generateContent.mockResolvedValue({ text: JSON.stringify({ matches: lists.map((canvases, i) => ({ objective: i + 1, canvases })) }) });
  const offered = async (several: boolean, gradeLevel = 'preschool') =>
    Object.fromEntries((await practiceCandidates({ topic: 't', gradeLevel, objectives, several })).canvases.map(o => [o.entry.id, o.objectiveIds]));

  it('offers several PK canvases for one objective, K ones only where no PK one matched, every objective before a second', async () => {
    tagPk();
    reply([kIds[0], ...pkIds], kIds);
    const out = await offered(true);
    expect(Object.keys(out).filter(id => out[id].includes('obj1'))).toEqual(pkIds.slice(0, 2));
    expect(Object.keys(out).filter(id => out[id].includes('obj2'))).toEqual(kIds.slice(0, 1));
    expect(generateContent.mock.calls[0][0].contents).toContain('preschool child');
  });

  describe('topic matches', () => {
    const topical = async (canvases: string[], topic: string[], gradeLevel = 'preschool', several = true) => {
      generateContent.mockResolvedValue({ text: JSON.stringify({ matches: [{ objective: 1, canvases }], topic }) });
      return (await practiceCandidates({ topic: 't', gradeLevel, objectives, several })).canvases;
    };
    it('follow the skill matches, and only as PK canvases of the pool', async () => {
      tagPk();
      const out = await topical([pkIds[1]], [pkIds[0], pkIds[1], kIds[0], 'not-a-canvas']);
      expect(out.map(o => [o.entry.id, !!o.topicOnly])).toEqual([[pkIds[1], false], [pkIds[0], true]]);
      expect(out[1].objectiveIds).toEqual([]);
    });
    it('are neither asked for nor offered in another band or a Pulse item', async () => {
      tagPk();
      for (const [grade, several] of [['kindergarten', true], ['elementary', true], ['preschool', false]] as const) {
        expect((await topical([], [pkIds[0]], grade, several))).toEqual([]);
        const call = generateContent.mock.calls.at(-1)![0];
        expect(call.config.responseSchema.properties.topic).toBeUndefined();
      }
    });
    it('are cut where the lesson would run past its problem total', () => {
      const c = (id: string, problems: number) => ({ entry: { id, problems } });
      const run = (...ns: number[]) => preschoolRun(ns.map((n, i) => c(`${i}`, n))).map(o => Math.min(PRESCHOOL_LESSON.perCanvas, o.entry.problems));
      expect(run(5, 5, 4, 4)).toEqual([4, 4, 4]);
      expect(run(3, 3, 3, 3, 3)).toEqual([3, 3, 3, 3]);
      expect(run(4, 3, 4, 4, 1)).toEqual([4, 3, 4, 1]);
    });
    it('are marked so no objective is credited, and the skill matches are not', () => {
      const offers: CanvasOffer[] = [{ entry: K[0], pilot: false, objectiveIds: ['obj1'] }, { entry: K[1], pilot: false, objectiveIds: [], topicOnly: true }];
      const manifest = { topic: 't', gradeLevel: 'preschool', objectiveBlocks: [{ objectiveId: 'obj1', components: [0, 1].map(i => ({ componentId: `canvas:${K[i].id}`, instanceId: `${i}`, title: 't', intent: 'i' })) }] } as unknown as ExhibitManifest;
      applyCanvasPicks(manifest, null, offers);
      const [skill, topic] = flattenManifestToLayout(manifest, [{ id: 'obj1', text: 'Count', verb: 'do', subskillId: 'S1', skillId: 'K1', evidence: { act: 'x' } as never }]);
      expect(skill.config).toMatchObject({ subskillId: 'S1', skillId: 'K1', maxProblems: 4, evidence: { act: 'x' } });
      expect(topic.config).toMatchObject({ maxProblems: 4, ownSkill: { title: K[1].title, skill: K[1].summary, subject: K[1].subject } });
      for (const key of ['subskillId', 'skillId', 'evidence']) expect(topic.config).not.toHaveProperty(key);
    });
  });

  it('with no PK canvas in the pool, and for a Pulse item, asks and caps as the other bands do', async () => {
    // Every PK canvas, voted or not, is taken out of this pool by tagging; the K reply is what the model names.
    const real = [...CANVAS_LIBRARY, ...CANVAS_PILOT].filter(c => c.grades.includes('PK'));
    const was = real.map(c => c.grades);
    real.forEach(c => { c.grades = ['K']; });
    reply(kIds, []);
    expect(Object.keys(await offered(true))).toEqual(kIds.slice(0, 2));
    real.forEach((c, i) => { c.grades = was[i]; });
    tagPk();
    reply(pkIds, []);
    expect(Object.keys(await offered(false))).toEqual(pkIds.slice(0, 2));
    for (const [call] of generateContent.mock.calls) expect(call.contents).toContain('Most objectives match none');
  });

  it('keeps PK-only canvases out of kindergarten, and a Grade K objective out of the preschool offer', async () => {
    for (const c of K.slice(0, 5)) c.grades = ['PK'];
    reply([...pkIds, ...kIds], []);
    expect(Object.keys(await offered(true, 'kindergarten'))).toEqual(kIds.slice(0, 2));
    expect(isPreschoolLesson('preschool', [{}, {}])).toBe(true);
    expect(isPreschoolLesson('preschool', [{ grade: 'K' }])).toBe(false);
    expect(isPreschoolLesson('kindergarten', [{}])).toBe(false);
  });

  it('describes a PK canvas for any phase in a preschool lesson only', () => {
    tagPk();
    const offers: CanvasOffer[] = [K[0], K[5]].map(entry => ({ entry, pilot: false, objectiveIds: ['obj1'] }));
    const line = (preschool: boolean, id: string) => withCanvasOffers(UNIVERSAL_CATALOG, offers, objectives, preschool).find(c => c.id === `canvas:${id}`)!;
    expect(line(true, K[0].id).constraints).toContain('Any phase');
    expect(line(true, K[0].id).constraints).not.toContain('at most one canvas per objective');
    expect(line(true, K[5].id).constraints).toContain('at most one canvas per objective');
    expect(line(false, K[0].id).constraints).toContain('at most one canvas per objective');
  });

  it('places several canvases in one objective', () => {
    const manifest = { objectiveBlocks: [{ objectiveId: 'obj1', components: pkIds.slice(0, 3).map(id => ({ componentId: `canvas:${id}`, instanceId: id, title: 't', intent: 'i' })) }] } as unknown as ExhibitManifest;
    expect(applyCanvasPicks(manifest)).toEqual(pkIds.slice(0, 3));
    expect(manifest.objectiveBlocks![0].components.every(c => c.componentId === 'agent-canvas')).toBe(true);
  });
});

describe('a lesson finds canvases beyond its own grade and the voted ones', () => {
  const objectives = [{ id: 'obj1', text: 'Compare weights using a balance scale' }];
  // Answer from every chunk call: the model names whichever of these ids its chunk lists.
  const nameFromChunk = (ids: string[]) => generateContent.mockImplementation(async ({ contents }: { contents: string }) =>
    ({ text: JSON.stringify({ matches: [{ objective: 1, canvases: ids.filter(id => contents.includes(`- ${id} (`)) }] }) }));
  const offered = async () => (await practiceCandidates({ topic: 'weight', gradeLevel: 'kindergarten', objectives, several: true })).canvases.map(o => o.entry.id);
  const pkPilot = CANVAS_PILOT.filter(c => c.grades.join() === 'PK' && !CANVAS_LIBRARY.some(l => l.id === c.id));
  const kVoted = CANVAS_LIBRARY.filter(c => c.grades.includes('K'));
  const kPilot = CANVAS_PILOT.filter(c => c.grades.includes('K') && !CANVAS_LIBRARY.some(l => l.id === c.id));

  it('gives a kindergarten objective a preschool canvas when no kindergarten one does its skill', async () => {
    nameFromChunk([pkPilot[0].id]);
    expect(await offered()).toEqual([pkPilot[0].id]);
    expect(generateContent.mock.calls[0][0].contents).toContain('(grade K)');
    expect(generateContent.mock.calls[0][0].contents).toContain('grade below');
  });

  it('prefers its own grade whatever the model listed first; a vote only breaks a tie', async () => {
    nameFromChunk([pkPilot[0].id, kPilot[0].id, kVoted[0].id]);
    const out = await offered();
    expect(out.sort()).toEqual([kVoted[0].id, kPilot[0].id].sort());
  });

  it('remembers what it matched, for the tutor picking a piece', async () => {
    nameFromChunk([pkPilot[0].id]);
    await offered();
    expect(canvasesMatchedFor(objectives[0].text, 'kindergarten')?.map(c => c.id)).toEqual([pkPilot[0].id]);
    expect(canvasesMatchedFor('Something never asked', 'kindergarten')).toBeNull();
  });

  it('asks once more about grade-below canvases, drops only a plain no, and keeps them all when that call fails', async () => {
    const answer = (verdict: boolean | 'fail') => generateContent.mockImplementation(async ({ contents }: { contents: string }) => {
      if (contents.startsWith('Each objective below has canvases made for a younger child')) {
        if (verdict === 'fail') throw new Error('down');
        return { text: JSON.stringify({ verdicts: [{ objective: 1, canvas: pkPilot[0].id, same: verdict }] }) };
      }
      return { text: JSON.stringify({ matches: [{ objective: 1, canvases: [pkPilot[0].id, pkPilot[1].id].filter(id => contents.includes(`- ${id} (`)) }] }) };
    });
    answer(false);
    expect(await offered()).toEqual([pkPilot[1].id]);
    const check = generateContent.mock.calls.map(([c]) => c.contents as string).filter(c => c.startsWith('Each objective below'));
    expect(check).toHaveLength(1);
    expect(check[0]).toContain(`- ${pkPilot[0].id} (`);
    answer(true);
    expect((await offered()).sort()).toEqual([pkPilot[0].id, pkPilot[1].id].sort());
    answer('fail');
    expect((await offered()).sort()).toEqual([pkPilot[0].id, pkPilot[1].id].sort());
  });

  it('asks nothing more when its own grade matched', async () => {
    nameFromChunk([kVoted[0].id, pkPilot[0].id]);
    expect(await offered()).toEqual([kVoted[0].id]);
    expect(generateContent.mock.calls.some(([c]) => (c.contents as string).startsWith('Each objective below'))).toBe(false);
  });

  it('matches a big pool in parallel chunks and keeps the answers of the calls that came back', async () => {
    let calls = 0;
    generateContent.mockImplementation(async ({ contents }: { contents: string }) => {
      calls += 1;
      if (calls === 1) throw new Error('down');
      return { text: JSON.stringify({ matches: [{ objective: 1, canvases: [pkPilot[0].id].filter(id => contents.includes(`- ${id} (`)) }] }) };
    });
    const out = await offered();
    expect(generateContent.mock.calls.length).toBeGreaterThan(2);
    for (const [call] of generateContent.mock.calls) expect(call.contents.split('\n').filter((l: string) => l.startsWith('- ')).length).toBeLessThanOrEqual(60);
    // The failed first call held the voted canvases; the preschool canvas sits in a later chunk.
    expect(out).toEqual([pkPilot[0].id]);
  });
});

describe('canvas entries in the manifest', () => {
  const entry = CANVAS_PILOT[0];
  const offers: CanvasOffer[] = [{ entry, pilot: true, objectiveIds: ['obj2'] }];

  it('replaces the generic host with one entry per offered canvas, and shows no canvas without offers', () => {
    const none = withCanvasOffers(UNIVERSAL_CATALOG, []);
    expect(none.some(c => c.id === 'agent-canvas' || c.id.startsWith('canvas:'))).toBe(false);
    // practice-studio left the manifest (USER 2026-12-09): never shown, with or without canvases.
    expect(none.some(c => c.id === 'practice-studio')).toBe(false);
    const shown = withCanvasOffers(UNIVERSAL_CATALOG, offers, [{ id: 'obj1' }, { id: 'obj2' }]);
    const line = shown.find(c => c.id === `canvas:${entry.id}`);
    expect(line?.description).toContain(entry.summary);
    expect(line?.description).toContain(`models ${entry.mechanism}`);
    expect(line?.description).toContain('Matched to objective 2.');
    expect(shown.some(c => c.id === 'agent-canvas')).toBe(false);
    expect(shown.some(c => c.id === 'practice-studio')).toBe(false);
  });

  it('maps a canvas pick back to the host with its id, and the pilot student with a pilot canvas', () => {
    const manifest = { objectiveBlocks: [{ objectiveId: 'obj1', components: [
      { componentId: `canvas:${entry.id}`, instanceId: 'a', title: 't', intent: 'i', config: { difficulty: 'easy' } },
      { componentId: 'canvas:not-a-canvas', instanceId: 'b', title: 't', intent: 'i' },
      { componentId: 'practice-studio', instanceId: 'c', title: 't', intent: 'i' },
    ] }] } as unknown as ExhibitManifest;
    expect(applyCanvasPicks(manifest, '1004')).toEqual([entry.id]);
    const [a, b, c] = manifest.objectiveBlocks![0].components;
    expect(a.componentId).toBe('agent-canvas');
    expect(a.config).toMatchObject({ difficulty: 'easy', canvasId: entry.id, pilotStudentId: '1004' });
    expect(b.componentId).toBe('agent-canvas');
    expect(b.config?.canvasId).toBeUndefined();
    expect(c.componentId).toBe('practice-studio');
    expect(findCanvas(entry.id)?.pilot).toBe(true);
  });
});
