import 'server-only';
import type { FunctionDeclaration } from '../aiProvider/aiTypes';
import { runAsk } from '../agent-kit/askLoop';
import { aiAllowed } from '../aiProvider/router';
import { AIBudgetError, currentSource, spentOnToday, withSpendSource } from '../spend/spendMeter';
import { lessonPlanProblems, moveProblems, MAX_WORDS, type DirectorActivity, type DirectorMove, type LessonPlan } from './plan';

/**
 * The lesson director: the part of a Live lesson that decides. It plans the lesson once at the start (what to teach in each
 * activity, which part of the picture each idea is about, how to check it with a tap) and then answers whatever the child
 * says. It never talks to the child itself: Pip says its lines, and code judges the taps. Design and why:
 * the "Lesson director" doc (2026-12-27). Every plan passes `plan.ts`'s checks; one that fails goes back once with the reasons.
 */
export const DIRECTOR_LABEL = 'lesson-director';
export const directorDailyUsd = (): number => Number(process.env.LUMINA_DIRECTOR_DAILY_USD || 2);

const S = (type: string, more: Record<string, unknown> = {}) => ({ type, ...more });
const line = (description: string) => S('STRING', { description });

const VOICE = `Pip's lines are spoken to a child of about five who cannot read yet. Each line is at most ${MAX_WORDS} words, in short plain
sentences, warm and lively, in Pip's own words: never read the activity's text out, and never talk about the app, the screen, sections,
buttons, scrolling or what you are about to do. Talk about the thing itself (the bucket, the truck), as a teacher pointing at a picture would.`;

const PLAN_RULES = `You plan a whole lesson for one child. The app shows one activity at a time, each with its own picture. For each activity,
pick the key ideas (0 to 4) a child of five should leave with, each about one part of that activity's picture that a child could tap
(the bucket, the wheels, the cab), in the order a teacher would teach them. Teach each idea ONCE in the whole lesson: a later activity
teaches only what is new in it (a step, a new part, how two things work together), and an activity that only practises what was
already taught gets no points and goes straight to its task. Only name a part the activity's own picture shows. For each idea write:
- part: the thing in the picture, in two or three plain words, as you would name it to find it in the picture;
- teach: the idea in one or two short sentences that name the part and give a real detail (what it does, why it matters). No question;
- ask: one question the child answers by tapping that part ("Which part scoops up the dirt? Tap it!"). Make them think: ask by what
  it does or what it is for, not by repeating the name you just said, and never ask back the teach line;
- right: yes, plus one line of why or a small new fact. No question;
- miss: kind, no praise, and the idea again another way ("That's the cab, where the driver sits. The bucket is the big scoop at the end of the arm."). No question.
Also: open, one line when the activity arrives ("Now let's meet the dump truck!"); handOver, one line before the child does the
activity's own task when it has one ("Now you try: put the steps in order!"), else "". A curator-brief with "I wonder" cards
has the task of tapping the card the child wonders about most: its handOver invites that ("Which one do you wonder about? Tap it!"),
and the app then goes to the activity that answers it. hello starts the lesson (one line, may ask
the child's name or nothing); bye ends it in one line.
${VOICE}
Plan every activity once, in the order given. End by calling plan.`;

const MOVE_RULES = `You run a lesson for one child of about five, through Pip, the voice tutor, who says exactly the line you write.
The child just said something. Decide the one next move:
- answer: they asked or said something off the plan. Answer it in one or two short sentences, kindly and truly, then bring them back
  to what is on screen. If a question is waiting for them, end by asking it again.
- right / miss: a question is waiting and their words answer it. Judge it against the idea: right gets yes and why, miss gets the
  idea again another way with no praise. Only when a question is waiting. "next", "continue", "what's next" or "I don't know" answer
  nothing: never call those right.
- next: they want to move on, or the activity is done; say one short line, and the app goes on with the plan.
- go_to: they ask for a different activity of the lesson by what it shows; say one short line.
When pickedWonder is set, the child did not speak: they tapped an "I wonder" card at the start of the lesson. Answer with go_to the
activity whose content best answers that wonder, and a say that starts on the idea at once in one or two short sentences (what the
wonder is really about, one real detail) and ends by inviting them to look ("Let's find out!"). No question, no praise.
${VOICE}
End by calling move.`;

const PLAN_DECL: FunctionDeclaration = {
  name: 'plan',
  description: 'The whole lesson plan. Code checks every line; a plan with problems comes back once with them.',
  parameters: S('OBJECT', { required: ['hello', 'activities', 'bye'], properties: {
    hello: line('The first line of the lesson'),
    activities: S('ARRAY', { items: S('OBJECT', { required: ['activityId', 'open', 'points', 'handOver'], properties: {
      activityId: line('The activity id, exactly as given'),
      open: line('One line when the activity arrives. No question'),
      points: S('ARRAY', { items: S('OBJECT', { required: ['part', 'teach', 'ask', 'right', 'miss'], properties: {
        part: line('The thing in the picture, two or three plain words'),
        teach: line('The idea, naming the part, one real detail. No question'),
        ask: line('One question the child answers by tapping the part'),
        right: line('Yes, and one line of why'),
        miss: line('Kind, no praise, the idea again another way'),
      } }) }),
      handOver: line('One line before the activity\'s own task, or "" when it has none'),
    } }) }),
    bye: line('The last line of the lesson'),
  } }) as FunctionDeclaration['parameters'],
};

const MOVE_DECL: FunctionDeclaration = {
  name: 'move',
  description: 'The one next move and the line Pip says. Code checks it.',
  parameters: S('OBJECT', { required: ['move', 'say'], properties: {
    move: S('STRING', { enum: ['answer', 'right', 'miss', 'next', 'go_to'] }),
    say: line('What Pip says, exactly'),
    activityId: line('go_to only: the activity id'),
    why: line('Why this move, in a few words, for the people who read the lesson log (never said aloud)'),
  } }) as FunctionDeclaration['parameters'],
};

export interface PrepareRequest { topic: string; gradeLevel: string; activities: DirectorActivity[] }
export interface MoveRequest {
  topic: string;
  activities: DirectorActivity[];
  /** The activity on screen. */
  activityId: string;
  /** The question waiting for the child, if any, with the idea it checks and the part to tap. */
  waiting?: { ask: string; teach: string; part: string };
  /** The last few lines, oldest first: "Pip: ..." and "Child: ...". */
  recent: string[];
  /** What the child just said. */
  said: string;
  /** The "I wonder" card the child tapped at the start, instead of words: the director goes to the activity that answers it. */
  pickedWonder?: string;
}

export type DirectorReply<T> = { result: T; usd: number; seconds: number } | { result: null; why: 'not allowed' | 'daily limit' | 'failed' | 'no answer' };

async function run<T>(tag: string, system: string, start: string, decl: FunctionDeclaration, take: (args: Record<string, unknown>) => string[],
  model: string, deadlineMs: number, signal?: AbortSignal): Promise<DirectorReply<T>> {
  // A child's words go only where the lock allows (`aiProvider/dataScope.ts`).
  if (!aiAllowed('learner')) return { result: null, why: 'not allowed' };
  if (spentOnToday(DIRECTOR_LABEL) >= directorDailyUsd()) return { result: null, why: 'daily limit' };
  try {
    const out = await withSpendSource(currentSource().source, DIRECTOR_LABEL, () => runAsk<T>({
      tag, model, system, start,
      nudge: `Call ${decl.name} now.`,
      tools: [],
      finish: { decl, take: (args, last) => {
        const problems = take(args);
        return !problems.length || last ? { done: args as T } : { again: { problems: problems.slice(0, 20), fix: `Fix these and call ${decl.name} again.` } };
      } },
      maxTurns: 3,
      deadlineMs,
      signal,
    }));
    console.log(`[director] ${tag}: ${out.turns} turns, ${out.seconds}s, $${out.usd.toFixed(4)}`);
    return out.result ? { result: out.result, usd: out.usd, seconds: out.seconds } : { result: null, why: 'no answer' };
  } catch (e) {
    console.warn(`[director] ${tag} failed`, e instanceof AIBudgetError ? e.message : e instanceof Error ? e.name : 'error');
    return { result: null, why: e instanceof AIBudgetError ? 'daily limit' : 'failed' };
  }
}

/** The plan for the whole lesson, made while the lesson opens. A plan still failing its checks after one fix is not used. */
export async function prepareLesson(req: PrepareRequest, signal?: AbortSignal): Promise<DirectorReply<LessonPlan>> {
  const start = JSON.stringify({ topic: req.topic, grade: req.gradeLevel, activities: req.activities });
  const reply = await run<LessonPlan>('DirectorPlan', PLAN_RULES, start, PLAN_DECL, a => lessonPlanProblems(a, req.activities),
    process.env.LUMINA_DIRECTOR_PLAN_MODEL || 'smart', 90_000, signal);
  if (reply.result && lessonPlanProblems(reply.result, req.activities).length) return { result: null, why: 'no answer' };
  return reply;
}

/** The next move after the child spoke. Fast: the child is waiting. */
export async function nextMove(req: MoveRequest, signal?: AbortSignal): Promise<DirectorReply<DirectorMove>> {
  const on = req.activities.find(a => a.id === req.activityId);
  const start = JSON.stringify({ topic: req.topic,
    // A wonder is matched against what each activity teaches, so the director sees the content of each.
    activities: req.activities.map(a => (req.pickedWonder ? { id: a.id, title: a.title, content: a.content.slice(0, 600) } : { id: a.id, title: a.title })),
    onScreen: on ? { id: on.id, title: on.title, content: on.content } : null, waiting: req.waiting ?? null,
    recent: req.recent.slice(-8), ...(req.pickedWonder ? { pickedWonder: req.pickedWonder } : { childSaid: req.said }) });
  const problems = (a: unknown) => [...moveProblems(a, req.activities, !!req.waiting),
    ...(req.pickedWonder && (a as { move?: unknown })?.move !== 'go_to' ? ['a picked wonder is answered with go_to the activity that answers it'] : [])];
  const reply = await run<DirectorMove>('DirectorMove', MOVE_RULES, start, MOVE_DECL, problems,
    process.env.LUMINA_DIRECTOR_MOVE_MODEL || 'fast', 12_000, signal);
  if (reply.result && problems(reply.result).length) return { result: null, why: 'no answer' };
  return reply;
}
