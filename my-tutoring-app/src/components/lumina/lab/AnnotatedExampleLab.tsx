'use client';
import AnnotatedExample from '@/components/lumina/primitives/AnnotatedExample';
import type { RichAnnotatedExampleData, RichExampleStep } from '@/components/lumina/primitives/annotated-example/types';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';

const algebra = (id: number, title: string, from: string, to: string, operation: string, steps: string): RichExampleStep => ({
  id, title,
  content: { type: 'algebra', transitions: [{ from: { latex: from }, to: { latex: to }, operation }], result: to },
  annotations: { steps, strategy: '', misconceptions: '', connections: '' },
});

/** Four steps: the last one is faded. */
const four: RichAnnotatedExampleData = {
  title: 'Sharing stickers', subject: 'Math', instanceId: 'lab-ae-4',
  problem: { statement: 'Mia has 3 sheets of 8 stickers and gets 6 more. She shares them equally with 2 friends and herself. How many does each get?' },
  solutionStrategy: 'Find the total, then share it into 3 equal groups.',
  steps: [
    algebra(1, 'Find the stickers on the sheets', '3 \\times 8', '24', 'multiply sheets by stickers on each', 'Three sheets of eight is 24.'),
    algebra(2, 'Add the new stickers', '24 + 6', '30', 'add the 6 more', 'Mia now has 30 stickers.'),
    algebra(3, 'Count the people sharing', '2 + 1', '3', 'two friends and Mia', 'Three people share.'),
    algebra(4, 'Share equally among the people', '30 \\div 3', '10', 'divide the total by 3', 'Each person gets 10.'),
  ],
};

/** Five steps: the last two are faded, one at a time. */
const five: RichAnnotatedExampleData = {
  title: 'Solve a two-step equation', subject: 'Math', instanceId: 'lab-ae-5',
  problem: { statement: 'Solve $4x - 7 = 2x + 9$.' },
  solutionStrategy: 'Gather the x terms on one side, the numbers on the other, then divide.',
  steps: [
    algebra(1, 'Subtract 2x from both sides', '4x - 7 = 2x + 9', '2x - 7 = 9', 'subtract 2x', 'The x terms are now on the left.'),
    algebra(2, 'Add 7 to both sides', '2x - 7 = 9', '2x = 16', 'add 7', 'The numbers are now on the right.'),
    algebra(3, 'Divide both sides by 2', '2x = 16', 'x = 8', 'divide by 2', 'x is 8.'),
    algebra(4, 'Substitute x into the left side', '4(8) - 7', '25', 'check the left side', 'The left side is 25.'),
    algebra(5, 'Substitute x into the right side', '2(8) + 9', '25', 'check the right side', 'Both sides are 25, so x = 8 is right.'),
  ],
};

/** Two steps and no question written (the grade 2 run, without its question): code asks for the last move. */
const two: RichAnnotatedExampleData = {
  title: 'Add on by jumps', subject: 'Math', instanceId: 'lab-ae-2',
  problem: { statement: 'What is 24 + 13?' },
  solutionStrategy: 'Jump forward by tens, then by ones.',
  steps: [
    algebra(1, 'Jump forward by tens', '24 + 10', '34', 'jump forward by 10', 'One jump of ten lands on 34.'),
    algebra(2, 'Jump forward by ones', '34 + 3', '37', 'count forward 3 ones', 'Three small jumps land on 37.'),
  ],
};

/** Try the faded worked example without a lesson: /lumina/lab/annotated-example (four steps), ?five (five steps), ?two (two steps). */
export default function AnnotatedExampleLab() {
  const q = typeof window !== 'undefined' ? window.location.search : '';
  const data = q.includes('five') ? five : q.includes('two') ? two : four;
  return <div className="py-8 px-4"><LuminaAIProvider><AnnotatedExample data={data} /></LuminaAIProvider></div>;
}
