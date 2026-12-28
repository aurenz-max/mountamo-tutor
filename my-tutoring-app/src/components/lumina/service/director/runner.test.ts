import { describe, expect, it } from 'vitest';
import { startRunner, step, type RunnerAction, type RunnerEvent, type RunnerState } from './runner';
import type { DirectorActivity, LessonPlan } from './plan';

const activities: DirectorActivity[] = [
  { id: 'deep', kind: 'deep-dive', title: 'Two Machines', content: 'x', task: true },
  { id: 'game', kind: 'construction-site-diorama', title: 'Load the Truck', content: 'x', task: true },
];
const plan: LessonPlan = {
  hello: 'Hi! Today: diggers.',
  activities: [
    { activityId: 'deep', open: 'Look at this digger.', handOver: 'Now you try the cards.', points: [
      { part: 'the bucket', teach: 'The bucket scoops dirt.', ask: 'Can you tap the bucket?', right: 'Yes, the bucket!', miss: 'Not quite. It has teeth.' },
      { part: 'tracks', teach: 'Tracks roll on mud.', ask: 'Tap the tracks!', right: 'Yes!', miss: 'Look at the bottom.' },
    ] },
    { activityId: 'game', open: 'Let us load the truck.', handOver: '', points: [] },
  ],
  bye: 'Great digging, bye!',
};

function run(events: RunnerEvent[]): { s: RunnerState; said: string[]; all: RunnerAction[] } {
  let s = startRunner(activities);
  const all: RunnerAction[] = [];
  for (const e of events) { const [n, a] = step(s, e); s = n; all.push(...a); }
  return { s, all, said: all.flatMap(a => (a.do === 'say' ? [a.line] : [])) };
}

const bucket = { name: 'bucket', x: 0.1, y: 0.1, w: 0.2, h: 0.2 };

describe('lesson director runner', () => {
  it('opens, finds parts, teaches with a ring, judges taps in code, hands over and moves on', () => {
    const { s, said, all } = run([
      { on: 'plan', plan },
      { on: 'shown', activityId: 'deep' },
      { on: 'spoken' },
      { on: 'parts', activityId: 'deep', boxes: [bucket] },
      { on: 'spoken' },
      { on: 'tap', activityId: 'deep', x: 0.9, y: 0.9 },
      { on: 'spoken' },
      { on: 'tap', activityId: 'deep', x: 0.2, y: 0.2 },
      { on: 'spoken' },
      { on: 'spoken' }, // tracks: no box, taught without a check
      { on: 'spoken' }, // hand over
      { on: 'taskDone', activityId: 'deep' },
      { on: 'spoken' }, // the game's open line; it has no points, so the child plays it
    ]);
    expect(said).toEqual([
      'Hi! Today: diggers. Look at this digger.',
      'The bucket scoops dirt. Can you tap the bucket?',
      'Not quite. It has teeth. Can you tap the bucket?',
      'Yes, the bucket!',
      'Tracks roll on mud.',
      'Now you try the cards.',
      'Let us load the truck.',
    ]);
    expect(all).toContainEqual({ do: 'findParts', activityId: 'deep', names: ['the bucket', 'tracks'] });
    expect(all).toContainEqual({ do: 'ring', part: bucket });
    expect(all).toContainEqual({ do: 'goTo', activityId: 'game' });
    expect(s.phase).toBe('task');
  });

  it('a "next" from the child is never praised: it moves on, and speech while asking is sent with the question', () => {
    let r = run([{ on: 'plan', plan }, { on: 'spoken' }, { on: 'parts', activityId: 'deep', boxes: [bucket] }, { on: 'spoken' }, { on: 'said', text: 'continue please' }]);
    expect(r.all.at(-1)).toEqual({ do: 'askMove', said: 'continue please', waiting: { ask: 'Can you tap the bucket?', teach: 'The bucket scoops dirt.', part: 'the bucket' } });
    const [, actions] = step(r.s, { on: 'move', move: { move: 'next', say: 'Okay!' } });
    expect(actions).toContainEqual({ do: 'say', line: 'Okay! Tracks roll on mud.' });
    r = run([{ on: 'plan', plan }, { on: 'spoken' }, { on: 'parts', activityId: 'deep', boxes: [bucket] }, { on: 'spoken' }]);
    expect(step(r.s, { on: 'move', move: { move: 'miss', say: 'Hmm, not the wheels.' } })[1]).toContainEqual({ do: 'say', line: 'Hmm, not the wheels. Can you tap the bucket?' });
  });

  it('follows the child when they move the page, and says bye at the end', () => {
    const r = run([{ on: 'plan', plan }, { on: 'shown', activityId: 'game' }]);
    expect(r.said.at(-1)).toBe('Let us load the truck.');
    const [, end] = step(r.s, { on: 'move', move: { move: 'next', say: '' } });
    expect(end).toContainEqual({ do: 'say', line: 'Great digging, bye!' });
  });

  it('a tapped wonder asks the director, goes where it says, and comes back for what was skipped', () => {
    const three: DirectorActivity[] = [{ id: 'brief', kind: 'curator-brief', title: 'Hi', content: 'x', task: true }, ...activities];
    const p3: LessonPlan = { ...plan, activities: [{ activityId: 'brief', open: 'Pick a card!', points: [], handOver: '' }, ...plan.activities] };
    let s = startRunner(three);
    const all: RunnerAction[] = [];
    const go = (e: RunnerEvent) => { const [n, a] = step(s, e); s = n; all.push(...a); };
    go({ on: 'plan', plan: p3 }); go({ on: 'spoken' });
    expect(s.phase).toBe('task');
    go({ on: 'picked', activityId: 'brief', text: 'How does a truck carry dirt?' });
    expect(all.at(-1)).toEqual({ do: 'askMove', said: '', pickedWonder: 'How does a truck carry dirt?' });
    go({ on: 'move', move: { move: 'go_to', activityId: 'game', say: 'A truck carries dirt in its bed.' } });
    expect(all).toContainEqual({ do: 'say', line: 'A truck carries dirt in its bed. Let us load the truck.' });
    go({ on: 'spoken' }); go({ on: 'taskDone', activityId: 'game' });
    // The game was last; the deep dive was skipped, so the lesson goes back to it.
    expect(all.at(-1)).toEqual({ do: 'say', line: 'Look at this digger.' });
  });
});
