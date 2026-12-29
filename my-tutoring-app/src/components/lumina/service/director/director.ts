import 'server-only';
import type { FunctionDeclaration } from '../aiProvider/aiTypes';
import { runAsk } from '../agent-kit/askLoop';
import { aiAllowed } from '../aiProvider/router';
import { AIBudgetError, currentSource, spentOnToday, withSpendSource } from '../spend/spendMeter';
import { lessonPlanProblems, lineProblems, repairPlan, moveProblems, MAX_WORDS, PRAISE, type DirectorActivity, type DirectorMove, type LessonPlan } from './plan';
import type { LessonStage } from './stage';
import { asHeard, noteVerdict } from './praise';
import { readLineProblems, type ChildReading } from '../learner/printCheck';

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
- ask: one question the child answers by tapping that same part (never a question about another part) ("Which part scoops up the dirt? Tap it!"). Make them think: ask by what
  it does or what it is for, not by repeating the name you just said, and never ask back the teach line;
- right: yes, plus one line of why or a small new fact. No question;
- miss: kind, no praise, and the idea again another way ("That's the cab, where the driver sits. The bucket is the big scoop at the end of the arm."). No question.
Also: open, one line when the activity arrives ("Now let's meet the dump truck!"); handOver, one line before the child does the
activity's own task when it has one ("Now you try: put the steps in order!"), else "". A curator-brief with "I wonder" cards
has the task of tapping the card the child wonders about most: its handOver invites that ("Which one do you wonder about? Tap it!"),
and the app then goes to the activity that answers it. hello starts the lesson (one line, may ask
the child's name or nothing); bye ends it in one line.
${VOICE}
The lesson is a sit-down session, not a page: Pip says hello, says what is coming while the map of the lesson's parts lights up
(mapLine), then offers the opening's "I wonder" cards (chooseLine); the child picks one and the lesson goes to that part. So:
- tiles: group every activity except the curator-brief into 2 to 4 parts, in lesson order, each with a plain title (use the brief's
  roadmap words when they fit) and the "I wonder" card it answers best (each card to one part at most, -1 when none fits);
- mapLine names the parts in one short sentence ("We'll meet the machines, see how the boom digs, and load a truck.");
- againLine, back on the map after a part, offers the rest.
The curator-brief activity gets an open line and no points: the map and the cards are its screen.
When a stage is given, the board is ONE drawing of the lesson's thing that stays for the whole lesson, and its parts are listed:
- every point's part is one of the stage's parts, by its exact name; teach each part once, in the order a teacher would;
- every tile has a part: the stage part that part of the lesson is about (each tile a different part). The roadmap is the
  teaching: mapLine names those parts as each lights up on the drawing ("We'll find the arm, see the bucket scoop, and ride on
  the tracks."), and a tile's "I wonder" card sits beside its part;
- an ask never says the part's name (the child finds it by what it does).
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
When handTask is set, that is what the child has been asked to do with their hands, and only doing it counts. When their words answer it, do not
say whether they are right: be glad they told you, and invite them to do it ("Ooh, you have an idea! Tap it and let's see!").
When they ask what to do, or which one to tap, say handTask again in fresh, simpler words, with everything they choose between. Never tell them which
one it is, and never add the fact that settles it ("Tap the excavator, it has wide tracks" answers it for them), unless handTask itself names what to tap.
When choices are set, the child is choosing where to go: words that pick one ("the bucket one!", "the second", "trucks") get go_to
its activityId and one short line that starts on it. Words that pick none get answer, asking again which one.
When pickedWonder is set, the child did not speak: they tapped an "I wonder" card at the start of the lesson. Answer with go_to the
activity whose content best answers that wonder, and a say that starts on the idea at once in one or two short sentences (what the
wonder is really about, one real detail) and ends by inviting them to look ("Let's find out!"). No question, no praise.
${VOICE}
End by calling move.`;

const PLAN_DECL: FunctionDeclaration = {
  name: 'plan',
  description: 'The whole lesson plan. Code checks every line; a plan with problems comes back once with them.',
  parameters: S('OBJECT', { required: ['hello', 'tiles', 'mapLine', 'chooseLine', 'againLine', 'activities', 'bye'], properties: {
    hello: line('The first line of the lesson'),
    tiles: S('ARRAY', { items: S('OBJECT', { required: ['title', 'activityIds', 'wonder'], properties: {
      title: line('The part of the lesson in two to five plain words a child hears, e.g. "How the boom works"'),
      activityIds: S('ARRAY', { items: S('STRING', {}) }),
      wonder: S('INTEGER', { description: 'The "I wonder" card (0-based) that this part answers best, or -1' }),
      part: line('With a stage: the stage part this part of the lesson is about, by its exact name'),
    } }) }),
    mapLine: line('What is coming: names each part in order, one short sentence. No question'),
    chooseLine: line('Offers the "I wonder" cards: which one first? Tap it or say it. One question'),
    againLine: line('Back on the map after a part: what next? One question'),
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

export interface PrepareRequest { topic: string; gradeLevel: string; activities: DirectorActivity[]; /** The drawing on the board, when the lesson has one. */ stage?: LessonStage }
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
  /** The activity's own task, done by hand: words never finish it, so they are never called right. */
  handTask?: string;
  /** What the child can pick right now (the wonder cards, or the parts left on the map): words that pick one go there. */
  choices?: { activityId: string; label: string }[];
}

export type DirectorReply<T> = { result: T; usd: number; seconds: number; /** Problems a repair took out of the plan. */ repaired?: string[] } | { result: null; why: 'not allowed' | 'daily limit' | 'failed' | 'no answer' };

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
  const start = JSON.stringify({ topic: req.topic, grade: req.gradeLevel, activities: req.activities, ...(req.stage ? { stage: req.stage } : {}) });
  const reply = await run<LessonPlan>('DirectorPlan', PLAN_RULES, start, PLAN_DECL, a => lessonPlanProblems(a, req.activities, req.stage),
    // The quick model: the excavator lesson took it 6.7 s against 35 s on the reasoning model (12-28), and the child is
    // sitting there waiting; its plan read as well and passed the same checks.
    process.env.LUMINA_DIRECTOR_PLAN_MODEL || 'fast', 60_000, signal);
  if (!reply.result) return reply;
  const problems = lessonPlanProblems(reply.result, req.activities, req.stage);
  // Still failing after one fix: keep every good line and replace the bad ones, rather than lose the lesson.
  return problems.length ? { ...reply, result: repairPlan(reply.result, req.activities, req.stage), repaired: problems.slice(0, 12) } : reply;
}

/** The next move after the child spoke. Fast: the child is waiting. */
export async function nextMove(req: MoveRequest, signal?: AbortSignal): Promise<DirectorReply<DirectorMove>> {
  const on = req.activities.find(a => a.id === req.activityId);
  const start = JSON.stringify({ topic: req.topic,
    // A wonder is matched against what each activity teaches, so the director sees the content of each.
    activities: req.activities.map(a => (req.pickedWonder ? { id: a.id, title: a.title, content: a.content.slice(0, 600) } : { id: a.id, title: a.title })),
    onScreen: on ? { id: on.id, title: on.title, content: on.content } : null, waiting: req.waiting ?? null,
    ...(req.handTask ? { handTask: req.handTask } : {}), ...(req.choices?.length ? { choices: req.choices } : {}),
    recent: req.recent.slice(-8), ...(req.pickedWonder ? { pickedWonder: req.pickedWonder } : { childSaid: asHeard(req.said) }) });
  const problems = (a: unknown) => [...moveProblems(a, req.activities, !!req.waiting),
    ...(req.handTask && PRAISE.test(String((a as { say?: unknown })?.say ?? '')) ? ['handTask is done by hand: do not say their words are right, invite them to do it'] : []),
    ...(req.handTask && answersForThem(String((a as { say?: unknown })?.say ?? ''), req.handTask) ? ['say tells the child which one to tap: say handTask again instead, with everything they choose between'] : []),
    ...(req.pickedWonder && (a as { move?: unknown })?.move !== 'go_to' ? ['a picked wonder is answered with go_to the activity that answers it'] : [])];
  const reply = await run<DirectorMove>('DirectorMove', MOVE_RULES, start, MOVE_DECL, problems,
    process.env.LUMINA_DIRECTOR_MOVE_MODEL || 'fast', 12_000, signal);
  if (reply.result && problems(reply.result).length) return { result: null, why: 'no answer' };
  return reply;
}

const SPOKEN_RULES = `A child of about five just answered an activity's question out loud. You write Pip's reply, which Pip (the voice tutor)
says word for word. The same reply is then read by the app's judge, which records right or wrong from it, as it does for every spoken answer
in a lesson. So the reply must make the verdict plain in its first words:
- Right (the child's words give the expected answer, or mean it): start with "Yes" or "That's right", then name the answer back in a few words.
- Wrong: start with "Not quite" and give one short hint that sends the child back to the picture. Never say the answer.
- last is true: the question is over after your reply and the lesson goes on. Ask nothing and invite no other try. Right is as above. Wrong: start with
  "Not quite", then tell them the answer kindly, as something to know. Unclear, off the subject or silence: a kind word, then the answer.
- how is true: they had already got the answer right, and were asked how they knew. Anything they say is fine: start with "Yes" and name one thing they
  did, from their own words. For "I don't know", silence or something else entirely, start with "That's okay" and say what they got right ("That's okay! You made five."), never how they did it, since they did not tell you. Never ask again.
- When childSaid says the recording was listened to, that settles it: the right answer is right, and one that was something else is wrong
  (a letter's name for its sound: "Not quite. That's its name! What sound does it make?").
- They ask to stop or go on to something else instead of answering ("next!", "can we skip this one?"): set moveOn to true and say a kind word ("Okay! Let's do
  something new."). Only then: "next", "first" and "last" inside an answer or a story they tell are part of the answer.
- "I don't know", or they ask for help: start with "That's okay" and help them find it (where to look, how to start: "Touch each star and count with me."). Never the answer.
- Otherwise, you cannot tell what the child said, or it was a sound with no words, or what they said is not an answer to the question (a question, a story, "I like dogs"): no verdict; ask the question again in a few kind words.
Judge the meaning, not the spelling of the transcript ("for" may be "four"). ${VOICE}`;

const SPOKEN_DECL: FunctionDeclaration = {
  name: 'reply_to_answer',
  description: "Pip's reply to the child's spoken answer.",
  parameters: S('OBJECT', { properties: { line: line("Pip's whole reply, at most 20 words."),
    moveOn: S('BOOLEAN', { description: 'true only when the child asked to go on or stop instead of answering' }) }, required: ['line'] }) as FunctionDeclaration['parameters'],
};

export interface SpokenAnswerRequest {
  gradeLevel?: string;
  /** The activity's question, as the item states it. */
  task: string;
  /** The answer the item expects, when it has one. */
  expectedAnswer?: string;
  /** What the child said (the transcript). */
  heard: string;
  /** The question is over after this reply (`directedSpokenAnswer.ts`): it asks nothing. */
  last?: boolean;
  /** It asked how they knew an answer they had right: any words do. */
  how?: boolean;
}

const ANSWER_GIVEN = 'the child has not got it yet and still has a try: never say the answer; help them find it (where to look, how to start)';
/**
 * The reply tells the answer while the question is still open: "That's okay! There are five stars." to a first "I don't know"
 * (counting lesson, 2026-12-29). A reply that says yes names it, and so does the last one.
 */
export function givesAnswer(line: unknown, req: Pick<SpokenAnswerRequest, 'expectedAnswer' | 'last' | 'how' | 'task'>): boolean {
  const answer = req.expectedAnswer?.match(/^\s*["“]([^"”]+)["”]/)?.[1]?.trim();
  if (typeof line !== 'string' || !answer || req.last || req.how || /^\W*(?:yes|yeah|yep|that[’']s right|right|correct|exactly|you got it)\b/i.test(line)) return false;
  // "A" and "I" are words of their own, and any other single letter counts only as it is written.
  if (/^[ai]$/i.test(answer)) return false;
  const says = (text: string) => new RegExp(`(?<![\\w/])${answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w/])`, answer.length > 1 ? 'i' : '').test(text);
  // A word the question itself says is not given away by saying it again.
  return says(line) && !says(req.task);
}

/**
 * Under the lesson director Pip answers nothing on her own, so a spoken answer would wait for a verdict that never comes.
 * The director writes her reply instead, and the item's own judge reads it exactly as it reads the free tutor's
 * (DialogueObserver → apply_tutor_verdict): the boss path is unchanged, only who wrote the words differs.
 */
export async function replyToSpokenAnswer(req: SpokenAnswerRequest, signal?: AbortSignal): Promise<DirectorReply<{ line: string; moveOn?: boolean }>> {
  const start = JSON.stringify({ ...(req.gradeLevel ? { grade: req.gradeLevel } : {}), question: req.task, ...(req.expectedAnswer !== undefined ? { expectedAnswer: req.expectedAnswer } : {}), childSaid: asHeard(req.heard), ...(req.last ? { last: true } : {}), ...(req.how ? { how: true } : {}) });
  const problems = (a: unknown) => {
    const said = (a as { line?: unknown })?.line;
    return [...lineProblems(said, 'line', { question: req.last ? 'none' : 'any' }), ...(givesAnswer(said, req) ? [ANSWER_GIVEN] : [])];
  };
  const reply = await run<{ line: string; moveOn?: boolean }>('DirectorSpoken', SPOKEN_RULES, start, SPOKEN_DECL, problems,
    process.env.LUMINA_DIRECTOR_MOVE_MODEL || 'fast', 10_000, signal);
  if (reply.result && problems(reply.result).length) return { result: null, why: 'no answer' };
  return reply;
}

/** A true-or-false sentence or a question with its choices needs a little more room than one of Pip's own lines. */
export const NOTE_MAX_WORDS = 42;

const NOTE_RULES = `A child of about five who cannot read is working on an activity, and the activity has just sent notes about what
happened. The notes were written for a tutor: take the facts from them, and never say their instructions, tags or names. You write
the one thing Pip (the voice tutor) says now, which she says word for word. Shown as notes, oldest first:
- A question, check or task has just come up: introduce it in a few words, ask it in full in short plain words that keep its meaning,
  and say how to answer it ("Here's a true or false one. A backhoe has two buckets. Is that true, or false? Tap one!"). Never hint at the answer.
  When the child also just tapped something, the question comes first: leave the rest out.
- The child's answer was right: start with praise that fits ("Yes! Great job!"), then name what they got right in the
  task's own idea, in a few words ("The excavator has the long arm!", never "You picked the right one").
  Never say a false thing: when they rightly said no, false or thumbs down, the sentence they judged is NOT true, so say so ("Yes! Great job! A
  backhoe does not have tracks!").
- The answer was right AND the next question has come up: both, in one line: two or three words of praise, then the next question asked in full
  and how to answer it ("Yes! Great job! Next one: a backhoe digs with its front bucket. Thumbs up or thumbs down?").
- The answer was wrong: start with "Not quite", give one short hint about THIS task that sends the child back to look, and
  invite another try. task is what they were asked: hint from it and from what the notes say they did (asked for two chicks, put one: "Not quite.
  Count the chicks. We need two!"). Use its words for things, not the notes'. Never say or
  give away the answer, even when a note has it. Never praise.
- missesInARow is there: they have missed that many times running, and you decide whether to go on. Set stop to true when more tries here would
  only wear them out: then the line starts with "Not quite", tells them the one thing that makes it easier to see, and does not invite another
  try ("Not quite. Two chicks means one, and one more. That was a tricky one!"). Set stop to false when they are getting closer.
- The child tapped or opened something to learn about it: teach one real thing about it in one short sentence, naming it. When a note says
  what to tap next, end by inviting that.
- The note asks for something to be read aloud: say those words, shortened only if they are too long.
- The activity has just opened: one short line that tells the child what to do first.
- The child has stopped partway: one short, kind nudge toward what they are doing. When the note says what is on the board and when it is right, look for
  yourself: with something there that does not belong, never cheer and never say to keep going. Say which one it is and why it does not fit, and
  invite another try ("Dog starts with d. Which ones start like sun?"). Never name what does belong.
- Everything is finished, or a note only reports a setting or a step that needs no words: "" (the lesson goes on by itself).
At most ${NOTE_MAX_WORDS} words, fewer whenever that is enough: one or two short, warm sentences about the thing itself. Never talk
about the app, the screen, sections, activities or buttons. Never ask the child to point at, find or say anything the notes do not say they can do
(a request nobody can answer): a note's own suggestion to ask a pointing question is not for you. recent is what was said just before: never say the same thing twice.
End by calling say.`;

const NOTE_DECL: FunctionDeclaration = {
  name: 'say',
  description: 'What Pip says now.',
  parameters: S('OBJECT', { properties: { line: line("Pip's whole line, or an empty string when nothing needs saying."),
    stop: S('BOOLEAN', { description: 'Only when missesInARow is given: true ends this activity here, false gives another try' }) }, required: ['line'] }) as FunctionDeclaration['parameters'],
};

export interface NoteRequest {
  gradeLevel?: string;
  /** The activity on the board. */
  activity: { kind: string; title: string };
  /** What it just told the tutor, oldest first. */
  notes: string[];
  /** What the child was asked to do, as Pip said it, for an activity with a task on the board. */
  task?: string;
  /** How the activity judged the child's answer, when there was one. */
  answer?: 'right' | 'wrong';
  /** Given once the child has missed several times running, where the lesson can go on without this activity: the tutor may stop it. */
  missesInARow?: number;
  recent: string[];
}

/** What is wrong with a line for these notes. A right answer not praised yet must be praised, and a wrong one never is. */
export function noteLineProblems(said: unknown, req: Pick<NoteRequest, 'notes' | 'answer'> & { recent?: readonly string[] }): string[] {
  const verdicts = req.notes.map(noteVerdict);
  const wrong = req.answer === 'wrong' || (!req.answer && verdicts.includes(false)), right = !wrong && (req.answer === 'right' || verdicts.includes(true));
  if (typeof said !== 'string') return ['line must be a string'];
  if (!said.trim()) return wrong ? ['the answer was wrong: say so kindly and invite another try'] : right ? ['the answer was right: praise it'] : [];
  const out = lineProblems(said, 'line', { question: 'any', max: NOTE_MAX_WORDS, ...(wrong ? { praise: false } : {}) });
  if (!right && req.recent?.slice(-6).some(r => r.replace(/^Pip: /, '').trim() === said.trim())) out.push('that was just said word for word: say it another way');
  if (right && !PRAISE.test(said)) out.push('the answer was right and nobody has said so yet: start with praise');
  return out;
}

/**
 * Under the lesson director Pip is told nothing and says only exact lines, so an activity's own notes (a question came up,
 * an answer was right) used to be dropped, and every activity that teaches through them was silent (Chris's comparison panel,
 * 2026-12-28). The director turns them into Pip's line. The activity has already judged the answer; this only words it.
 */
export async function sayForNotes(req: NoteRequest, signal?: AbortSignal): Promise<DirectorReply<{ line: string }>> {
  const start = JSON.stringify({ ...(req.gradeLevel ? { grade: req.gradeLevel } : {}), activity: req.activity, ...(req.task ? { task: req.task } : {}), notes: req.notes,
    ...(req.answer ? { answer: req.answer } : {}), ...(req.missesInARow ? { missesInARow: req.missesInARow } : {}), recent: req.recent.slice(-6) });
  const problems = (a: unknown) => noteLineProblems((a as { line?: unknown })?.line, req);
  const reply = await run<{ line: string; stop?: boolean }>('DirectorNote', NOTE_RULES, start, NOTE_DECL, problems,
    process.env.LUMINA_DIRECTOR_MOVE_MODEL || 'fast', 10_000, signal);
  if (reply.result && problems(reply.result).length) return { result: null, why: 'no answer' };
  return reply;
}

const READY_MAX_WORDS = 18;
const READY_RULES = `A child of about five who cannot read has a task in front of them and has not answered yet. You write now what Pip (the voice tutor)
will say the moment they answer, so she never keeps them waiting. The activity judges the answer; you only word both cases. She says the
line word for word.
- answer: the expected answer, or what is so on the board once the task is right. It is true, so take every fact from it, above all in right, and never
  say another ("The shell that says aaa is on the board" for apple: "Yes! Apple starts with aaa!", never sss). Take the fact, not its wording: the child wants to hear the idea, never where a piece is ("is on the board").
- right: said when they get it. Start with praise that fits ("Yes! Great job!"), then name what they got right in the task's own idea in a few
  words ("The bucket scoops the dirt!", never "You picked the right one"). Say only what is surely true from
  the task, answer and shown (what is on the board). For a true or false one, name the true fact shown gives ("An excavator rolls on tracks!"); when nothing
  shown settles it, praise how they looked or thought and say nothing about which answer it was. With no answer given, you do not know the right order
  or grouping: name none ("You put the party in order!", never which came first).
- wrong: said when they miss. Start with "Not quite", then one short hint about THIS task that sends them back to look, and invite another try.
  Never say or give away the answer, never praise. For a true or false one, never speak of its sentence as if it were so ("Look at the wheels" when
  it has none): send them to the part to look at ("Look under it. What does it roll on?"). When missed is there, it is what they just did: hint from that ("You put one chick. We need two!"),
  a different way from what recent already said.
- taps: when there are named things to tap (choices, or what shown lists): for up to six that are surely not the answer, by the exact name, the line for tapping it by mistake: say what it is, with one thing it is
  for, then the task again in its own words (task "Tap the bucket.": "That's the cab, where the driver sits. Tap the bucket!"; task "Which part
  scoops the dirt?": "That's the cab, where the driver sits. Which part scoops the dirt?"). Never name the answer the task leaves for them to find. Leave out the answer, and any you are not sure of.
- help: said when the child says they don't know, or asks what to do, before any answer. One easy first step on THIS task, as a teacher beside them would
  say it ("Let's touch each side and count. How many sides does it have?"), never the answer, never which one to tap, no praise.
Each line is one or two short, warm sentences, at most ${READY_MAX_WORDS} words, about the thing itself. No question except the task's own. Never talk about the
app, the screen, sections, activities or buttons, and never ask for anything the task does not ask. End by calling ready.`;

const READY_DECL: FunctionDeclaration = {
  name: 'ready',
  description: "Pip's lines for the child's next answer.",
  parameters: S('OBJECT', { required: ['right', 'wrong'], properties: {
    right: line('Said when the answer is right'),
    wrong: line('Said when it is not'),
    help: line('Said when the child does not know what to do'),
    taps: S('ARRAY', { items: S('OBJECT', { required: ['name', 'line'], properties: { name: line('The thing, by its exact name'), line: line('Said when it is tapped by mistake') } }) }),
  } }) as FunctionDeclaration['parameters'],
};

export interface ReadyRequest {
  gradeLevel?: string;
  activity: { kind: string; title: string };
  /** What the child was just asked, as Pip says it, or the activity's note about it. */
  task: string;
  answer?: string;
  /** What there is to tap, by name. */
  choices?: string[];
  /** What the child did when they just missed this task. */
  missed?: string;
  /** What the activity says is on its board. */
  shown?: string;
  recent: string[];
  /** How well this child reads: no line may tell a child who cannot read to read. */
  child?: ChildReading;
}
export interface ReadyLines { right: string; wrong: string; help?: string; taps?: { name: string; line: string }[] }

/** "Tap the bucket!" after a wrong tap on "Which part scoops the dirt?" is the answer (lab run, 12-28): a line sends the child only to what the task names. */
const SENDS_TO = /\b(?:tap|find|touch|pick|choose) the ([a-z]+)/gi;
const NO_NAME = new Set(['one', 'ones', 'part', 'parts', 'thing', 'things', 'picture', 'pictures', 'machine', 'place', 'spot', 'right', 'other', 'word', 'number', 'shape', 'answer']);
const givesAway = (said: string, task: string): string | undefined =>
  Array.from(said.matchAll(SENDS_TO), m => m[1].toLowerCase()).find(w => !NO_NAME.has(w) && !new RegExp(`\\b${w}\\b`, 'i').test(task));

/**
 * A child who asks "which one do I need to tap?" was told "Tap the excavator picture, it has wide tracks" (Chris's run, 12-28): the
 * answer, for a task that asks which has the tracks. Sending them to a thing is right only when the task does so itself, or to all it offers.
 */
export const answersForThem = (said: string, task: string): string | undefined =>
  Array.from(said.matchAll(/\b(?:tap|find|touch|pick|choose) the ([a-z]+)\b(?! or\b|,? (?:[a-z]+ )?or\b)/gi), m => m[1].toLowerCase())
    .find(w => !NO_NAME.has(w) && !new RegExp(`\\b(?:tap|find|touch|pick|choose) (?:the |a |an )?${w}\\b`, 'i').test(task));

function helpProblems(help: unknown, req: Pick<ReadyRequest, 'task' | 'answer'>): string[] {
  const out = lineProblems(help, 'help', { question: 'any', praise: false, max: READY_MAX_WORDS });
  if (typeof help !== 'string') return out;
  const plain = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `, answer = plain(req.answer ?? '');
  if (answer.trim() && plain(help).includes(answer) && !plain(req.task).includes(answer)) out.push('help gives the answer away');
  if (answersForThem(help, req.task)) out.push('help tells the child which one to tap');
  return out;
}

const ORDER_WORDS = /\b(?:first|next|then|last|before|after|order)\b/i;
const PLAIN_WORDS = new Set(['first', 'next', 'then', 'last', 'before', 'after', 'order', 'great', 'nice', 'good', 'with', 'their', 'your', 'that', 'this', 'they', 'right', 'from', 'look', 'looked', 'looking', 'story', 'picture', 'pictures', 'card', 'cards']);
/**
 * "You put the birthday story in order: choose an outfit, eat cake, then sing", to a child who had rightly put the song before the cake
 * (story retell lesson, 2026-12-29): with no answer given, a line that names two things on the board in an order is a guess.
 */
export function guessesOrder(right: string, req: Pick<ReadyRequest, 'task' | 'answer' | 'shown'>): boolean {
  if (req.answer || !req.shown || !ORDER_WORDS.test(right)) return false;
  const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter(w => !PLAIN_WORDS.has(w)));
  const shown = words(req.shown), task = words(req.task);
  return Array.from(words(right)).filter(w => shown.has(w) && !task.has(w)).length >= 2;
}

export function readyProblems(lines: unknown, req: Pick<ReadyRequest, 'task' | 'answer' | 'choices' | 'shown' | 'child'>): string[] {
  const p = lines as Partial<ReadyLines> | null;
  if (!p || typeof p !== 'object') return ['send the lines'];
  const out = [...readLineProblems(p, req.child), ...lineProblems(p.right, 'right', { question: 'none', max: READY_MAX_WORDS }), ...lineProblems(p.wrong, 'wrong', { question: 'any', praise: false, max: READY_MAX_WORDS })];
  if (typeof p.right === 'string' && !PRAISE.test(p.right)) out.push('right must start with praise');
  if (typeof p.right === 'string' && guessesOrder(p.right, req)) out.push('right tells an order, and no answer was given: praise the ordering without saying what came when');
  const plain = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const answer = plain(req.answer ?? '');
  // An answer the task already names ("Tap the bucket") is no secret.
  if (answer.trim() && typeof p.wrong === 'string' && plain(p.wrong).includes(answer) && !plain(req.task).includes(answer)) out.push('wrong gives the answer away');
  const away = typeof p.wrong === 'string' ? givesAway(p.wrong, req.task) : undefined;
  if (away) out.push(`wrong sends the child to the ${away}, which the task does not name`);
  if (p.help !== undefined) out.push(...helpProblems(p.help, req));
  if (p.taps !== undefined && !Array.isArray(p.taps)) out.push('taps must be a list');
  for (const t of Array.isArray(p.taps) ? p.taps : []) {
    if (!t || typeof t.name !== 'string' || !t.name.trim() || (req.choices && !req.choices.includes(t.name))) out.push(`taps: name must be one of the things there${req.choices ? `, exactly: ${req.choices.join(', ')}` : ''}`);
    else if (givesAway(String(t.line ?? ''), req.task)) out.push(`taps ${t.name} gives the answer away: end with the task in its own words`);
    else out.push(...lineProblems(t.line, `taps ${t.name}`, { question: 'any', praise: false, max: READY_MAX_WORDS }));
  }
  return out;
}

/**
 * What Pip will say to the child's next answer, written before it (Chris, 2026-12-28: "you may have too tight a requirement that pip
 * waits to hear from the agent before responding"). Written after the answer, her words took 1.9 seconds. The agent still writes
 * every word and decides where the lesson goes; it is just not in the path of the reaction.
 */
export async function readyLines(req: ReadyRequest, signal?: AbortSignal): Promise<DirectorReply<ReadyLines>> {
  const start = JSON.stringify({ ...(req.gradeLevel ? { grade: req.gradeLevel } : {}), ...(req.child ? { child: req.child.says } : {}), activity: req.activity, task: req.task, ...(req.answer ? { answer: req.answer } : {}),
    ...(req.choices?.length ? { choices: req.choices } : {}), ...(req.shown ? { shown: req.shown } : {}), ...(req.missed ? { missed: req.missed } : {}), recent: req.recent.slice(-6) });
  const reply = await run<ReadyLines>('DirectorReady', READY_RULES, start, READY_DECL, a => readyProblems(a, req), process.env.LUMINA_DIRECTOR_MOVE_MODEL || 'fast', 10_000, signal);
  if (!reply.result) return reply;
  // One bad tap line does not cost the child the rest.
  const { right, wrong, help, taps } = reply.result;
  const kept = (Array.isArray(taps) ? taps : []).filter(t => !readyProblems({ right, wrong, taps: [t] }, req).length);
  return readyProblems({ right, wrong }, req).length ? { result: null, why: 'no answer' } : { ...reply, result: { right, wrong, ...(help && !helpProblems(help, req).length ? { help } : {}), ...(kept.length ? { taps: kept } : {}) } };
}
