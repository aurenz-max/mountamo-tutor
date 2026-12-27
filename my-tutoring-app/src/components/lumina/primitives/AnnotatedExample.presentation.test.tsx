// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RichAnnotatedExampleData } from './annotated-example/types';

vi.mock('./annotated-example/StepContentRenderer', () => ({
  KaTeX: ({ latex }: { latex: string }) => <span>{latex}</span>,
  MixedContent: ({ text }: { text: string }) => <span>{text}</span>,
  StepTypeIcon: () => null,
  StepContentRenderer: ({ content, challenge, onCompletionChange, onAttempt }: {
    content: { transitions?: Array<{ challenge?: { prompt: string; acceptableAnswers: string[] } }> };
    challenge?: { prompt: string; acceptableAnswers: string[] };
    onCompletionChange?: (v: boolean) => void;
    onAttempt?: (a: { prompt: string; answer: string; expected: string; correct: boolean }) => void;
  }) => {
    const [answered, setAnswered] = React.useState(false);
    const q = challenge ?? content.transitions?.find((t) => t.challenge)?.challenge;
    return <button onClick={() => {
      setAnswered(true); onCompletionChange?.(true);
      if (q && !answered) onAttempt?.({ prompt: q.prompt, answer: q.acceptableAnswers[0], expected: q.acceptableAnswers[0], correct: true });
    }}>{answered ? 'Answer saved' : q ? 'Answer question' : 'Read step'}</button>;
  },
}));
vi.mock('../hooks/useLuminaAI', () => ({ useLuminaAI: () => ({ sendText: vi.fn(), isConnected: true }) }));
vi.mock('../utils/SoundManager', () => ({ SoundManager: { tap: vi.fn(), playCorrect: vi.fn(), playIncorrect: vi.fn() } }));
const { submitResult } = vi.hoisted(() => ({ submitResult: vi.fn() }));
vi.mock('../evaluation', () => ({ usePrimitiveEvaluation: () => ({ submitResult, hasSubmitted: false }) }));
vi.mock('./problem-primitives/insets/InsetRenderer', () => ({
  isGateableInset: (inset: unknown) => Boolean(inset),
  InsetRenderer: ({ onCompletionChange }: { onCompletionChange?: (v: boolean) => void }) => <button onClick={() => onCompletionChange?.(true)}>Answer inset</button>,
}));
import { AnnotatedExample } from './AnnotatedExample';
afterEach(() => { cleanup(); submitResult.mockClear(); });
const example = (): RichAnnotatedExampleData => ({
  title: 'Three bags of apples', subject: 'Math', solutionStrategy: '', problem: { statement: 'How many apples?' },
  steps: [1, 2].map((id) => ({ id, title: `Apple step ${id}`, content: { type: 'table', caption: 'Apples', headers: ['Bag'], rows: [['4']] },
    annotations: { steps: 'Extra explanation', strategy: '', misconceptions: '', connections: '' },
    ...(id === 1 ? { challenge: { prompt: 'How many?', acceptableAnswers: ['12'], distractors: [], rationale: 'Three fours.' } } : {}),
  })),
});
describe('focused annotated example', () => {
  it('gates the next step and explanations, and preserves answers when going back', () => {
    render(<AnnotatedExample data={example()} />);
    expect(screen.queryByRole('heading', { name: 'Apple step 2' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Next step' }).hasAttribute('disabled')).toBe(true);
    expect(screen.queryByText('Help me understand')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Answer question' }));
    expect(screen.getByText('Help me understand')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.queryByRole('heading', { name: 'Apple step 1' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Apple step 2' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: 'Answer saved' })).toBeTruthy();
  });
  it('resets the walkthrough for a replacement example', () => {
    const { rerender } = render(<AnnotatedExample data={example()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer question' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    rerender(<AnnotatedExample data={{ ...example(), title: 'New problem' }} />);
    expect(screen.getByRole('heading', { name: 'Your turn' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next step' }).hasAttribute('disabled')).toBe(true);
  });
  it('keeps all work hidden until a gated inset is answered', () => {
    const data = example();
    data.problem.inset = { insetType: 'equation-setup' } as NonNullable<typeof data.problem.inset>;
    render(<AnnotatedExample data={data} />);
    expect(screen.queryByRole('heading', { name: 'Apple step 1' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Answer inset' }));
    expect(screen.getByRole('heading', { name: 'Your turn' })).toBeTruthy();
  });
});

// The faded worked example (PRINCIPLES.md principle 1): the hidden last step is picked from the example's own steps.
const longer = (n: number): RichAnnotatedExampleData => ({
  title: 'Solve it', subject: 'Math', solutionStrategy: '', problem: { statement: 'Solve 2x + 3 = 11.' },
  steps: Array.from({ length: n }, (_, i) => ({ id: i + 1, title: `Move ${i + 1}`, content: { type: 'table' as const, caption: 'Work', headers: ['x'], rows: [['1']] },
    annotations: { steps: '', strategy: '', misconceptions: '', connections: '' } })),
});
const walkTo = (step: number) => {
  for (let i = 1; i < step; i++) {
    fireEvent.click(screen.getByRole('button', { name: 'Read step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
  }
};
const choices = () => Array.from(screen.getByRole('group', { name: 'Which step comes next' }).querySelectorAll('button'));
const pickStep = (stepIndex: number) => fireEvent.click(choices().find(b => b.getAttribute('data-choice') === String(stepIndex))!);
describe('faded annotated example', () => {
  it('hides the last step until the child picks it from three of the example\'s steps, and records the pick', () => {
    render(<AnnotatedExample data={longer(4)} />);
    walkTo(4);
    expect(screen.getByText('What comes next?')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Move 4' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Read step' })).toBeNull(); // the step itself is not rendered
    expect(choices()).toHaveLength(3);
    expect(choices().map(b => b.textContent)).toContain('Move 4');
    for (const b of choices()) expect((b as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByRole('button', { name: /check/i })).toBeNull();
    const wrong = Number(choices().find(b => b.textContent !== 'Move 4')!.getAttribute('data-choice'));
    pickStep(wrong);
    expect(screen.getByText('This step comes next:')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Move 4' })).toBeTruthy(); // the right step shows after a miss
    expect(submitResult).toHaveBeenCalledTimes(1);
    const [success, score, metrics] = submitResult.mock.calls[0];
    expect(metrics).toMatchObject({ type: 'annotated-example', totalSteps: 4, fadedSteps: 1, correct: 0 });
    expect(metrics.picks[0]).toMatchObject({ stepIndex: 3, chosenStepIndex: wrong, correct: false });
    expect([success, score]).toEqual([false, 0]);
  });
  it('a five-step example hides the last two, one at a time, offering only steps already seen', () => {
    render(<AnnotatedExample data={longer(5)} />);
    walkTo(4);
    expect(choices().map(b => b.textContent).sort()).not.toContain('Move 5');
    expect(screen.getByRole('button', { name: 'Next step' }).hasAttribute('disabled')).toBe(true);
    pickStep(3);
    expect(screen.getByText('Right!')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Read step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByText('What comes next?')).toBeTruthy();
    expect(submitResult).not.toHaveBeenCalled();
    pickStep(4);
    const [success, score, metrics] = submitResult.mock.calls[0];
    expect(metrics).toMatchObject({ fadedSteps: 2, correct: 2 });
    expect([success, score]).toEqual([true, 100]);
  });
  it('a two-step example has no real choice, so nothing is faded', () => {
    render(<AnnotatedExample data={longer(2)} />);
    walkTo(2);
    expect(screen.queryByText('What comes next?')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Move 2' })).toBeTruthy();
  });
  it('a two-step example records the step question the child answered', () => {
    const data = example();
    render(<AnnotatedExample data={data} />);
    fireEvent.click(screen.getByRole('button', { name: 'Answer question' }));
    expect(submitResult).toHaveBeenCalledTimes(1);
    const [success, score, metrics] = submitResult.mock.calls[0];
    expect(metrics).toMatchObject({ type: 'annotated-example', fadedSteps: 0, questions: 1, questionsCorrect: 1 });
    expect(metrics.answers[0]).toMatchObject({ stepIndex: 0, prompt: 'How many?', correct: true });
    expect([success, score]).toEqual([true, 100]);
  });
  it('a two-step sum with no question gets one from its last move, and the answer is recorded', () => {
    const move = (from: string, to: string, operation: string) => ({ from: { latex: from }, to: { latex: to }, operation });
    const data: RichAnnotatedExampleData = {
      title: 'Add on', subject: 'Math', solutionStrategy: '', problem: { statement: 'What is 24 + 13?' },
      steps: [
        { id: 1, title: 'Jump forward by tens', content: { type: 'algebra', transitions: [move('24 + 10', '34', 'jump forward by 10')], result: '34' },
          annotations: { steps: '', strategy: '', misconceptions: '', connections: '' } },
        { id: 2, title: 'Jump forward by ones', content: { type: 'algebra', transitions: [move('34 + 3', '37', 'count forward 3 ones')], result: '37' },
          annotations: { steps: '', strategy: '', misconceptions: '', connections: '' } },
      ],
    };
    render(<AnnotatedExample data={data} />);
    fireEvent.click(screen.getByRole('button', { name: 'Read step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Answer question' }));
    const [, , metrics] = submitResult.mock.calls[0];
    expect(metrics.answers[0]).toMatchObject({ stepIndex: 1, expected: '37', correct: true });
  });
});
