// @vitest-environment jsdom
// The end of a kindergarten lesson: always an ending with a way on, whatever was checked or saved.
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LessonScreen } from './LessonScreen';
import { useEvaluationContext } from '../evaluation';

const submit = vi.hoisted(() => vi.fn());
vi.mock('../evaluation/api/evaluationApi', () => ({ submitEvaluationToBackend: submit }));
vi.mock('../evaluation/diagnosis/captureMisconception', () => ({ captureMisconception: vi.fn() }));
vi.mock('../evaluation/diagnosis/captureLearningObservation', () => ({ captureLearningObservation: vi.fn() }));
vi.mock('../evaluation/diagnosis/captureAttemptNote', () => ({ captureAttemptNote: vi.fn() }));
vi.mock('@/contexts/LuminaAIContext', () => ({ useLuminaAIContext: () => ({ connectLesson: vi.fn(), disconnect: vi.fn() }) }));
vi.mock('./live-activity/LessonWorkspace', () => ({ LessonWorkspaceProvider: ({ children }: any) => children, useLessonWorkspace: () => null,
  workspaceConnectionInfo: (info: unknown) => info }));
vi.mock('./CuratorCompanion', () => ({ CuratorCompanion: () => null }));
vi.mock('./ManifestOrderRenderer', () => ({ ManifestOrderRenderer: () => null, OrderedSection: () => null }));
vi.mock('./KindergartenStage', () => ({ KindergartenStage: ({ onFinished }: any) => {
  const evaluations = useEvaluationContext()!;
  const answer = () => void evaluations.submitEvaluation({ attemptId: 'a1', instanceId: 'x', primitiveType: 'counting-board', success: true,
    score: 100, durationMs: 1000, metrics: {} } as any).catch(() => {});
  const play = () => void evaluations.submitEvaluation({ attemptId: 'p1', instanceId: 'y', primitiveType: 'agent-canvas', activityId: 'letter-cookies',
    success: true, score: 100, durationMs: 1000, metrics: { totalChallenges: 4, correctCount: 4, firstTryCount: 3 } } as any).catch(() => {});
  return <><button onClick={answer}>answer</button><button onClick={play}>play</button><button onClick={onFinished}>finish</button></>;
} }));

const post = vi.hoisted(() => vi.fn(async () => ({})));
vi.mock('@/lib/authApiClient', () => ({ authApi: { post, get: vi.fn(async () => ({})) } }));

const exit = vi.fn();
const lesson = (props = {}) => render(<LessonScreen exhibit={{ topic: 'Counting', orderedComponents: [] } as any} gradeLevel={'kindergarten' as any}
  curriculumContext={null} sessionReturn={null} sessionCurrentBlock={null} sessionEvalCount={0} onCompetencyUpdate={vi.fn()}
  onDetailItemClick={vi.fn()} onExhibitComplete={vi.fn()} onGenerateRelated={vi.fn()} onExitLesson={exit} {...props} />);
const press = (name: string | RegExp) => act(async () => { fireEvent.click(screen.getByRole('button', { name })); });
// These tests are about the ending, not the lesson director.
beforeEach(() => { localStorage.clear(); localStorage.setItem('lumina.director', 'off'); vi.clearAllMocks(); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(cleanup);

it('ends with a way on when nothing was checked, and claims nothing', async () => {
  lesson();
  expect(screen.queryByText('All done!')).toBeNull();
  await press('finish');
  expect(screen.getByText('All done!')).toBeTruthy();
  expect(screen.queryByText(/You completed|learned|demonstrated/)).toBeNull();
  await press('Pick something new');
  expect(exit).toHaveBeenCalledTimes(1);
});

it('counts what was answered when the save fails, names no skill, and says it was not saved', async () => {
  submit.mockRejectedValue(new Error('User not authenticated'));
  lesson();
  await press('answer'); await press('finish');
  expect(screen.getByText('All done!')).toBeTruthy();
  expect(screen.getByText('1 activity')).toBeTruthy();
  expect(screen.getByText(/weren’t saved/)).toBeTruthy();
  expect(screen.queryByText(/learned|demonstrated/)).toBeNull();
  await press('See what you did');
  expect(screen.getByRole('dialog').textContent).not.toMatch(/demonstrated|learned/);
});

it('says nothing about saving once the result is saved', async () => {
  submit.mockResolvedValue({});
  lesson();
  await press('answer'); await press('finish');
  expect(screen.getByText('1 activity')).toBeTruthy();
  expect(screen.queryByText(/weren’t saved/)).toBeNull();
});

it('leaves a daily-session block to its own ending', async () => {
  lesson({ sessionReturn: 'daily-session', sessionCurrentBlock: { block_id: 'b', subject: 'Math', title: 'Count' } });
  await press('finish');
  expect(screen.queryByText('All done!')).toBeNull();
  expect(screen.getByRole('button', { name: /Continue/ })).toBeTruthy();
});

it('saves a finished play canvas under the child who is playing', async () => {
  submit.mockResolvedValue({});
  lesson({ studentId: '7' });
  await press('play');
  expect(post).toHaveBeenCalledWith('/api/daily-activities/play-days/7/canvases/letter-cookies',
    expect.objectContaining({ of: 4, solved: 4, first_try: 3 }));
});
