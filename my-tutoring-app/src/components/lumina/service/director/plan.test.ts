import { describe, expect, it } from 'vitest';
import { lessonPlanProblems, lineProblems, repairPlan, moveProblems, type DirectorActivity, type LessonPlan } from './plan';
import { partAt, validBoxes } from './partBoxes';

const ACTS: DirectorActivity[] = [
  { id: 'dive', kind: 'deep-dive', title: 'Two Machines', content: 'excavator and dump truck', task: true },
  { id: 'cards', kind: 'concept-card-grid', title: 'Parts', content: 'bucket, arm', task: true },
];
const point = (part: string) => ({ part, teach: `The ${part} scoops up dirt with sharp teeth.`, ask: 'Which part digs into the ground? Tap it!',
  right: 'Yes! Its teeth bite into the dirt.', miss: `That's the cab. The ${part} is the scoop at the end of the arm.` });
const good = (): LessonPlan => ({ hello: 'Hi! Ready to dig?', bye: 'Bye, little builder!',
  tiles: [{ title: 'Two big machines', activityIds: ['dive'], wonder: 0 }, { title: 'The parts', activityIds: ['cards'], wonder: -1 }],
  mapLine: "We'll meet two big machines, then their parts.", chooseLine: 'Which one do you wonder about? Tap it!', againLine: 'What next? Tap it!',
  activities: [
  { activityId: 'dive', open: 'Look at these two big machines!', points: [point('bucket')], handOver: 'Now you match the parts!' },
  { activityId: 'cards', open: 'Here are the parts up close!', points: [], handOver: 'Now pick the right card!' },
] });

describe('lesson plan checks', () => {
  it('passes a plan that keeps every rule, and one that skips teaching where it was already taught', () => {
    expect(lessonPlanProblems(good(), ACTS)).toEqual([]);
  });

  it('refuses what the excavator run did: instructions aloud, long turns, many questions, praise after a miss', () => {
    expect(lineProblems('Teach At the Worksite from the picture, as facts dot howToTeach says.', 'teach').join()).toMatch(/talks about the app/);
    expect(lineProblems('Focus on the arm. What part digs? Where is the dirt? What does it lift?', 'ask', { question: 'one' }).join()).toMatch(/exactly one question/);
    expect(lineProblems(Array(30).fill('dig').join(' '), 'open').join()).toMatch(/30 words/);
    expect(lineProblems('Yes, you got the lifting part! Great job.', 'miss', { praise: false }).join()).toMatch(/praises/);
  });

  it('refuses an echo question, a missing activity, and an idea taught twice', () => {
    const echo = good();
    echo.activities[0].points[0] = { ...point('wheels'), teach: 'The wheels help the truck move.', ask: 'What do the wheels help the truck do?' };
    expect(lessonPlanProblems(echo, ACTS).join()).toMatch(/repeats the teach line/);
    const missing = good();
    missing.activities.pop();
    expect(lessonPlanProblems(missing, ACTS).join()).toMatch(/every activity once/);
    const twice = good();
    twice.activities[1].points = [point('the bucket')];
    expect(lessonPlanProblems(twice, ACTS).join()).toMatch(/taught in dive and again in cards/);
  });

  it('judges right or miss only while a question waits', () => {
    expect(moveProblems({ move: 'right', say: 'Yes! The bucket digs.' }, ACTS, true)).toEqual([]);
    expect(moveProblems({ move: 'right', say: 'Yes! The bucket digs.' }, ACTS, false).join()).toMatch(/nothing can be judged/);
    expect(moveProblems({ move: 'miss', say: 'Great job! The bucket digs.' }, ACTS, true).join()).toMatch(/praises/);
    expect(moveProblems({ move: 'go_to', activityId: 'nowhere', say: 'Off we go!' }, ACTS, false).join()).toMatch(/activityId must be/);
  });
});

describe('picture parts', () => {
  it('keeps sane boxes of asked parts and finds the smallest part under a tap', () => {
    const boxes = validBoxes([
      { name: 'Arm', found: true, x: 0.21, y: 0.09, w: 0.31, h: 0.5 },
      { name: 'bucket', found: true, x: 0.4, y: 0.57, w: 0.125, h: 0.2 },
      { name: 'sky', found: true, x: 0, y: 0, w: 1, h: 1 },
      { name: 'cab', found: false, x: 0.8, y: 0.4, w: 0.15, h: 0.24 },
      { name: 'wheels', found: true, x: 0.9, y: 0.6, w: 0.5, h: 0.2 },
    ], ['arm', 'bucket', 'cab', 'wheels']);
    expect(boxes.map(b => b.name)).toEqual(['arm', 'bucket']);
    expect(partAt(boxes, 0.45, 0.6)?.name).toBe('bucket');
    expect(partAt(boxes, 0.3, 0.2)?.name).toBe('arm');
    expect(partAt(boxes, 0.9, 0.9)).toBeNull();
  });

  it('checks the map, and a repair keeps every good line instead of losing the plan', () => {
    const bad = good();
    bad.tiles = [{ title: 'Everything', activityIds: ['cards', 'dive'], wonder: 0 }];
    bad.activities[0].open = 'Click the button on the screen.';
    expect(lessonPlanProblems(bad, ACTS).join()).toMatch(/tiles/);
    const fixed = repairPlan(bad, ACTS);
    expect(lessonPlanProblems(fixed, ACTS)).toEqual([]);
    expect(fixed.activities[0].points).toHaveLength(1);
    expect(fixed.activities[0].open).toBe("Let's look at Two Machines.");
    expect(fixed.tiles.map(t => t.activityIds)).toEqual([['dive'], ['cards']]);
  });
});

describe('a plan on a stage (one drawing with named parts)', () => {
  const stage = { thing: 'excavator', parts: [{ name: 'Bucket', tells: '' }, { name: 'Tracks', tells: '' }, { name: 'Cab', tells: '' }] };
  const staged = (): LessonPlan => { const p = good(); p.tiles[0].part = 'Bucket'; p.tiles[1].part = 'Tracks'; p.activities[1].points = [{ ...point('tracks'), ask: 'Which part rolls it along? Tap it!' }]; return p; };

  it('passes when every point and tile names a drawn part its activities teach', () => {
    expect(lessonPlanProblems(staged(), ACTS, stage)).toEqual([]);
  });

  it('refuses a part the drawing lacks, an ask that names its answer, and a tile whose part its activities never teach', () => {
    const p = staged();
    p.activities[0].points = [{ ...point('bucket'), ask: 'Can you tap the bucket?' }];
    p.activities[1].points = [point('boom')];
    p.tiles[1].part = 'Cab';
    const problems = lessonPlanProblems(p, ACTS, stage).join(' | ');
    expect(problems).toMatch(/ask names "bucket"/);
    expect(problems).toMatch(/"boom" is not on the drawing/);
    expect(problems).toMatch(/tile 2 part "Cab" is not taught/);
    const fixed = repairPlan(p, ACTS, stage);
    expect(fixed.activities[0].points).toEqual([]);
    expect(fixed.tiles.map(t => t.part)).toEqual([undefined, undefined]);
  });
});
