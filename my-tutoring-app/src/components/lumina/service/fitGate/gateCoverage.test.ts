import { afterEach, expect, it, vi } from 'vitest';
import { generateComponentContent } from '../lessonService';
import * as registry from '../registry/contentRegistry';
import * as gate from './fitGate';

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
