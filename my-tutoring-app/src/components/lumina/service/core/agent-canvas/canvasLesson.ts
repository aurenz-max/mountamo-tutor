/**
 * A canvas run as an agent-canvas lesson. Used by the generator (a fresh run), the tester route and
 * `scripts/canvas-payload.mjs` (a saved run). It loads no model client, so a script can use it without a key.
 */
import type { CanvasData, PlayRecord } from '../../agent-kit/canvas/canvasAuthor';
import type { PlayStep } from '../../agent-kit/canvas/stage';
import type { CanvasSpoken } from '../../agent-kit/canvas/canvasSpoken';
import type { CanvasBand, CanvasDifficulty, CanvasLever } from '../../agent-kit/canvas/canvasPractice';
import { slotLevers } from '../../agent-kit/levers';
import type { TeachSpec } from '../../agent-kit/teachSurface';
import { compileDisplay, MAX_SPEC_SOURCE } from '../../gen-display/compile';
import { displayDocument } from '../../gen-display/document';
import type { AgentCanvasData } from '../../../primitives/visual-primitives/core/agent-canvas/AgentCanvas';
import { SHARED_PARAMS, isPreschoolBand } from '../../../primitives/visual-primitives/core/agent-canvas/agentCanvasWorkspace';
import { TUTOR_HIDES } from '../../../primitives/visual-primitives/core/agent-canvas/canvasTutorFacts';
import { validateAgentCanvasData } from '../../../primitives/visual-primitives/core/agent-canvas/agentCanvas.boss';

/** One problem on a shared program: its params, its words, and the two playthroughs that were run on it. */
export interface CanvasProblem {
  params: Record<string, unknown>;
  ask?: string;
  goal?: string;
  proof: PlayStep[];
  miss: PlayStep[];
  scene?: unknown;
  proofScene?: unknown;
  missScene?: unknown;
  /** The named misconception whose wrong build `miss` plays (a misconception canvas). */
  missId?: string;
  /** What the page reported with lumina.answer on this problem's params, when its ask can be said. */
  spoken?: CanvasSpoken;
  /** Practice capabilities (`agent-kit/canvas/canvasPractice.ts`), each written by the gate after it played them. */
  difficulty?: CanvasDifficulty;
  levers?: CanvasLever[];
  teach?: TeachSpec;
}

type Challenge = AgentCanvasData['challenges'][number];

/** One problem (or one lever's changed problem) as a challenge on the lesson's shared page. */
const challengeOf = (id: string, title: string, p: Pick<CanvasProblem, 'params' | 'proof' | 'miss' | 'scene' | 'proofScene' | 'missScene' | 'missId' | 'spoken' | 'difficulty' | 'teach'>, ask: string, goal: string, tutorHides?: readonly string[]): Challenge => ({
  id, title, ask, goal, params: p.params ?? {}, proof: p.proof ?? [], miss: p.miss ?? [], scene: p.scene ?? null,
  ...(p.proofScene != null ? { proofScene: p.proofScene } : {}), ...(p.missScene != null ? { missScene: p.missScene } : {}), ...(p.missId ? { missId: p.missId } : {}),
  // An explain item is judged on meaning, so the page's one-value answer is not its key.
  ...(p.spoken && !p.teach ? { spoken: p.spoken } : {}), ...(p.difficulty ? { difficulty: p.difficulty } : {}), ...(p.teach ? { teach: p.teach } : {}),
  ...(tutorHides ? { tutorHides } : {}),
});

/** The problems a lesson shows: all of them up to `max`; past that, the run of `max` nearest the asked band, in order. */
export function pickProblems<P extends { difficulty?: CanvasDifficulty }>(problems: readonly P[], max: number, want?: CanvasBand): P[] {
  if (problems.length <= max || !want || problems.some(p => !p.difficulty)) return problems.slice(0, max);
  const target = { easy: 0.75, medium: 2, hard: 3 }[want];
  let best = 0, bestGap = Infinity;
  for (let i = 0; i + max <= problems.length; i++) {
    const mean = problems.slice(i, i + max).reduce((s, p) => s + p.difficulty!.score, 0) / max;
    if (Math.abs(mean - target) < bestGap) { best = i; bestGap = Math.abs(mean - target); }
  }
  return problems.slice(best, best + max);
}

/**
 * A canvas's runs for a child who found the last one hard, about right, or easy (USER 2026-12-16, the number ladder):
 * easy, normal and stretch. They are positions, not difficulty targets: a short preschool problem cannot reach the
 * 'hard' band's mean, so the runs are the first, the middle and the last `max` problems of a spec written easiest
 * first (`canvas-check` holds a spec with more than 6 problems to that order).
 */
export const CANVAS_SETS = ['easy', 'normal', 'stretch'] as const;
export type CanvasSet = typeof CANVAS_SETS[number];
export const isCanvasSet = (v: unknown): v is CanvasSet => CANVAS_SETS.includes(v as CanvasSet);

export function pickSet<P extends { difficulty?: CanvasDifficulty }>(problems: readonly P[], max: number, set: CanvasSet): P[] {
  if (problems.length <= max || problems.some(p => !p.difficulty)) return problems.slice(0, max);
  const last = problems.length - max;
  // One problem over the limit: the normal run starts at the start, so a first meeting never skips the problem that brings the idea in.
  const start = set === 'easy' ? 0 : set === 'stretch' ? last : Math.floor(last / 2);
  return problems.slice(start, start + max);
}

/** A workspace runs at most this many challenges (`validateAgentCanvasData`). */
export const MAX_CHALLENGES = 6;

/** The wrong attempt a run saved before `miss` shipped keeps in its play log: the last clean one of the last version. */
export function wrongPlay<P extends { version: number; steps: readonly unknown[]; afterGoal: boolean | null; errors?: readonly string[]; stepErrors?: readonly string[] }>(plays: readonly P[]): P | undefined {
  const lastVersion = Math.max(0, ...plays.map(p => p.version));
  return plays.filter(p => p.version === lastVersion && p.steps.length && p.afterGoal === false && !p.errors?.length && !p.stepErrors?.length).at(-1);
}

/**
 * A canvas run as a lesson: one challenge, with the author's two playthroughs. `rebuild` compiles the page again from
 * the saved source, so a run saved earlier carries the current page shell. A run saved before `miss` shipped keeps its
 * wrong attempt in the play log: the last clean one of the last version.
 */
export function canvasLesson(c: Omit<CanvasData, 'miss' | 'proofScene' | 'missScene'> & Partial<Pick<CanvasData, 'miss' | 'proofScene' | 'missScene'>> & { problems?: CanvasProblem[] },
  opts: { grade?: string; rebuild?: boolean; set?: CanvasSet; id?: string } = {}): AgentCanvasData {
  const debug = (c.agentDebug ?? {}) as Record<string, unknown> & { playLog?: PlayRecord[] };
  const plays = debug.playLog ?? [];
  // Every lesson built from a canvas a person has read carries its answer facts, whoever opens it (a lesson, a play day, the tester).
  const hides = opts.id && Object.hasOwn(TUTOR_HIDES, opts.id) ? TUTOR_HIDES[opts.id] : undefined;
  // A preschooler cannot read the program's title and caption: the page leaves them out (PRINCIPLES.md 5).
  const bare = isPreschoolBand(opts.grade);
  if (c.problems?.length) {
    // A spec with easy, normal and stretch runs holds up to 8 problems; a saved run opened whole shows one run of them.
    const all = c.problems;
    if (all.length > MAX_CHALLENGES) c = { ...c, problems: pickSet(all, MAX_CHALLENGES, opts.set ?? 'normal') };
    const shown = c.problems ?? all;
    // One program, several problems: each is the same source with its own params, played both ways by `canvas-check`.
    const compiled = compileDisplay(c.source, { maxSource: MAX_SPEC_SOURCE });
    if (!compiled.ok) throw new Error(`the saved canvas no longer compiles: ${compiled.errors.join('; ')}`);
    return validateAgentCanvasData({
      title: c.title, description: '', ...(opts.grade ? { gradeBand: opts.grade } : {}), challengeType: 'canvas',
      // One page for the lesson (a page is 170-430 KB); each challenge carries only its params.
      page: displayDocument(compiled.js, { ...SHARED_PARAMS }, { bare }),
      challenges: shown.map((p, i) => {
        const id = `canvas-${i + 1}`, ask = p.ask ?? c.ask, goal = p.goal ?? c.goal;
        // The kit's slots (help_1, help_2, simpler_1): each lever's item is this problem with the lever's params.
        const levers = slotLevers<CanvasLever, Challenge>((p.levers ?? []).map(l => ({ kind: l.kind, when: l.when, says: l.says, item: l })),
          (l, slot) => challengeOf(`${id}-${slot}`, c.title, l, l.ask ?? ask, l.goal ?? goal, hides));
        return { ...challengeOf(id, c.title, p, ask, goal, hides), ...(levers.length ? { levers } : {}) };
      }),
      agentDebug: { ...debug, playLog: plays.map(({ png: _png, ...play }) => play) },
    });
  }
  const wrong = wrongPlay(plays);
  let html = c.html;
  if (opts.rebuild) {
    const compiled = compileDisplay(c.source);
    if (!compiled.ok) throw new Error(`the saved canvas no longer compiles: ${compiled.errors.join('; ')}`);
    html = displayDocument(compiled.js, c.params ?? {}, { bare });
  }
  return validateAgentCanvasData({
    title: c.title, description: '', ...(opts.grade ? { gradeBand: opts.grade } : {}), challengeType: 'canvas',
    challenges: [{ id: 'canvas-1', title: c.title, ask: c.ask, goal: c.goal, html, proof: c.proof, miss: c.miss?.length ? c.miss : wrong?.steps ?? [],
      scene: c.scene ?? null, ...(c.proofScene != null ? { proofScene: c.proofScene } : {}), ...(c.missScene != null ? { missScene: c.missScene } : {}), ...(c.spoken ? { spoken: c.spoken } : {}) }],
    // The author's screenshots stay in the tester's run record; a lesson payload carries the plays without them.
    agentDebug: { ...debug, playLog: plays.map(({ png: _png, ...play }) => play) },
  });
}
