import { describe, expect, it } from 'vitest';
import { startRunner, step, type RunnerAction, type RunnerEvent, type RunnerState } from './runner';
import type { DirectorActivity, LessonPlan } from './plan';

const activities: DirectorActivity[] = [
  { id: 'brief', kind: 'curator-brief', title: 'Meet the machines', content: 'x', task: true },
  { id: 'deep', kind: 'deep-dive', title: 'Two Machines', content: 'x', task: true },
  { id: 'steps', kind: 'how-it-works', title: 'How dirt moves', content: 'x', task: true },
  { id: 'game', kind: 'construction-site-diorama', title: 'Load the Truck', content: 'x', task: true },
];
const plan: LessonPlan = {
  hello: 'Hi! Today: diggers.',
  tiles: [
    { title: 'Meet the digger', activityIds: ['deep'], wonder: 0 },
    { title: 'Move the dirt', activityIds: ['steps', 'game'], wonder: 2 },
  ],
  mapLine: "We'll meet the digger, then move some dirt.",
  chooseLine: 'Which one do you wonder about? Tap it!',
  againLine: 'What next? Tap it!',
  activities: [
    { activityId: 'brief', open: 'Here we go.', points: [], handOver: '' },
    { activityId: 'deep', open: 'Look at this digger.', handOver: 'Now you try.', points: [
      { part: 'the bucket', teach: 'The bucket scoops dirt.', ask: 'Can you tap the bucket?', right: 'Yes, the bucket!', miss: 'Not quite. It has teeth.' },
      { part: 'tracks', teach: 'Tracks roll on mud.', ask: 'Tap the tracks!', right: 'Yes!', miss: 'Look at the bottom.' },
    ] },
    { activityId: 'steps', open: 'Here is how dirt moves.', points: [], handOver: '' },
    { activityId: 'game', open: 'Let us load the truck.', points: [], handOver: '' },
  ],
  bye: 'Great digging, bye!',
};
const bucket = { name: 'bucket', x: 0.1, y: 0.1, w: 0.2, h: 0.2 };

function runner() {
  let s: RunnerState = startRunner(activities);
  const all: RunnerAction[] = [];
  const go = (...events: RunnerEvent[]) => { for (const e of events) { const [n, a] = step(s, e); s = n; all.push(...a); } };
  const said = () => all.flatMap(a => (a.do === 'say' ? [a.line] : []));
  const boards = () => all.flatMap(a => (a.do === 'say' && a.board ? [a.board] : a.do === 'board' ? [a.view] : []));
  return { go, said, boards, all, get s() { return s; } };
}

describe('tutor session runner', () => {
  it('hello on the picture, what is coming on the map, then the wonder cards', () => {
    const r = runner();
    r.go({ on: 'plan', plan }, { on: 'spoken' }, { on: 'spoken' });
    expect(r.said()).toEqual(['Hi! Today: diggers.', "We'll meet the digger, then move some dirt.", 'Which one do you wonder about? Tap it!']);
    expect(r.boards()).toEqual([{ show: 'opening', focus: 'picture' }, { show: 'map', lit: null }, { show: 'opening', focus: 'wonders' }]);
    expect(r.s.phase).toBe('choose');
  });

  it('a tapped card goes straight to its part: the board slides over, zooms to each part as it is taught, and a tap is judged in code', () => {
    const r = runner();
    r.go({ on: 'plan', plan }, { on: 'spoken' }, { on: 'spoken' }, { on: 'spoken' });
    r.go({ on: 'picked', activityId: 'brief', index: 0, text: 'How does it dig?' });
    expect(r.said().at(-1)).toBe('Look at this digger.');
    expect(r.boards().at(-1)).toEqual({ show: 'activity', id: 'deep', zoom: null });
    expect(r.all).toContainEqual({ do: 'findParts', activityId: 'deep', names: ['the bucket', 'tracks'] });
    r.go({ on: 'spoken' }, { on: 'parts', activityId: 'deep', boxes: [bucket] });
    expect(r.said().at(-1)).toBe('The bucket scoops dirt.');
    expect(r.boards().at(-1)).toEqual({ show: 'activity', id: 'deep', zoom: bucket });
    // A tap while she teaches it is no answer: the part is ringed.
    r.go({ on: 'tap', activityId: 'deep', x: 0.2, y: 0.2 });
    expect(r.said().at(-1)).toBe('The bucket scoops dirt.');
    r.go({ on: 'spoken' });
    // The question: the ring is off and the board steps back, so the child finds the part themselves.
    expect(r.said().at(-1)).toBe('Can you tap the bucket?');
    expect(r.boards().at(-1)).toEqual({ show: 'activity', id: 'deep', zoom: null });
    r.go({ on: 'tap', activityId: 'deep', x: 0.9, y: 0.9 });
    expect(r.said().at(-1)).toBe('Not quite. It has teeth. Can you tap the bucket?');
    r.go({ on: 'spoken' }, { on: 'tap', activityId: 'deep', x: 0.2, y: 0.2 });
    expect(r.said().at(-1)).toBe('Yes, the bucket!');
    r.go({ on: 'spoken' }); // tracks: no box, taught without a check
    expect(r.said().at(-1)).toBe('Tracks roll on mud.');
    r.go({ on: 'spoken' }, { on: 'spoken' }, { on: 'taskDone', activityId: 'deep' });
    // Part one done, one part left: no question, the lesson goes there.
    expect(r.said().at(-1)).toBe('Here is how dirt moves.');
    r.go({ on: 'spoken' }, { on: 'taskDone', activityId: 'steps' });
    expect(r.said().at(-1)).toBe('Let us load the truck.');
    r.go({ on: 'spoken' }, { on: 'taskDone', activityId: 'game' });
    expect(r.said().at(-1)).toBe('Great digging, bye!');
  });

  it('back on the map, the rest is offered; a tile tap or spoken choice goes there', () => {
    const three: LessonPlan = { ...plan, tiles: [...plan.tiles.slice(0, 1), { title: 'Move the dirt', activityIds: ['steps'], wonder: 2 }, { title: 'Load it', activityIds: ['game'], wonder: -1 }] };
    const r = runner();
    r.go({ on: 'plan', plan: three }, { on: 'spoken' }, { on: 'spoken' }, { on: 'spoken' }, { on: 'picked', activityId: 'brief', index: 2, text: 'Where does dirt go?' });
    expect(r.said().at(-1)).toBe('Here is how dirt moves.');
    r.go({ on: 'spoken' }, { on: 'taskDone', activityId: 'steps' });
    expect(r.said().at(-1)).toBe('What next? Tap it!');
    expect(r.boards().at(-1)).toEqual({ show: 'map', lit: null });
    r.go({ on: 'said', text: 'the truck one' });
    expect(r.all.at(-1)).toMatchObject({ do: 'askMove', said: 'the truck one', choices: [{ activityId: 'deep', label: 'Meet the digger' }, { activityId: 'game', label: 'Load it' }] });
    r.go({ on: 'move', move: { move: 'go_to', activityId: 'game', say: 'Trucks it is!' } });
    expect(r.said().at(-1)).toBe('Trucks it is! Let us load the truck.');
    r.go({ on: 'spoken' }, { on: 'taskDone', activityId: 'game' }, { on: 'tile', index: 0 });
    expect(r.said().at(-1)).toBe('Look at this digger.');
  });

  it('a card tapped before the plan is acted on at once, and the plan picks up there', () => {
    const r = runner();
    r.go({ on: 'picked', activityId: 'brief', index: 1, text: 'What makes a backhoe different?' });
    expect(r.all.at(-1)).toEqual({ do: 'askMove', said: '', pickedWonder: 'What makes a backhoe different?' });
    r.go({ on: 'move', move: { move: 'go_to', activityId: 'deep', say: 'A backhoe digs with an arm at the back.' } });
    expect(r.said().at(-1)).toBe('A backhoe digs with an arm at the back.');
    expect(r.boards().at(-1)).toEqual({ show: 'activity', id: 'deep', zoom: null });
    r.go({ on: 'spoken' }, { on: 'plan', plan });
    expect(r.said().at(-1)).toBe('Look at this digger.');
  });

  it('"next" is never praised: it moves on', () => {
    const r = runner();
    r.go({ on: 'plan', plan }, { on: 'spoken' }, { on: 'spoken' }, { on: 'spoken' }, { on: 'picked', activityId: 'brief', index: 0, text: 'x' },
      { on: 'spoken' }, { on: 'parts', activityId: 'deep', boxes: [bucket] }, { on: 'spoken' }, { on: 'spoken' }, { on: 'said', text: 'continue please' });
    expect(r.all.at(-1)).toMatchObject({ do: 'askMove', waiting: { ask: 'Can you tap the bucket?' } });
    r.go({ on: 'move', move: { move: 'next', say: 'Okay!' } });
    expect(r.said().at(-1)).toBe('Okay! Tracks roll on mud.');
  });
});
