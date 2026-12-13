// @vitest-environment jsdom
/** A primitive that hosts many activities (agent-canvas) names the one played, so reports show "Bedtime Bear", not "Agent Canvas". */
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { usePrimitiveEvaluation } from './usePrimitiveEvaluation';
import type { AgentCanvasMetrics } from '../types';

const { submitEvaluation } = vi.hoisted(() => ({ submitEvaluation: vi.fn().mockResolvedValue(undefined) }));
vi.mock('../contexts/EvaluationContext', () => ({ useEvaluationContext: () => ({ submitEvaluation }) }));
vi.mock('../../contexts/ExhibitContext', () => ({ useExhibitContext: () => ({ getObjectivesForComponent: () => [], manifestItems: [] }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

const metrics: AgentCanvasMetrics = { type: 'agent-canvas', challengeType: 'canvas', totalChallenges: 1, correctCount: 1,
  attemptsCount: 1, firstTryCount: 1, hintsViewed: 0, overallAccuracy: 100, averageAttemptsPerChallenge: 1 };

it('stamps the played canvas on the submitted result', async () => {
  const view = renderHook(() => usePrimitiveEvaluation<AgentCanvasMetrics>({ primitiveType: 'agent-canvas', instanceId: 'day-bedtime-bear',
    activity: { id: 'bedtime-bear', title: 'Bedtime Bear' } }));
  await act(async () => { view.result.current.submitResult(true, 100, metrics); });
  expect(submitEvaluation.mock.calls[0][0]).toMatchObject({ primitiveType: 'agent-canvas', activityId: 'bedtime-bear', activityTitle: 'Bedtime Bear' });
});

it('leaves a single-activity primitive unnamed', async () => {
  const view = renderHook(() => usePrimitiveEvaluation<AgentCanvasMetrics>({ primitiveType: 'agent-canvas', instanceId: 'x' }));
  await act(async () => { view.result.current.submitResult(true, 100, metrics); });
  const sent = submitEvaluation.mock.calls[0][0];
  expect('activityId' in sent || 'activityTitle' in sent).toBe(false);
});
