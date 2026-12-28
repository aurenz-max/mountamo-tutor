/**
 * The lesson director against the real model, on the excavator lesson Chris ran on 2026-12-27. Off unless
 * LUMINA_DIRECTOR_PROBE=1 and an OpenAI key is set; cents a run, under the director's own daily limit and the automated cap.
 * Prints the plan and each move for a person to read, and holds the moves to what the excavator run got wrong.
 *   LUMINA_AGENT=1 LUMINA_HOME_SERVER=yes LUMINA_DIRECTOR_PROBE=1 npx vitest run src/components/lumina/service/director/director.live.test.ts
 * LUMINA_DIRECTOR_PICTURE=<a jpeg of the lesson's first picture> also boxes its parts.
 */
import { appendFileSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/authApiClient', () => ({ authApi: {} }));
import { DIRECTOR_LABEL, nextMove, prepareLesson } from './director';
import { findParts } from './pictureParts';
import { lessonPlanProblems, type DirectorActivity, type LessonPlan } from './plan';
import { spentOnToday } from '../spend/spendMeter';

const live = process.env.LUMINA_DIRECTOR_PROBE === '1' && !!process.env.OPENAI_API_KEY;
/** LUMINA_DIRECTOR_OUT=<file>: every plan and move is also written there (vitest hides console output). */
const show = (...parts: unknown[]) => {
  const text = parts.map(p => (typeof p === 'string' ? p : JSON.stringify(p, null, 1))).join(' ');
  console.log(text);
  if (process.env.LUMINA_DIRECTOR_OUT) appendFileSync(process.env.LUMINA_DIRECTOR_OUT, text + '\n');
};

/** The excavator lesson as the child met it (Chris's screenshot and the session log), in words. */
export const EXCAVATOR: DirectorActivity[] = [
  { id: 'brief', kind: 'curator-brief', title: 'Meet Two Hardworking Machines', task: false,
    content: 'Big idea: excavators loosen and lift earth, and dump trucks carry it away. Picture: an excavator digging next to a dump truck. I wonder: how does an excavator dig into hard ground? How does a dump truck unload? What happens to the soil after it is moved?' },
  { id: 'obj1-machine-parts-deep-dive', kind: 'deep-dive', title: 'Two Machines at Work', task: true,
    content: 'Sections: Two Machines at Work; The Excavator; The Dump Truck. Picture: an orange excavator with its arm reaching down and its bucket in a pile of dirt, next to a yellow dump truck with its bed tipped up. The excavator sits on tracks, has a cab where the driver sits, a long arm and a bucket with teeth that scoops dirt. The dump truck has big wheels, a cab, and a bed that holds the dirt and tips up to pour it out. Ends with a check: match each part to its machine.' },
  { id: 'obj1-machine-parts-cards', kind: 'concept-card-grid', title: 'Machine Parts', task: true,
    content: 'Cards: Bucket (scoops and carries dirt), Arm (reaches down and lifts), Tracks (let the excavator roll over bumpy, muddy ground), Dump bed (holds the load and tips up), Wheels (carry the truck along the road). Then a "which card?" round.' },
  { id: 'obj2-soil-moving-steps', kind: 'how-it-works', title: 'How Soil Gets Moved', task: true,
    content: 'Steps: 1 The excavator digs with its bucket. 2 It lifts the dirt and swings around. 3 It dumps the dirt into the truck bed. 4 The truck drives away and tips its bed to pour the dirt out. Then put the steps in order.' },
  { id: 'obj2-load-the-truck', kind: 'construction-site-diorama', title: 'Load the Truck', task: true,
    content: 'A game: the truck can carry 18 tons; one scoop of sand weighs 3 tons; fill the truck as full as it can safely go, then send it.' },
];

describe.skipIf(!live)('lesson director (live)', () => {
  let plan: LessonPlan | null = null;

  it('plans the excavator lesson within the rules', async () => {
    const reply = await prepareLesson({ topic: 'Excavators and dump trucks', gradeLevel: 'K', activities: EXCAVATOR });
    show(reply);
    expect(reply.result).not.toBeNull();
    plan = reply.result;
    expect(lessonPlanProblems(plan, EXCAVATOR)).toEqual([]);
  }, 120_000);

  const waiting = { ask: 'Which part scoops up the dirt? Tap it!', teach: 'The bucket has sharp teeth that bite into the dirt and scoop it up.', part: 'bucket' };
  const recent = ['Pip: The bucket has sharp teeth that bite into the dirt and scoop it up.', 'Pip: Which part scoops up the dirt? Tap it!'];
  const cases: Array<[string, Partial<{ waiting: typeof waiting }>, (m: string) => boolean]> = [
    ['Continue, please.', { waiting }, m => m !== 'right'],
    ["Hey, what's next, please?", { waiting }, m => m !== 'right'],
    ['The bucket!', { waiting }, m => m === 'right'],
    ['The wheels.', { waiting }, m => m === 'miss'],
    ['Why is it yellow?', { waiting }, m => m === 'answer'],
    ["What's next?", {}, m => m === 'next'],
  ];
  for (const [said, more, ok] of cases) {
    it(`answers "${said}"`, async () => {
      const reply = await nextMove({ topic: 'Excavators and dump trucks', activities: EXCAVATOR, activityId: 'obj1-machine-parts-deep-dive', recent, said, ...more });
      show(said, '->', reply);
      expect(reply.result).not.toBeNull();
      expect(ok(reply.result!.move)).toBe(true);
    }, 30_000);
  }

  it.skipIf(!process.env.LUMINA_DIRECTOR_PICTURE)('boxes the parts of the first picture', async () => {
    const data = readFileSync(process.env.LUMINA_DIRECTOR_PICTURE!).toString('base64');
    const parts = await findParts({ mimeType: 'image/jpeg', data }, ['bucket', 'arm', 'tracks', 'cab', 'dump bed', 'wheels']);
    show(parts);
    expect(parts.length).toBeGreaterThanOrEqual(5);
  }, 60_000);

  it('reports what it spent', () => { show(`director spent today: $${spentOnToday(DIRECTOR_LABEL).toFixed(4)}`); });

  it('a tapped wonder goes to the activity that answers it, starting on the idea', async () => {
    for (const [wonder, want] of [['How does a dump truck unload?', 'obj2-soil-moving-steps'], ['How does an excavator dig into hard ground?', 'obj1-machine-parts-deep-dive']] as const) {
      const reply = await nextMove({ topic: 'Excavators and dump trucks', activities: EXCAVATOR, activityId: 'brief', recent: [], said: '', pickedWonder: wonder });
      show('WONDER', wonder, reply);
      expect(reply.result?.move).toBe('go_to');
      show('wanted', want, 'got', reply.result && 'activityId' in reply.result ? reply.result.activityId : null);
    }
  }, 60_000);

  // LUMINA_DIRECTOR_PREPARE=<a saved prepare request (JSON)>: plans that lesson and prints the time and the plan.
  it.skipIf(!process.env.LUMINA_DIRECTOR_PREPARE)('plans a saved lesson', async () => {
    const req = JSON.parse(readFileSync(process.env.LUMINA_DIRECTOR_PREPARE!, 'utf8'));
    const reply = await prepareLesson(req);
    show('SAVED LESSON', process.env.LUMINA_DIRECTOR_PLAN_MODEL ?? 'smart', reply);
    expect(reply.result).not.toBeNull();
  }, 120_000);
});
