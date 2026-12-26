import { describe, expect, it } from 'vitest';
import { fadedSteps, hasQuestion, withLastMoveQuestion } from './fadedSteps';
import type { RichExampleStep } from './types';

const notes = { steps: '', strategy: '', misconceptions: '', connections: '' };
const move = (from: string, to: string, operation: string) => ({ from: { latex: from }, to: { latex: to }, operation });
const algebra = (id: number, title: string, from: string, to: string, op: string): RichExampleStep =>
  ({ id, title, content: { type: 'algebra', transitions: [move(from, to, op)], result: to }, annotations: notes });
const table = (id: number): RichExampleStep =>
  ({ id, title: `Step ${id}`, content: { type: 'table', caption: '', headers: ['x'], rows: [['1']] }, annotations: notes });

// The grade 2 run saved in qa/annotated-example-presentation, without its generated question.
const addOn = () => [algebra(1, 'Jump forward by tens', '24 + 10', '34', 'jump forward by 10'), algebra(2, 'Jump forward by ones', '34 + 3', '37', 'count forward 3 ones')];

describe('withLastMoveQuestion (every interactive worked example has an act)', () => {
  it('asks for the result of the last move of a two-step example with no question', () => {
    const steps = withLastMoveQuestion(addOn(), 'What is 24 + 13?');
    expect(hasQuestion(steps)).toBe(true);
    const last = steps[1].content;
    expect(last.type === 'algebra' && last.transitions[0].challenge).toMatchObject({ hide: 'to', acceptableAnswers: ['37'], rationale: 'count forward 3 ones' });
    expect(steps[0]).toEqual(addOn()[0]);
  });
  it('adds nothing when the result is already on the screen before the move', () => {
    expect(hasQuestion(withLastMoveQuestion(addOn(), 'Show that 24 + 13 = 37.'))).toBe(false);
    const repeat = [algebra(1, 'Set up', '3 \\times 4', '12', 'multiply'), algebra(2, 'Calculate', '3 \\times 4', '12', 'multiply 3 and 4')];
    expect(hasQuestion(withLastMoveQuestion(repeat, 'Three bags of four apples.'))).toBe(false);
  });
  it('does not match a number inside a longer number', () => {
    expect(hasQuestion(withLastMoveQuestion(addOn(), 'What is 24 + 13? There are 370 beads.'))).toBe(true);
  });
  it('leaves an example alone that already asks something or fades a step', () => {
    const asked = addOn();
    asked[0] = { ...asked[0], content: { ...(asked[0].content as Extract<RichExampleStep['content'], { type: 'algebra' }>), transitions: [{ ...move('24 + 10', '34', 'jump'), challenge: { hide: 'to', prompt: 'Where?', acceptableAnswers: ['34'], rationale: '' } }] } };
    expect(withLastMoveQuestion(asked)).toBe(asked);
    const long = [table(1), table(2), algebra(3, 'Finish', '5 + 2', '7', 'add')];
    expect(fadedSteps(long).size).toBe(1);
    expect(withLastMoveQuestion(long)).toBe(long);
  });
  it('adds nothing when there is no algebra move to ask about', () => {
    const steps = [table(1), table(2)];
    expect(withLastMoveQuestion(steps)).toBe(steps);
  });
});
