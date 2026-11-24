/**
 * Studio plans reach a lesson the way canvases do (USER 2026-11-23): the same flash-lite call matches them to
 * objectives, the curator sees each as a `plan:<id>` entry, and the pick becomes practice-studio filling that plan.
 */
import { describe, expect, it, vi } from 'vitest';

const generateContent = vi.hoisted(() => vi.fn());
vi.mock('../../geminiClient', () => ({ ai: { models: { generateContent } } }));

import { PLAN_PREFIX, practiceCandidates, type PlanOffer } from './canvasCandidates';
import { STUDIO_PLANS } from '../practice-studio/plans';
import { UNIVERSAL_CATALOG, applyCanvasPicks, withCanvasOffers } from '../../manifest/gemini-manifest';
import type { ExhibitManifest } from '../../../types';

const lever = STUDIO_PLANS.find(p => p.id === 'lever-lift')!;
const objectives = [{ id: 'obj1', text: 'Use a lever to lift a heavy load with a small force', grade: '4' }];
const reply = (json: unknown) => ({ text: JSON.stringify(json) });

describe('studio plans in the candidate call', () => {
  it('offers the plans of the lesson grade in the same call, and returns a matched plan apart from canvases', async () => {
    generateContent.mockReset().mockResolvedValue(reply({ matches: [{ objective: 1, canvases: [`${PLAN_PREFIX}lever-lift`] }] }));
    const found = await practiceCandidates({ topic: 'Levers', gradeLevel: 'elementary', objectives });
    expect(found.plans.map(p => [p.plan.id, p.objectiveIds])).toEqual([['lever-lift', ['obj1']]]);
    expect(found.canvases).toEqual([]);
    const req = generateContent.mock.calls[0][0] as { contents: string; config: { responseSchema: { properties: { matches: { items: { properties: { canvases: { items: { enum: string[] } } } } } } } } };
    expect(req.contents).toContain('Practice sessions:');
    expect(req.config.responseSchema.properties.matches.items.properties.canvases.items.enum).toContain(`${PLAN_PREFIX}lever-lift`);
  });

  it('never offers a plan for another grade, nor one the model did not name', async () => {
    generateContent.mockReset().mockResolvedValue(reply({ matches: [{ objective: 1, canvases: [`${PLAN_PREFIX}lever-lift`] }] }));
    expect((await practiceCandidates({ topic: 'Counting', gradeLevel: 'kindergarten', objectives: [{ id: 'obj1', text: 'Count to 10', grade: 'K' }] })).plans).toEqual([]);
    generateContent.mockReset().mockResolvedValue(reply({ matches: [{ objective: 1, canvases: [] }] }));
    expect((await practiceCandidates({ topic: 'Levers', objectives })).plans).toEqual([]);
  });
});

describe('studio plans in the manifest', () => {
  const offers: PlanOffer[] = [{ plan: lever, objectiveIds: ['obj1'] }];

  it('shows a matched plan as its own entry beside practice-studio', () => {
    const shown = withCanvasOffers(UNIVERSAL_CATALOG, [], [{ id: 'obj1' }], offers);
    const line = shown.find(c => String(c.id) === `${PLAN_PREFIX}lever-lift`);
    expect(line?.description).toContain(lever.serves.objective);
    expect(line?.description).toContain('Matched to objective 1.');
    expect(shown.some(c => c.id === 'practice-studio')).toBe(true);
    expect(withCanvasOffers(UNIVERSAL_CATALOG, []).some(c => String(c.id).startsWith(PLAN_PREFIX))).toBe(false);
  });

  it('maps a plan pick to practice-studio with the plan, and an unknown plan to the live author', () => {
    const manifest = { objectiveBlocks: [{ objectiveId: 'obj1', components: [
      { componentId: `${PLAN_PREFIX}lever-lift`, instanceId: 'a', title: 't', intent: 'i', config: { difficulty: 'hard' } },
      { componentId: `${PLAN_PREFIX}made-up`, instanceId: 'b', title: 't', intent: 'i' },
    ] }] } as unknown as ExhibitManifest;
    expect(applyCanvasPicks(manifest)).toEqual([`${PLAN_PREFIX}lever-lift`]);
    const [a, b] = manifest.objectiveBlocks![0].components;
    expect([a.componentId, a.config]).toEqual(['practice-studio', { difficulty: 'hard', plan: 'lever-lift' }]);
    expect([b.componentId, b.config?.plan]).toEqual(['practice-studio', undefined]);
  });
});
