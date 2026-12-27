// @vitest-environment jsdom
/**
 * The real WorldGlobe on the shared teaching workspace with the real runtime: what the journey sweep does not see.
 * jsdom has no canvas, so places are chosen through the globe's own unseen buttons, which report what a finger does.
 */
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LiveLessonRuntime } from '../../../components/live-activity/runtime/LiveLessonRuntime';
import { LiveRuntimeContext } from '../../../components/live-activity/runtime/LiveRuntimeContext';
import { LiveRuntimeSurface } from '../../../components/live-activity/runtime/LiveRuntimeSurface';
import { RuntimeTransport } from '../../../components/live-activity/runtime/runtimeTransport';

vi.mock('@/contexts/LuminaAIContext', () => ({ useMicLevel: () => 0, useLuminaAIContext: () => ({
  isConnected: true, isListening: true, isAudioPlaying: false, sessionMode: 'lesson', activePrimitiveId: 'globe',
  conversation: [], sendText: vi.fn(), sharedVoiceTurns: { isVoiceActive: () => false, subscribe: () => () => {} },
}) }));
vi.mock('../../../evaluation', () => ({ useEvaluationContext: () => null,
  usePrimitiveEvaluation: () => ({ hasSubmitted: false, submitResult: vi.fn(), elapsedMs: 0 }) }));
vi.mock('../../../utils/SoundManager', () => ({ SoundManager: new Proxy({}, { get: () => () => true }) }));
vi.mock('canvas-confetti', () => ({ default: () => null }));
import WorldGlobe, { type GlobeChallenge, type WorldGlobeData } from './WorldGlobe';
import { LEVER } from './worldGlobeLevers';

afterEach(cleanup);

function mount(challenge: Omit<GlobeChallenge, 'id' | 'instruction'>, extra: Partial<WorldGlobeData> = {}) {
  const data: WorldGlobeData = { instanceId: 'globe', title: 'Globe', description: 'Look around.', challengeType: challenge.type,
    challenges: [{ id: 'globe-1', instruction: 'The ask.', ...challenge }], ...extra };
  const runtime = new LiveLessonRuntime('test', { allowSupportArtifacts: true, allowAnswerExposure: true, maxSupportLevel: 3 });
  new RuntimeTransport(runtime, () => {});
  render(<LiveRuntimeContext.Provider value={runtime}><LiveRuntimeSurface runtime={runtime}>
    <WorldGlobe data={data} runtimePlanItemId="plan" runtimeEvalMode={challenge.type} />
  </LiveRuntimeSurface></LiveRuntimeContext.Provider>);
  const state = () => runtime.getSnapshot();
  return {
    evidence: () => state().task!.evidence.correctness,
    demand: () => JSON.stringify(state().task!.demand),
    touch: (id: string) => act(() => { fireEvent.click(document.querySelector(`[data-pip-object="place-${id}"]`)!); }),
    press: (name: string) => act(() => { fireEvent.click(screen.getByRole('button', { name })); }),
    dispatch: (name: string, input?: Record<string, unknown>) => {
      const s = state();
      const a = s.affordances.find(x => x.action.type === name || (x.action as { operation?: string }).operation === name);
      expect(a, `missing action ${name}: ${s.affordances.map(x => (x.action as { operation?: string }).operation ?? x.action.type)}`).toBeTruthy();
      act(() => { runtime.dispatch({ sessionEpoch: 'test', commandId: crypto.randomUUID(), instanceId: 'globe', itemId: s.task!.itemId,
        expectedRevision: s.revision, action: { ...a!.action, ...(input ? { input } : {}) } as never }); });
    },
  };
}
const SA = { kind: 'country', parent: 'south_america' } as const;

it('the tour teaches first: the place and its fact are on screen, nothing can be answered, then the ask opens', () => {
  const h = mount({ type: 'find_place', scope: SA, targetId: 'PER' }, { tour: [{ id: 'PER', fact: 'Llamas live high in the Andes.' }] });
  expect(screen.getByText('Llamas live high in the Andes.')).toBeTruthy();
  expect(h.demand()).toContain('nothing is being asked yet');
  expect(document.querySelector('[data-pip-object="place-PER"]')).toBeNull();
  h.press('Next');
  expect(screen.getByText('The ask.')).toBeTruthy();
  h.touch('BOL');
  expect(h.evidence()).toBe('incorrect');
  expect(screen.getByText('That is Bolivia. Keep looking.')).toBeTruthy();
});

it('name_place never tells the tutor the glowing place beyond its key, and nothing on screen names it', () => {
  const h = mount({ type: 'name_place', scope: SA, targetId: 'PER' });
  expect(h.demand()).not.toContain('Peru');
  expect(document.body.textContent).not.toContain('Peru');
});

it('fly_in: a right stop is not the answer, and Try again starts from the last right stop', () => {
  const h = mount({ type: 'fly_in', scope: { kind: 'state', parent: 'USA' }, targetId: 'texas', path: ['north_america', 'USA', 'texas'] });
  h.touch('north_america');
  expect(h.evidence()).toBe('unknown');
  expect(screen.getByText('You are over North America. Now tap the country Texas is in.')).toBeTruthy();
  h.touch('CAN');
  expect(h.evidence()).toBe('incorrect');
  h.dispatch('retry');
  h.touch('USA'); h.touch('texas');
  expect(h.evidence()).toBe('correct');
});

it('neighbors: a wrong set waits for Check; Try again keeps the right ones; a right set checks itself', async () => {
  const h = mount({ type: 'neighbors', scope: SA, targetId: 'CHL' });
  h.touch('PER'); h.touch('BRA');
  await act(() => new Promise(r => setTimeout(r, 700)));
  expect(h.evidence()).toBe('unknown');
  h.press('Check');
  expect(h.evidence()).toBe('incorrect');
  h.dispatch('retry');
  expect(screen.getByText('Chosen: Peru')).toBeTruthy();
  h.touch('ARG'); h.touch('BOL');
  await act(() => new Promise(r => setTimeout(r, 700)));
  expect(h.evidence()).toBe('correct');
});

it('mystery_place: the last clue stays hidden until it is pulled', () => {
  const h = mount({ type: 'mystery_place', scope: SA, targetId: 'PER', clues: ['Clue one.', 'Clue two.', 'Clue three.'] });
  expect(screen.queryByText('Clue three.')).toBeNull();
  h.touch('BOL');
  h.dispatch('retry');
  h.dispatch('pull_lever', { lever: LEVER.clue });
  expect(screen.getByText('Clue three.')).toBeTruthy();
});
