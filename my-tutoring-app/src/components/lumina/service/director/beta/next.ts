/**
 * What happens after a piece (Chris, 2026-12-28: "it should really be coming from the tutor"). The tutor agent chooses, the
 * way a teacher would: another go at the same idea (easier, harder or shown another way), on to the next idea, or back to
 * one the child had trouble with. Code only says which of those are possible, keeps the record true (an idea counts as got
 * only when the activity judged a piece right), and stops an idea from being ground on forever.
 */
import { lineProblems } from '../plan';
import { SHOP_TALK, claimsWork, talksShop } from './leave';
import { claimedFromObjective } from './did';
import type { ObjectiveRun, PieceResult } from './pieces';

/** The most pieces on one idea, however the child does. A lesson of one idea (every preschool lesson) has room for more. */
export const MAX_TRIES = 4;
export const maxTries = (ideas: number): number => (ideas === 1 ? 6 : MAX_TRIES);

/**
 * How many different activities an idea gets before the lesson may leave it, while the plan still has one: about five in a
 * lesson. One right answer used to end an idea, and a whole lesson was over in two minutes (Chris, 12-28).
 */
export const piecesWanted = (ideas: number): number => Math.max(2, Math.ceil(5 / Math.max(1, ideas)));

export type NextMove = 'again' | 'next' | 'back';
/** How the piece ended: judged by the activity, or left by the tutor or the child before it was finished. */
export type PieceEnd = PieceResult | 'left';

/** A planned activity the tutor may bring next (`lessonPlan.ts`). */
export interface NextOption { id: string; objective: string; title: string; what: string; ready: boolean; /** The child answers it by saying it. */ aloud?: boolean }

export interface NextRequest {
  topic: string;
  gradeLevel: string;
  objective: string;
  /** Every piece on this idea so far, oldest first; the last is the one that just ended. */
  tries: { title: string; componentId: string; evalMode: string; end: PieceEnd }[];
  /** What the child did on the last one: answers right and wrong, in order. */
  did: string[];
  /** The moves that are possible now. */
  moves: NextMove[];
  /** The idea that comes next, when there is one. */
  upNext?: string;
  /** Earlier ideas the child has not got, by id, for `back`. */
  earlier: { id: string; text: string }[];
  /** What the plan still holds: for this idea (`again`), and for the ones after it (`next`). */
  planned?: { again: NextOption[]; next: NextOption[] };
  recent: string[];
}

export interface NextChoice {
  move: NextMove;
  /** For `back`: which earlier idea. */
  objectiveId?: string;
  /** For `again` and `back`: what the next piece should be like ("easier: only two and three"). */
  how?: string;
  /** The planned activity to bring, by id: one of `planned` for the move chosen. */
  piece?: string;
  /** What Pip says to close this piece. */
  say: string;
  why?: string;
}

const pieces = (r: ObjectiveRun) => r.tries.length;
export const gotIt = (r: ObjectiveRun): boolean => r.tries.some(t => t.result === 'right');
const at = (runs: readonly ObjectiveRun[], id: string) => runs.findIndex(r => r.objective.id === id);

/** Ideas before this one that were left without a right piece, and still have a try. */
export const earlierIdeas = (runs: readonly ObjectiveRun[], id: string): ObjectiveRun[] =>
  runs.slice(0, Math.max(0, at(runs, id))).filter(r => r.status === 'moved_on' && pieces(r) < maxTries(runs.length));

/** `planned`: activities the plan still holds for this idea. `stopped`: the child asked to move on, or the last piece was left. */
export function possibleMoves(runs: readonly ObjectiveRun[], id: string, planned = 0, stopped = false): NextMove[] {
  const run = runs[at(runs, id)];
  const more = Boolean(run) && pieces(run) < maxTries(runs.length);
  if (more && planned > 0 && !stopped && pieces(run) < piecesWanted(runs.length)) return ['again'];
  return [...(more ? ['again' as const] : []), 'next', ...(earlierIdeas(runs, id).length ? ['back' as const] : [])];
}

/**
 * What the tutor may choose from for the same idea. The child answers aloud at least once in a lesson: when this idea holds an
 * activity for that and is on its last one, only those are offered. `spoke`: they have had one already.
 */
export function offered(options: readonly NextOption[], done: number, ideas: number, spoke: boolean): NextOption[] {
  const aloud = options.filter(o => o.aloud);
  return !spoke && aloud.length && (done >= piecesWanted(ideas) - 1) ? aloud : options.slice();
}

/** What is wrong with the tutor's choice. After a miss it never praises. */
export function nextProblems(choice: unknown, req: Pick<NextRequest, 'moves' | 'earlier' | 'tries' | 'planned'> & { did?: string[]; objective?: string; recent?: string[] }): string[] {
  const c = choice as Partial<NextChoice> | null;
  if (!c || !req.moves.includes(c.move as NextMove)) return [`move must be one of: ${req.moves.join(', ')}`];
  const out: string[] = [];
  if (c.move === 'back' && !req.earlier.some(e => e.id === c.objectiveId)) out.push('objectiveId must be the id of one of earlier');
  const planned = c.move === 'back' ? [] : req.planned?.[c.move!] ?? [];
  if (c.piece && !planned.some(p => p.id === c.piece)) out.push(planned.length ? `piece must be one of: ${planned.map(p => p.id).join(', ')}, or left out` : 'leave piece out: nothing is planned for that move');
  if (c.move !== 'next' && !c.piece && !c.how?.trim()) out.push('name a planned piece, or say how the next piece should be');
  if ((c.how?.length ?? 0) > 300) out.push('how is too long');
  const end = req.tries.at(-1)?.end;
  if (talksShop(c.say)) out.push(SHOP_TALK);
  if (end === 'left' && req.did && !req.did.length && claimsWork(c.say)) out.push('the child did nothing in this piece: do not say they did');
  if (req.did && req.objective && claimsWork(c.say)) {
    const claimed = claimedFromObjective(c.say, req.objective, [...req.did, ...(req.recent ?? []).filter(r => !r.startsWith('Pip:'))]);
    if (claimed.length) out.push(`did does not show the child doing this (${claimed.join(', ')}): name only what did shows, or say something true about the thing itself`);
  }
  return [...out, ...lineProblems(c.say, 'say', { question: 'none', ...(end === 'miss' ? { praise: false } : {}) })];
}

/** When the tutor does not answer: the plain rule the beta started with. A miss gets one more piece, then the lesson goes on. */
export function plainNext(runs: readonly ObjectiveRun[], id: string, end: PieceEnd, planned = 0): Pick<NextChoice, 'move' | 'how'> {
  const run = runs[at(runs, id)], misses = run?.tries.filter(t => t.result === 'miss').length ?? 0;
  if (!possibleMoves(runs, id, planned).includes('next')) return { move: 'again' };
  return end === 'miss' && misses < 2 && possibleMoves(runs, id).includes('again') ? { move: 'again', how: 'easier, or the same idea shown another way' } : { move: 'next' };
}

/** The lesson after the choice. An idea is `got` only when a piece on it was judged right, whatever the tutor says. */
export function applyNext(runs: readonly ObjectiveRun[], id: string, choice: Pick<NextChoice, 'move' | 'objectiveId'>): ObjectiveRun[] {
  const settled = (r: ObjectiveRun): ObjectiveRun => ({ ...r, status: gotIt(r) ? 'got' : 'moved_on' });
  if (choice.move === 'again' && possibleMoves(runs, id).includes('again')) return runs.slice();
  return runs.map(r => (r.objective.id === id ? settled(r)
    : choice.move === 'back' && r.objective.id === choice.objectiveId ? { ...r, status: 'open' as const } : r));
}
