import 'server-only';
import type { FunctionDeclaration } from '../../aiProvider/aiTypes';
import { runAsk } from '../../agent-kit/askLoop';
import { aiAllowed } from '../../aiProvider/router';
import { AIBudgetError, currentSource, spentOnToday, withSpendSource } from '../../spend/spendMeter';
import { DIRECTOR_LABEL, directorDailyUsd, type DirectorReply } from '../director';
import { MAX_WORDS } from '../plan';
import { canvasPool, canvasesMatchedFor, gradesFor } from '../../core/agent-canvas/canvasCandidates';
import { pictureCardFor } from '../../picture-card/generate-picture-card';
import { GO_WORDS, leaveProblems, type LeaveChoice, type LeaveRequest } from './leave';
import { nextProblems, type NextChoice, type NextRequest } from './next';
import { SLOW_TO_BUILD, canvasOption, choiceProblems, givenAway, linesProblems, menuText, repairLines, pieceMenu, type PieceChoice, type PieceLines, type PieceOption, type PieceResult } from './pieces';
import { readLineProblems, type ChildReading } from '../../learner/printCheck';

/**
 * The beta tutor's model calls: which piece teaches this objective now (before the build), what Pip says about it (after the
 * build, from what it really shows), whether to stay on the board (`leave.ts`), and what comes after a piece (`next.ts`).
 * Whether a piece was passed is the activity's own judgement, in code. All run under the lesson director's spend label and cap.
 */

const CHOOSE_RULES = `You are the tutor of a child of about five who cannot read yet. The lesson is built one piece at a time: you pick
the ONE smallest activity that teaches the objective now, an app builds it, and the activity itself checks the child's work.
Pick from the menu only: a componentId and one of its modes (evalMode "default" for an activity listed with no modes).
Pick an activity whose subject IS the objective (an excavator objective gets an engineering or picture activity about
excavators, not a counting game with excavator pictures). If nothing on the menu really teaches this objective, call piece
with componentId "none", evalMode "none", title "none", intent "none": never force an activity onto a topic it does not teach.
- picture-card opens at once with our own drawing of the lesson's thing: pick it first when the objective is that thing, its
  parts or what they do. After it, name_part or part_job checks the same idea one step harder.
- READY-MADE activities open at once and are checked by hand: when one's activity is this objective, pick it first.
- An activity marked LAST RESORT only when nothing else on the menu teaches the objective.
- First piece for an objective: the easiest piece that is the objective itself, at the low end of its numbers.
- Never the same activity and mode twice in a lesson (recent lists what is done): a new mode or another activity.
- want, when it is there, is what you decided this piece must be like: follow it.
- After a miss: a different piece for the same idea, easier, or the same idea shown another way. Never the piece just missed.
- intent tells the builder exactly what to show, in one or two sentences: the numbers (a narrow range), the scene or objects,
  where it starts. Keep it small: three to five items.
End by calling piece.`;

const LINES_RULES = `You write what Pip, the voice tutor, says about one activity a child of about five is about to do. The child
cannot read yet. You are given what the activity shows. Say only what is true of it: never describe objects, numbers or a
starting state the activity does not show. Each line at most ${MAX_WORDS} words, short plain sentences, warm, in Pip's own
words, about the thing itself (eggs, counters, the frame), never about the app, the screen, buttons or what you are about to do.
The activity says each of its own tasks aloud; do not give its numbers away. finds is what the child will find or choose in it: they are their answers, so
teach the idea with another example of your own (finds has sock and snake: "Sun starts with sss. So does soup!").
You are Pip: never say "Pip"; say "I" or leave it out. The child acts after at most about two sentences, so keep it short.
- open: usually "" (empty); one short line only when the activity needs a word of setting. No question.
- teach: exactly one line, at most 14 words, that teaches the idea the way a teacher would, with a real detail ("Five fill the top row; one
  more starts the next row, and that is six."). No question.
- handOver: one short line inviting the child to start, true to how the activity works (activity.how), like "Your turn! Tap each
  picture to find out about it." Never a question, and never a thing to find, count or match: the activity asks its own task.
- right: yes, and one line of why. No question.
- miss: kind, no praise, the idea again another way. No question.
End by calling lines.`;

const S = (type: string, more: Record<string, unknown> = {}) => ({ type, ...more });
const line = (description: string) => S('STRING', { description });

const PIECE_DECL: FunctionDeclaration = {
  name: 'piece',
  description: 'The one piece to build now. Code checks it; a pick with problems comes back once.',
  parameters: S('OBJECT', { required: ['componentId', 'evalMode', 'title', 'intent'], properties: {
    componentId: line('From the menu'),
    evalMode: line('From the menu, with that componentId'),
    title: line('Two to six plain words'),
    intent: line('What the piece must show, for the builder'),
    why: line('Why this piece, for the people who read the lesson log (never said)'),
  } }) as FunctionDeclaration['parameters'],
};

const LINES_DECL: FunctionDeclaration = {
  name: 'lines',
  description: 'Pip\'s lines for the activity. Code checks them; lines with problems come back once.',
  parameters: S('OBJECT', { required: ['open', 'teach', 'handOver', 'right', 'miss'], properties: {
    open: line('Usually empty; one short line only when needed. No question'),
    teach: S('ARRAY', { items: line('The one teaching line. No question') }),
    handOver: line('One line inviting the child to try'),
    right: line('Yes, and why'),
    miss: line('Kind, no praise, the idea another way'),
  } }) as FunctionDeclaration['parameters'],
};

export interface PieceRequest {
  topic: string;
  gradeLevel: string;
  objective: { id: string; text: string };
  /** The lesson's other objectives, so the piece stays on this one. */
  others: string[];
  /** Pieces already tried on this objective, oldest first. */
  tried: { componentId: string; evalMode: string; title: string; result: PieceResult | null }[];
  /** What happened in the lesson so far, in a few short lines. */
  recent: string[];
  /** What the tutor asked for when it chose another go ("easier: only two and three"). */
  want?: string;
  /** The child is waiting: only activities that are ready in seconds. */
  quick?: boolean;
  /** Activities not to pick: one already being built for this objective. */
  avoid?: string[];
  /** How well this child reads, from their records (`service/learner/profile.ts`). */
  child?: ChildReading;
}

export interface LinesRequest {
  topic: string;
  gradeLevel: string;
  objective: { id: string; text: string };
  piece: { componentId: string; evalMode: string; title: string; intent: string; /** What the child does in it (`howItWorks`). */ how?: string };
  /** What the built activity shows, in words, without its answer key (`activityWords`). */
  content: string;
  /** What the child is asked to find or choose in it, by name (`findables`): the teaching line uses another example. */
  finds?: string[];
  /** Set when the child just missed a piece on this objective: teach it another way. */
  afterMiss?: boolean;
  /** How well this child reads: no line may tell a child who cannot read to read. */
  child?: ChildReading;
}

async function ask<T>(tag: string, system: string, start: string, decl: FunctionDeclaration, problems: (a: unknown) => string[], signal?: AbortSignal, repair?: (a: T) => T): Promise<DirectorReply<T>> {
  if (!aiAllowed('learner')) return { result: null, why: 'not allowed' };
  if (spentOnToday(DIRECTOR_LABEL) >= directorDailyUsd()) return { result: null, why: 'daily limit' };
  try {
    const out = await withSpendSource(currentSource().source, DIRECTOR_LABEL, () => runAsk<T>({
      tag, model: process.env.LUMINA_DIRECTOR_PLAN_MODEL || 'fast', system, start,
      nudge: `Call ${decl.name} now.`, tools: [],
      finish: { decl, take: (args, last) => {
        const found = problems(args);
        return !found.length || last ? { done: args as unknown as T } : { again: { problems: found.slice(0, 20), fix: `Fix these and call ${decl.name} again.` } };
      } },
      maxTurns: 3, deadlineMs: 30_000, signal,
    }));
    console.log(`[tutor-beta] ${tag}: ${out.turns} turns, ${out.seconds}s, $${out.usd.toFixed(4)}`);
    const left = out.result ? problems(out.result) : [];
    if (!out.result || (left.length && !repair)) return { result: null, why: 'no answer' };
    return { result: left.length ? repair!(out.result) : out.result, ...(left.length ? { repaired: left.slice(0, 5) } : {}), usd: out.usd, seconds: out.seconds };
  } catch (e) {
    console.warn(`[tutor-beta] ${tag} failed`, e instanceof AIBudgetError ? e.message : e instanceof Error ? e.name : 'error');
    return { result: null, why: e instanceof AIBudgetError ? 'daily limit' : 'failed' };
  }
}

/**
 * Everything the tutor may pick: the ready-made canvases that teach this objective, then the catalog, less what the request
 * rules out. The canvases are the ones the lesson's canvas finder matched when the lesson was planned (any grade it
 * allows, voted or not); only when it has not run for this objective, every canvas of the grade.
 */
export function menuFor(req: Pick<PieceRequest, 'gradeLevel' | 'quick' | 'avoid' | 'topic' | 'objective'>): PieceOption[] {
  const at = gradesFor(null, req.gradeLevel);
  const canvases = (canvasesMatchedFor(req.objective.text, req.gradeLevel)
    ?? canvasPool(null).map(p => p.entry).filter(c => !at || c.grades.some(g => at.includes(g.toUpperCase())))).map(canvasOption);
  // The picture card: ready at once when the library has the lesson's thing, and not on the menu when it does not.
  const card = pictureCardFor(req.topic, [req.objective.text]);
  const catalog = pieceMenu(req.gradeLevel).filter(o => o.componentId !== 'picture-card' || card?.modes.some(m => m === o.evalMode));
  return [...canvases, ...catalog]
    .filter(o => !(req.quick && SLOW_TO_BUILD.has(o.componentId)) && !req.avoid?.includes(o.componentId));
}

/** Which piece teaches the objective now. */
export function choosePiece(req: PieceRequest, signal?: AbortSignal): Promise<DirectorReply<PieceChoice>> {
  const menu = menuFor(req);
  const missed = req.tried.filter(t => t.result === 'miss');
  const start = `${JSON.stringify({ topic: req.topic, grade: req.gradeLevel, ...(req.child ? { child: req.child.says } : {}), objective: req.objective.text, otherObjectives: req.others,
    tried: req.tried, ...(req.want ? { want: req.want } : {}), recent: req.recent.slice(-8) })}\n\nMenu (componentId: what it is | modes):\n${menuText(menu, undefined, req.gradeLevel)}`;
  return ask<PieceChoice>('TutorPiece', CHOOSE_RULES, start, PIECE_DECL, a => choiceProblems(a, menu, missed), signal);
}

/** Pip's lines for a built piece. */
export function writeLines(req: LinesRequest, signal?: AbortSignal): Promise<DirectorReply<PieceLines>> {
  const start = JSON.stringify({ topic: req.topic, grade: req.gradeLevel, ...(req.child ? { child: req.child.says } : {}), objective: req.objective.text, activity: req.piece,
    activityShows: req.content, ...(req.finds?.length ? { finds: req.finds } : {}), ...(req.afterMiss ? { note: 'The child just missed a piece on this idea: teach it another way.' } : {}) });
  return ask<PieceLines>('TutorLines', LINES_RULES, start, LINES_DECL, a => [...linesProblems(a), ...givenAway((a as Partial<PieceLines> | null)?.teach, req.finds), ...readLineProblems(a, req.child)], signal, repairLines);
}

const LEAVE_RULES = `You are the tutor of a child of about five. The child is busy with what is on the board, and you decide whether to stay on
it or move on, the way a teacher sitting beside them would. Another activity being ready is NOT a reason to move on.
- stay: they are still finding things out, just started, answered wrong and have not had another go, or have not yet done anything that shows
  the idea. say is one short thing to look at or try next, from what is left, or "" to just let them play. When say asks them to tap one of left, put that one in find, exactly as left has it;
  you may ask by what it does ("Which part scoops up the dirt?") once they have met it. Pick what helps the objective most, not the order of the list.
- When asked says they are part way through something (counting all the chicks) and left has more: stay, and help them go on from where they are.
- When next is missing, nothing else is ready yet: stay, and teach or ask one more thing from the board.
- When next is ready and they have let your last two asks go by, go: they are waiting for something new, not for a third ask.
- go: they have got what this board is for (they named or found the parts, answered your question), they asked to move on, or they have
  stopped and are drifting. say closes it out loud, warmly and truly: name what they just did or found, so
  it feels finished, and point to next in the same breath ("You found the tracks and the bucket! Now let's see what they do!"): next comes up as you
  say it, and no other line introduces it. At most ${GO_WORDS} words. Praise only what did lists: what you
  showed them, they did not find. When they did
  nothing (did is empty), never say they did: just invite them on kindly. No question.
They do not need to do everything: a drawing to tap is a warm-up, and three or four parts found, or about a minute (boardSeconds), is plenty.
Never ask for something recent shows you already asked for: if they did not do it, let it go, and move on when they have done a few things.
For stay, say is at most ${MAX_WORDS} words. Always short and plain, about the thing itself, never about the app, the screen or an activity.
End by calling decide.`;

const LEAVE_DECL: FunctionDeclaration = {
  name: 'decide',
  description: 'Stay on this board or move on, and what Pip says.',
  parameters: S('OBJECT', { required: ['move', 'say'], properties: {
    move: S('STRING', { enum: ['stay', 'go'] }),
    say: line('What Pip says, exactly; may be empty only for stay'),
    find: line('For stay: the one of left that say asks the child to tap; leave out when it asks for none'),
    why: line('Why, in a few words, for the people who read the lesson log (never said)'),
  } }) as FunctionDeclaration['parameters'],
};

/** Has the child got what they needed from the board? Asked only at a moment they are not busy (`mayConsiderLeaving`). */
export const decideLeave = (req: LeaveRequest, signal?: AbortSignal): Promise<DirectorReply<LeaveChoice>> =>
  ask<LeaveChoice>('TutorLeave', LEAVE_RULES, JSON.stringify(req), LEAVE_DECL, a => leaveProblems(a, req.left, req.did), signal);

const NEXT_RULES = `You are the tutor of a child of about five. A piece of the lesson has just ended, and you decide what comes next, the way a teacher
sitting beside them would. tries is every piece on this idea, the last one just ended: end "right" and "miss" are the activity's own
judgement; "left" means it was stopped before it was finished. did is what the child did on it. Choose one of moves:
- again: another piece on the same idea. A child gets an idea by meeting it in different ways (see it, compare it, sort it, use it), so after a
  right piece bring one that does something different with it, never the same act again to prove it. After a miss, an easier one or another way of showing it.
- next: they have met the idea in two or three different ways and have got it, or they have had enough of it (they asked to stop, or stopped trying).
- back: an earlier idea they had trouble with (earlier), now that something since has made it easier. Rarely.
planned is the lesson's plan: activities chosen for this idea (again) and the ideas after it (next). It is a pool, not a playlist: pick the one that
suits this child now, by what they just did, and put its id in piece. ready ones come up at once and the others are still being made, so take a ready one
unless another is clearly better. Skip what repeats what they have done. aloud marks one the child answers by saying it: every lesson has one, best
once they have met the idea with their hands. Leave piece out only when nothing planned suits, or none is planned.
how, for back, and for again when you leave piece out: what the next piece should be like, for the one who picks it: easier or harder, which numbers or things, or shown how.
say: Pip closes this piece in one short line, warm and true, about the thing itself. End "right": name one thing they did, taken from did (what they tapped or said), never the objective's words as if they had done them. End "miss": no praise,
no "wrong"; tell the one idea they missed in plain words. End "left": simply close it. recent is what was just said: if the last line already praised
their last answer, do not praise it again; say something about the whole piece. Never say what comes next: it comes up as you finish. No question. At most ${MAX_WORDS} words.
End by calling decide.`;

const NEXT_DECL: FunctionDeclaration = {
  name: 'decide',
  description: 'What comes after this piece, and what Pip says to close it.',
  parameters: S('OBJECT', { required: ['move', 'say'], properties: {
    move: S('STRING', { enum: ['again', 'next', 'back'] }),
    objectiveId: line('For back only: the id of the earlier idea'),
    piece: line('The id of the planned activity to bring, from planned for that move'),
    how: line('For back, or again with no piece: what the next piece should be like'),
    say: line('What Pip says, exactly. No question'),
    why: line('Why, in a few words, for the people who read the lesson log (never said)'),
  } }) as FunctionDeclaration['parameters'],
};

/** What comes after a piece: another go, the next idea, or back to an earlier one. */
export const decideNext = (req: NextRequest, signal?: AbortSignal): Promise<DirectorReply<NextChoice>> =>
  ask<NextChoice>('TutorNext', NEXT_RULES, JSON.stringify(req), NEXT_DECL, a => nextProblems(a, req), signal);
