import { afterEach, describe, expect, it, vi } from 'vitest';
import { canvasPool, findCanvas, gradesFor, isPreschoolLesson, practiceCandidates, type CanvasOffer } from './canvasCandidates';
import { CANVAS_LIBRARY } from './library';
import { CANVAS_PILOT } from './library/pilot';
import { UNIVERSAL_CATALOG, applyCanvasPicks, withCanvasOffers } from '../../manifest/gemini-manifest';
import type { ExhibitManifest } from '../../../types';

vi.mock('./pilotVotes', async (orig) => ({ ...(await orig<typeof import('./pilotVotes')>()), heldCanvasIds: () => held }));
// Generated ids come from the model; only the schema's reply is faked, and code's own filters run for real.
const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock('../../geminiClient', () => ({ ai: { models: { generateContent } } }));
let held = new Set<string>();
afterEach(() => { held = new Set(); generateContent.mockReset(); });

describe('canvas pool', () => {
  it('offers pilot canvases only to the pilot student, never a held one or a promoted one', () => {
    expect(CANVAS_PILOT.length).toBeGreaterThan(0);
    const lib = canvasPool('2001');
    expect(lib.every(p => !p.pilot)).toBe(true);
    expect(lib.length).toBe(CANVAS_LIBRARY.length);
    const pilot = canvasPool('1004');
    expect(pilot.filter(p => p.pilot).length).toBe(CANVAS_PILOT.filter(c => !CANVAS_LIBRARY.some(l => l.id === c.id)).length);
    held = new Set([CANVAS_PILOT[0].id]);
    expect(canvasPool('1004').some(p => p.entry.id === CANVAS_PILOT[0].id)).toBe(false);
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

  it('offers up to four PK canvases for one objective, and K ones only where no PK one matched', async () => {
    tagPk();
    reply([kIds[0], ...pkIds], kIds);
    const out = await offered(true);
    expect(Object.keys(out).filter(id => out[id].includes('obj1'))).toEqual(pkIds.slice(0, 4));
    expect(Object.keys(out).filter(id => out[id].includes('obj2'))).toEqual(kIds.slice(0, 2));
    expect(generateContent.mock.calls[0][0].contents).toContain('preschool child');
  });

  it('with no PK canvas in the pool, and for a Pulse item, asks and caps as the other bands do', async () => {
    // Real PK canvases in the library are taken out of this pool by tagging; the K reply is what the model names.
    const real = CANVAS_LIBRARY.filter(c => c.grades.includes('PK'));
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
