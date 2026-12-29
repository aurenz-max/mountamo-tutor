/**
 * When the board may change (Chris, 2026-12-28: "I was in the middle of doing that item, and it got undone. It felt more like
 * the app instead of the agent saying: okay, good, we got what we needed out of this, now it's time to move on"). The next
 * activity being ready is never a reason. Code says when it may be asked at all: never while the child is busy. The tutor
 * agent (`decideLeave`, tutorAgent.ts) then says stay or go, and Pip says so before anything changes.
 */
import { lineProblems } from '../plan';

/** What the tutor agent is told about the board. */
export interface LeaveRequest {
  topic: string;
  gradeLevel: string;
  objective: string;
  /** What is on the board, in words. */
  board: string;
  /** What the child did on it, oldest first ("tapped the Tracks", "said: next"). */
  did: string[];
  /** What there still is to find out on it. */
  left: string[];
  /** Pip asked for something and the child has not answered yet. */
  asked?: string;
  quietSeconds: number;
  /** How long this board has been up. */
  boardSeconds: number;
  /** The activity that comes after it, when one is ready. */
  next?: string;
  recent: string[];
}

export interface LeaveChoice {
  move: 'stay' | 'go';
  say: string;
  /** The part `say` asks the child to tap, from `left`: the drawing then judges the tap. */
  find?: string;
  why?: string;
}

/** Her line on leaving: the next activity is up as she says it, so it has to be short. */
export const GO_WORDS = 16;

/** The hands are still and Pip has finished: the shortest pause in which the child is not in the middle of something. */
export const CALM_MS = 2500;
/** With a question of Pip's open, or the pointer still moving, a pause this long is the child having stopped. */
export const STOPPED_MS = 12_000;

export interface BoardMoment {
  /** Since the child last tapped or spoke, or Pip last finished, whichever is later. */
  sinceAct: number;
  /** Since the pointer last moved over the board. */
  sinceMove: number;
  /** A question of Pip's is still open. */
  asking: boolean;
  /** A tap or words not answered yet. */
  unanswered: boolean;
}

/** May the tutor even consider leaving now? Never over an unanswered tap, an open question or a moving hand. */
export function mayConsiderLeaving(m: BoardMoment): boolean {
  if (m.unanswered) return false;
  if (m.sinceAct >= STOPPED_MS) return true;
  return !m.asking && m.sinceAct >= CALM_MS && m.sinceMove >= CALM_MS;
}

/**
 * A line that says the child did something ("You practiced naming S!"), said to one who had not touched the board. Any "you" with a
 * past verb, not a list of the ones seen so far: "counted" was caught and "practiced" was not (2026-12-29).
 */
export const claimsWork = (line: string | undefined): boolean =>
  /\byou(?:'ve|’ve| have)?\s+(?:(?:really|just|all|both|even|\w+ly)\s+)?(?!need\b|feed\b)(?:\w{2,}ed|found|made|put|did|saw|said|heard|met|got|took|built|chose|drew|kept|gave|thought|sang|read|won|knew|went|tried)\b/i.test(line ?? '');

/** "This piece is finished": the lesson's own bookkeeping, said to a child. */
export const talksShop = (line: string | undefined): boolean => /\b(?:this piece|(?:this|the|an?|next) activity|activities|objective)\b/i.test(line ?? '');
export const SHOP_TALK = 'talk about the thing itself (the letter, the digger), never about a piece or an activity';

/** A line that already says where the lesson goes ("You made an S; now let's find it!"): the next activity needs no line to bring it. */
export const pointsOn = (line: string | undefined): boolean => /\b(?:now|next|then)\b[^.!?]*\blet['’]?s\b|\blet['’]?s\b[^.!?]*\b(?:now|next)\b/i.test(line ?? '');

/** `left`: parts the child has not touched. She may not say they found one ("You found the tracks!" after she showed them herself). */
export function leaveProblems(choice: unknown, left: readonly string[] = [], did?: readonly string[]): string[] {
  const c = choice as Partial<LeaveChoice> | null;
  if (!c || (c.move !== 'stay' && c.move !== 'go')) return ['move must be stay or go'];
  if (c.move === 'stay' && c.say === '') return [];
  const unknown = c.find && !left.some(p => p.toLowerCase() === c.find!.toLowerCase()) ? [`find must be one of left: ${left.join(', ') || '(nothing is left, so leave it out)'}`] : [];
  const untrue = c.move === 'go' && /\byou(?:'ve|’ve)? (?:found|tapped|named|spotted|touched|picked|pointed|showed|labell?ed|saw)\b/i.test(c.say ?? '') ? left.filter(p => new RegExp(`\\b${p}\\b`, 'i').test(c.say!)) : [];
  // "You counted all five!" to a child who had not touched the board.
  if (c.move === 'go' && did && !did.length && claimsWork(c.say)) unknown.push('the child did nothing here: do not say they did');
  if (talksShop(c.say)) unknown.push(SHOP_TALK);
  return [...unknown, ...lineProblems(c.say, 'say', c.move === 'go' ? { question: 'none', max: GO_WORDS } : {}), ...(untrue.length ? [`the child did not find: ${untrue.join(', ')}`] : [])];
}

/** The tutor did not answer: go only when the child has had a real look or has stopped, and still say so. */
export function plainLeave(did: readonly string[], quietMs: number): LeaveChoice {
  return did.length >= 4 || quietMs >= STOPPED_MS
    ? { move: 'go', say: did.length ? 'Good looking! You found out a lot.' : 'We had a good look at that.' }
    : { move: 'stay', say: '' };
}
