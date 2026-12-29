import { describe, expect, it } from 'vitest';
import type { TutorPrimitiveState } from '../../../components/live-activity/runtime/contract';
import { QUIET_NUDGE_MS, START_QUIET_MS, childsWork, quietAllowed } from './quiet';

const task = (more: Record<string, unknown> = {}, workspace: Record<string, unknown> = {}) => ({ itemId: 'c2', phase: 'working', task: 'How many?', completed: false,
  evidence: { attemptNumber: 0, correctness: 'unknown', recentResponses: [] }, demand: { onBoard: 1 }, support: { level: 0, answerExposure: 'none' },
  workspace: { progression: 'observer', objects: [{ id: 'a', label: 'a star', selected: false }], attempts: [], lastResponse: null, ...workspace }, ...more }) as unknown as TutorPrimitiveState;

describe('a quiet child', () => {
  it('is only busy when their own work changes, never when a judge writes a note', () => {
    expect(childsWork(task({ support: { level: 2, answerExposure: 'none' } }))).toBe(childsWork(task()));
    for (const did of [task({ demand: { onBoard: 2 } }), task({ itemId: 'c3' }), task({}, { pendingResponse: { id: 's1', text: 'three' } }), task({}, { objects: [{ id: 'a', label: 'a star', selected: true }] })])
      expect(childsWork(did)).not.toBe(childsWork(task()));
  });
  it('who cannot read and has not started is asked again soon; one at work is left alone', () => {
    expect(quietAllowed({ preReader: true, started: false, aloud: false })).toBe(START_QUIET_MS);
    for (const o of [{ preReader: true, started: true, aloud: false }, { preReader: false, started: false, aloud: false }, { preReader: true, started: false, aloud: true }])
      expect(quietAllowed(o)).toBe(QUIET_NUDGE_MS);
  });
});
