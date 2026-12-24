import { afterEach, expect, it, vi } from 'vitest';
import { generateComponentContent } from '../lessonService';
import * as registry from '../registry/contentRegistry';
import * as gate from './fitGate';
import { buildPlayDayManifest } from '../manifest/preschool-play/play-day-manifest';
import { PLAY_DAYS } from '../manifest/preschool-play/playDays';

afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const generate = (componentId: string) => generateComponentContent(
  { componentId, instanceId: 'x', config: { objectiveText: 'Explain how the tracks and bucket help an excavator do its work.' } }, 'Excavators', 'Grade 2');

it('judges a graded activity and leaves teaching surfaces, which have no tasks, alone', async () => {
  vi.stubEnv('LUMINA_FIT_GATE', 'on');
  vi.spyOn(registry, 'getGenerator').mockReturnValue(async () => ({ type: 't', instanceId: 'x', data: { concepts: [{ title: 'Tracks' }] } }) as never);
  const judged = vi.spyOn(gate, 'generateWithFitGate').mockImplementation(async (_target, run) => ({ result: await run([]), verdict: null }));
  // Concept cards were judged on three "(no prompt text)" lines and redrawn (excavator lesson, 2026-12-23).
  expect((await generate('concept-card-grid')).data.concepts).toHaveLength(1);
  expect(judged).not.toHaveBeenCalled();
  await generate('knowledge-check');
  expect(judged).toHaveBeenCalledTimes(1);
});

it('never pays to judge a play day, and still judges a canvas placed for a lesson objective', async () => {
  vi.stubEnv('LUMINA_FIT_GATE', 'on');
  vi.stubEnv('TYPESAFE_API_KEY', 'made-up');
  const fetched = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no network in tests'));
  const judged = vi.spyOn(gate, 'generateWithFitGate').mockImplementation(async (_target, run) => ({ result: await run([]), verdict: null }));
  const day = buildPlayDayManifest(PLAY_DAYS[0]);
  const canvases = (day.layout ?? []).filter((c) => c.componentId === 'agent-canvas');
  expect(canvases.length).toBeGreaterThan(0);
  for (const item of canvases) expect((await generateComponentContent(item, day.topic, day.gradeLevel)).data.canvasId).toBe(item.config?.canvasId);
  expect(judged).not.toHaveBeenCalled();
  expect(fetched).not.toHaveBeenCalled();

  const { ownSkill: _ownSkill, ...config } = canvases[0].config as Record<string, unknown>;
  await generateComponentContent({ ...canvases[0], config }, day.topic, day.gradeLevel);
  expect(judged).toHaveBeenCalledTimes(1);
});
