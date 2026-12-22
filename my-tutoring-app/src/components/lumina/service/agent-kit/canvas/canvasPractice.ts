/**
 * Practice on a canvas (USER 2026-11-23): what a canvas needs to carry an objective's Apply step, so a second
 * practice primitive is not needed beside it. Three capabilities, each optional on a problem, so a spec written before
 * them plays as it did:
 *
 *   - Difficulty per problem, computed by code. Code cannot read a program, so it scores what it can measure (the
 *     actions the author's proof took) and what the author states as two closed facts (`demand`: how much of the
 *     structure the screen lays out, and what kind of case this is). A problem with no `demand` has no difficulty.
 *   - Help and simplify levers. A lever is a change to the problem's params: the same program with a support turned
 *     on (help), or a simpler problem of the same program (simplify). The gate plays each one in a browser and refuses
 *     a help that changes the answer or the screen not at all, and a simplify that is not easier by the score.
 *   - An explain item. A problem with `teach` is answered out loud to a character who holds a wrong idea: the kit's
 *     teach surface (`teachSurface.ts`), with the canvas on screen as what the child talks about.
 *
 * A spec that states `practice` (Bloom's Apply) also meets `practiceIssues`. Pure: the gate
 * (`scripts/canvas-check.mjs`), the lesson builder, the boss and the tests read the same rules.
 */
import { askLeaks, saysTheAnswer } from '../../../components/live-activity/spokenKey';
import { HELP_SLOTS, SIMPLER_SLOTS, type LeverKind } from '../levers';
import { readTeach, teachDifficulty, teachErrors, type TeachSpec } from '../teachSurface';
import { canvasSpokenKey, type CanvasSpoken } from './canvasSpoken';
import type { PlayStep } from './stage';

// ── Difficulty ──────────────────────────────────────────────────────────────

/** How much of the structure the rule works on is laid out on screen (frames, a labelled mat, a ruler already placed). */
export const SUPPORTS = ['shown', 'partial', 'none'] as const;
export type CanvasSupport = typeof SUPPORTS[number];
/**
 * What kind of case the problem is. `familiar`: as the rule was taught. `varied`: the same rule on a case that looks
 * different (turned, scattered, another object). `tempting`: a neighbouring rule fits the screen and gives a different
 * answer. `reversed`: the task run backwards, or in an arrangement the child has not met.
 */
export const CASES = ['familiar', 'varied', 'tempting', 'reversed'] as const;
export type CanvasCase = typeof CASES[number];
/** The two structural facts an author states for a problem. Code scores them; it never takes a number from the author. */
export interface CanvasDemand { support: CanvasSupport; case: CanvasCase }

export type CanvasBand = 'easy' | 'medium' | 'hard';
/** The same shape as the kit's surface difficulty (`surfaces.ts` `Difficulty`), with the same band cuts. */
export interface CanvasDifficulty { band: CanvasBand; score: number; reasons: string[] }
/** `bandOf` in `surfaces.ts`, written out so this module stays light (`canvasPractice.test.ts` holds them equal). */
export const canvasBand = (score: number): CanvasBand => (score < 1.5 ? 'easy' : score < 2.5 ? 'medium' : 'hard');

const SUPPORT_SCORE: Record<CanvasSupport, number> = { shown: 0, partial: 0.6, none: 1.2 };
const CASE_SCORE: Record<CanvasCase, number> = { familiar: 0, varied: 0.6, tempting: 1, reversed: 1.3 };
const SUPPORT_WHY: Record<CanvasSupport, string> = { shown: '', partial: 'part of the structure is drawn', none: 'the structure is not drawn' };
const CASE_WHY: Record<CanvasCase, string> = { familiar: '', varied: 'the case looks different from the taught one', tempting: 'a neighbouring rule fits the screen', reversed: 'the task runs backwards or is newly arranged' };

/** A demand from a spec, or undefined when it is absent. A present demand with a wrong word is an error (`demandIssues`). */
export function readDemand(raw: unknown): CanvasDemand | undefined {
  const r = raw as Partial<CanvasDemand> | null;
  return r && typeof r === 'object' && SUPPORTS.includes(r.support as CanvasSupport) && CASES.includes(r.case as CanvasCase)
    ? { support: r.support as CanvasSupport, case: r.case as CanvasCase } : undefined;
}
export const demandIssues = (raw: unknown): string[] =>
  (raw == null || readDemand(raw) ? [] : [`demand is { support: ${SUPPORTS.join(' | ')}, case: ${CASES.join(' | ')} }`]);

/** The actions a child makes in a playthrough: every step but a wait. */
export const actsOf = (steps: readonly PlayStep[] = []): number => steps.filter(s => s.do !== 'wait').length;

/**
 * A problem's difficulty from its structure, or undefined when the spec states no demand for it. `proof` is the
 * author's playthrough to the goal, which the gate ran: its length is the least a child needs that the author found.
 */
export function canvasDifficulty(p: { demand?: unknown; proof?: readonly PlayStep[]; teach?: TeachSpec }): CanvasDifficulty | undefined {
  const demand = readDemand(p.demand);
  if (!demand) return undefined;
  const reasons: string[] = [];
  let score = 0;
  const add = (v: number, why: string) => { if (v) { score += v; reasons.push(`${why} +${Math.round(v * 100) / 100}`); } };
  add(SUPPORT_SCORE[demand.support], SUPPORT_WHY[demand.support]);
  add(CASE_SCORE[demand.case], CASE_WHY[demand.case]);
  const acts = actsOf(p.proof);
  add(Math.min(0.9, 0.15 * Math.max(0, acts - 1)), `${acts} actions to build the answer`);
  if (p.teach) for (const t of teachDifficulty(p.teach)) add(t.score, t.why);
  score = Math.round(score * 100) / 100;
  return { band: canvasBand(score), score, reasons };
}

// ── Levers ──────────────────────────────────────────────────────────────────

/** A lever as an author writes it on a problem of `spec.json`. `params` holds only the params that change. */
export interface CanvasLeverSpec {
  kind: LeverKind;
  /** When the tutor pulls it: the mistake or the moment. */
  when: string;
  /** What the tutor says as the screen changes. Never the answer. */
  says: string;
  params: Record<string, unknown>;
  /** simplify only: the simpler problem's own words and demand. Absent: the problem's. */
  ask?: string;
  goal?: string;
  demand?: CanvasDemand;
  /** The playthroughs on the changed params. Absent: the problem's own, which must still hold on them. */
  proof?: PlayStep[];
  miss?: PlayStep[];
}

/** A lever the gate played and passed, as stored on a problem of a tier entry. `params` is the whole changed set. */
export interface CanvasLever {
  kind: LeverKind; when: string; says: string;
  params: Record<string, unknown>;
  ask?: string; goal?: string;
  proof: PlayStep[]; miss: PlayStep[];
  scene?: unknown; proofScene?: unknown; missScene?: unknown;
  spoken?: CanvasSpoken;
  difficulty?: CanvasDifficulty;
}

const text = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const same = (a: unknown, b: unknown) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/** What is wrong with a lever before it is played: its shape, and the count of each kind on one problem. */
export function leverShapeIssues(levers: unknown): string[] {
  if (levers == null) return [];
  if (!Array.isArray(levers)) return ['levers is a list of { kind, when, says, params }'];
  const e: string[] = [];
  levers.forEach((l: Partial<CanvasLeverSpec> | null, i) => {
    const tag = `lever ${i + 1}`;
    if (l?.kind !== 'help' && l?.kind !== 'simplify') return e.push(`${tag}: kind is help or simplify`);
    if (!text(l.when) || !text(l.says)) e.push(`${tag} (${l.kind}): when and says are required`);
    if (!l.params || typeof l.params !== 'object' || !Object.keys(l.params).length) e.push(`${tag} (${l.kind}): params holds the params that change; it is empty`);
    e.push(...demandIssues(l.demand).map(s => `${tag} (${l.kind}): ${s}`));
    return undefined;
  });
  const count = (k: LeverKind) => levers.filter((l: { kind?: string } | null) => l?.kind === k).length;
  if (count('help') > HELP_SLOTS.length) e.push(`at most ${HELP_SLOTS.length} help levers on a problem`);
  if (count('simplify') > SIMPLER_SLOTS.length) e.push(`at most ${SIMPLER_SLOTS.length} simplify lever on a problem`);
  return e;
}

/** What the gate learned by playing a lever's params: the same facts it checks on a problem. */
export interface LeverPlayed {
  /** Why the lever's own playthroughs fail (rest, proof, miss), as the gate words them for a problem. Empty: it plays. */
  playIssues: string[];
  /** Its first screen is pixel-equal to the problem's. */
  sameScreen: boolean;
  spoken: CanvasSpoken | null;
  difficulty?: CanvasDifficulty;
}

/**
 * Why a played lever is refused. The rules are the kit's lever rules (`levers.ts` `buildLevers`) in a canvas's terms:
 * a help keeps the answer and changes what is drawn; a simplify is easier by the computed difficulty; neither names
 * the answer in what the tutor says.
 */
export function leverIssues(lever: Pick<CanvasLeverSpec, 'kind' | 'says' | 'ask'>, base: { ask: string; spoken: CanvasSpoken | null; difficulty?: CanvasDifficulty }, played: LeverPlayed): string[] {
  const e = [...played.playIssues];
  if (played.sameScreen) e.push(lever.kind === 'help' ? 'it changes nothing the child sees: a help shows more of the same problem' : 'its first screen is the problem\'s own: a simplify is a simpler problem');
  for (const key of [base.spoken, played.spoken]) {
    if (key && saysTheAnswer(lever.says, canvasSpokenKey(key))) { e.push('says names the answer'); break; }
  }
  if (lever.kind === 'help') {
    if (!!base.spoken !== !!played.spoken || (base.spoken && played.spoken && !same(base.spoken.answer, played.spoken.answer)))
      e.push(`it changes the answer (${base.spoken ? String(base.spoken.answer) : 'shown only'} to ${played.spoken ? String(played.spoken.answer) : 'shown only'}): a help keeps the problem`);
    if (base.difficulty && played.difficulty && played.difficulty.score > base.difficulty.score)
      e.push(`it is harder than the problem (difficulty ${played.difficulty.score} vs ${base.difficulty.score})`);
  } else {
    if (!base.difficulty || !played.difficulty) e.push('a simplify needs demand on the problem (and on the lever when its case or support differs), so code can tell it is easier');
    else if (!(played.difficulty.score < base.difficulty.score)) e.push(`it is not easier (difficulty ${played.difficulty.score} vs ${base.difficulty.score})`);
    if (played.spoken && askLeaks(lever.ask ?? base.ask, canvasSpokenKey(played.spoken)).length) e.push('its ask says its answer');
  }
  return e;
}

// ── Explain ─────────────────────────────────────────────────────────────────

export { readTeach };
/** Why a problem's `teach` cannot run: the kit's rules, against the ask and the words on the first screen. */
export const explainIssues = (teach: unknown, ask: string, screenText = ''): string[] =>
  (teach == null ? [] : teachErrors(readTeach(teach), ask, screenText ? [screenText] : []));

// ── Apply practice ──────────────────────────────────────────────────────────

/** What a spec states when it is practice of a rule already taught. `knows` is that rule; the canvas never states it. */
export interface CanvasPractice { bloom: 'apply'; knows: string }

export function readPractice(raw: unknown): CanvasPractice | undefined {
  const r = raw as Partial<CanvasPractice> | null;
  return r && typeof r === 'object' && r.bloom === 'apply' && text(r.knows) ? { bloom: 'apply', knows: r.knows.trim() } : undefined;
}

/**
 * What blocks a spec that states `practice`. Code checks the part of the Apply bar it can: practice is several
 * problems, each scored on its structure; support comes off; a later case is not the taught one; the hardest problem
 * is harder than the first; and a problem with the structure gone carries the help that puts it back.
 */
export function practiceIssues(raw: unknown, problems: ReadonlyArray<{ demand?: unknown; difficulty?: CanvasDifficulty; teach?: unknown; levers?: ReadonlyArray<{ kind: LeverKind }> }>): string[] {
  if (raw == null) return [];
  if (!readPractice(raw)) return ['practice is { bloom: "apply", knows: "<the rule the child was already taught, which the canvas never states>" }'];
  const e: string[] = [];
  const built = problems.filter(p => p.teach == null);
  if (built.length < 4) e.push(`practice needs 4 or more problems the child builds (it has ${built.length})`);
  const demands = built.map(p => readDemand(p.demand));
  const missing = demands.flatMap((d, i) => (d ? [] : [i + 1]));
  if (missing.length) return [...e, `problem(s) ${missing.join(', ')} state no demand: every practice problem needs { support, case }, so code can score it`];
  if (!demands.some(d => d!.support === 'none')) e.push('no problem has support "none": practice takes the structure off the screen');
  if (!demands.some(d => d!.case === 'tempting' || d!.case === 'reversed')) e.push('no problem is a "tempting" or "reversed" case: one problem must be a case where the taught rule has to be chosen over a neighbour, or run backwards');
  const scores = built.map(p => p.difficulty?.score ?? 0);
  if (!(Math.max(...scores) > scores[0])) e.push('no problem is harder than the first by the computed difficulty: the ladder removes support');
  built.forEach((p, i) => {
    if (demands[i]!.support === 'none' && !p.levers?.some(l => l.kind === 'help')) e.push(`problem ${i + 1} has no help lever: a problem with the structure gone carries the help that draws it back`);
  });
  return e;
}

/** The bands a canvas's problems cover, easy first, for selection. */
export const bandsOf = (problems: ReadonlyArray<{ difficulty?: CanvasDifficulty }>): CanvasBand[] =>
  (['easy', 'medium', 'hard'] as const).filter(b => problems.some(p => p.difficulty?.band === b));
