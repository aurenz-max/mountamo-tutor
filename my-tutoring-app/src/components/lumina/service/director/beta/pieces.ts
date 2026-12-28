/**
 * The beta tutor session (Chris, 2026-12-28): the lesson starts with only its objectives, and the tutor builds it one
 * piece at a time. For each objective the tutor agent asks for the one smallest activity that teaches it; the activity
 * is built by the generator the lesson build uses, Pip teaches it, the activity judges the child's work, and code
 * decides what comes next. Design: the "Beta: the tutor builds the lesson as it teaches" doc (2026-12-28).
 *
 * This file is pure and client-safe: the menu of pieces, the checks on the agent's pick, the decision after a piece,
 * and the one-item manifest a piece is built from.
 */
import type { ComponentDefinition, ExhibitManifest, ManifestItem } from '../../../types';
import { getComponentById } from '../../manifest/catalog';
import { flattenManifestToLayout, type LessonObjective } from '../../manifest/flattenManifest';
import { lineProblems } from '../plan';

/**
 * Activities the beta may build. Each must work with Pip speaking only the tutor's lines: the activity says its own
 * items' task lines (the runtime's `taskLine`) and judges the child's hands itself. Widen this list as activities meet
 * the tutor-ready contract ("Tutor-ready activities: a contract", 2026-12-28).
 */
export const BETA_COMPONENTS = ['ten-frame', 'counting-board', 'number-line'] as const;

/** Answers the activity judges from the child's hands. A spoken or typed answer needs the Live tutor's own judging. */
const HANDS = new Set(['build', 'tap', 'manipulate']);

export interface PieceOption {
  componentId: string;
  evalMode: string;
  /** What the mode asks of the child, from the catalog. */
  what: string;
  /** The catalog's difficulty prior: lower is easier. */
  beta: number;
}

/** One catalog entry's modes the beta can use: those answered with the hands only. */
export function handsOnlyModes(entry: ComponentDefinition | undefined): PieceOption[] {
  if (!entry?.evalModes?.length) return [];
  const base = entry.affordances?.answers;
  return entry.evalModes.flatMap(m => {
    const answers = (m.affordances?.answers ?? base ?? []) as string[];
    if (!answers.length || !answers.every(a => HANDS.has(a))) return [];
    return [{ componentId: entry.id, evalMode: m.evalMode, what: `${m.label}: ${m.description}`.slice(0, 300), beta: m.beta }];
  });
}

/** Every piece the beta may build, easiest first within each activity. */
export function pieceMenu(components: readonly string[] = BETA_COMPONENTS): PieceOption[] {
  return components.flatMap(id => handsOnlyModes(getComponentById(id)).sort((a, b) => a.beta - b.beta));
}

// ── The lesson's state ─────────────────────────────────────────────────────

export type PieceResult = 'right' | 'miss';

export interface PieceTry {
  instanceId: string;
  componentId: string;
  evalMode: string;
  /** Null while the child is still working on it. */
  result: PieceResult | null;
}

export interface ObjectiveRun {
  objective: LessonObjective;
  tries: PieceTry[];
  status: 'open' | 'got' | 'moved_on';
}

/** After this many missed pieces on one objective, the lesson moves on: a child is not ground down on one idea. */
export const MAX_MISSES = 2;

export const startObjectives = (objectives: LessonObjective[]): ObjectiveRun[] =>
  objectives.map(objective => ({ objective, tries: [], status: 'open' }));

/** The objective the lesson is on: the first one still open, or null when the lesson is done. */
export const currentObjective = (runs: readonly ObjectiveRun[]): ObjectiveRun | null => runs.find(r => r.status === 'open') ?? null;

/** The score (0-100) a piece needs to count as got: most of its items right, so one slip is not a miss. */
export const PASS_SCORE = 80;

/** A piece's result as code reads it from the activity's own evaluation (score 0-100). */
export function resultOf(evaluation: { success?: boolean; score?: number } | undefined): PieceResult {
  if (!evaluation) return 'miss';
  if (typeof evaluation.score === 'number' && Number.isFinite(evaluation.score)) return evaluation.score >= PASS_SCORE ? 'right' : 'miss';
  return evaluation.success ? 'right' : 'miss';
}

export type Decision =
  | { next: 'objective'; objectiveId: string; because: 'got' | 'moved_on' }
  | { next: 'again'; objectiveId: string }
  | { next: 'done' };

/**
 * Records a piece's result and decides what comes next. Code decides, never the agent: a right piece closes the
 * objective, a miss tries the same objective again with a different piece, and the second miss moves on.
 */
export function recordResult(runs: ObjectiveRun[], instanceId: string, result: PieceResult): [ObjectiveRun[], Decision] {
  const next = runs.map(r => ({ ...r, tries: r.tries.map(t => (t.instanceId === instanceId ? { ...t, result } : t)) }));
  const run = next.find(r => r.tries.some(t => t.instanceId === instanceId));
  if (!run) return [next, nextObjective(next)];
  const misses = run.tries.filter(t => t.result === 'miss').length;
  if (result === 'right') run.status = 'got';
  else if (misses >= MAX_MISSES) run.status = 'moved_on';
  else return [next, { next: 'again', objectiveId: run.objective.id }];
  const after = nextObjective(next);
  return [next, after.next === 'objective' ? { ...after, because: run.status === 'got' ? 'got' : 'moved_on' } : after];
}

function nextObjective(runs: readonly ObjectiveRun[]): Decision {
  const open = currentObjective(runs);
  return open ? { next: 'objective', objectiveId: open.objective.id, because: 'got' } : { next: 'done' };
}

export function addTry(runs: ObjectiveRun[], objectiveId: string, t: Omit<PieceTry, 'result'>): ObjectiveRun[] {
  return runs.map(r => (r.objective.id === objectiveId ? { ...r, tries: [...r.tries, { ...t, result: null }] } : r));
}

// ── The agent's pick ───────────────────────────────────────────────────────

/** What the tutor agent picks first: one piece for one objective. Pip's lines come once it is built (`PieceLines`). */
export interface PieceChoice {
  componentId: string;
  evalMode: string;
  /** A short title for the piece ("Eggs in the carton"). */
  title: string;
  /** What the piece must show, for the generator: numbers, the scene, where it starts. */
  intent: string;
  /** Why this piece, for the lesson log. */
  why?: string;
}

/**
 * Pip's lines for a built piece, written from what the piece really shows: lines written before the build described
 * "five red counters in the top row" over an empty frame (lab run, 2026-12-28).
 */
export interface PieceLines {
  /** When the piece arrives: one line, no question, or '' (most pieces need none). */
  open: string;
  /** The idea, taught before the child works: one line, no question. */
  teach: string[];
  /** Hands the piece over: "Now you try!" */
  handOver: string;
  /** Said when the piece is passed: yes, and why. */
  right: string;
  /** Said when it is missed: kind, no praise, the idea another way. */
  miss: string;
}

export type PiecePick = PieceChoice & PieceLines;

/** Every way a choice breaks the rules. Empty when it can be built. `missed`: pieces already missed on this objective. */
export function choiceProblems(pick: unknown, menu: readonly PieceOption[], missed: readonly Pick<PieceTry, 'componentId' | 'evalMode'>[] = []): string[] {
  if (!pick || typeof pick !== 'object') return ['send the piece'];
  const p = pick as Partial<PieceChoice>;
  const out: string[] = [];
  if (!menu.some(o => o.componentId === p.componentId && o.evalMode === p.evalMode)) {
    out.push(`componentId and evalMode must be one pair from the menu: ${menu.map(o => `${o.componentId}/${o.evalMode}`).join(', ')}`);
  }
  if (missed.some(m => m.componentId === p.componentId && m.evalMode === p.evalMode)) {
    out.push(`the child just missed ${p.componentId}/${p.evalMode}: pick a different piece, an easier one or the same idea shown another way`);
  }
  if (typeof p.title !== 'string' || !p.title.trim() || p.title.split(/\s+/).length > 6) out.push('title: two to six plain words');
  if (typeof p.intent !== 'string' || p.intent.trim().length < 10 || p.intent.length > 600) out.push('intent: one or two sentences on what the piece must show');
  return out;
}

/** Every way Pip's lines for a piece break the director's line rules. */
export function linesProblems(lines: unknown): string[] {
  if (!lines || typeof lines !== 'object') return ['send the lines'];
  const p = lines as Partial<PieceLines>;
  const out: string[] = [];
  // The child's turn comes after at most about two sentences (Chris's teach-check-apply design, 12-27): the open line is
  // optional, and the idea is one line.
  if (p.open !== '') out.push(...lineProblems(p.open, 'open', { question: 'none', praise: false }));
  if (!Array.isArray(p.teach) || p.teach.length !== 1) out.push('teach: exactly one line');
  else p.teach.forEach((t, i) => out.push(...lineProblems(t, `teach ${i + 1}`, { question: 'none', praise: false })));
  out.push(...lineProblems(p.handOver, 'handOver', { praise: false }));
  out.push(...lineProblems(p.right, 'right', { question: 'none' }));
  out.push(...lineProblems(p.miss, 'miss', { question: 'none', praise: false }));
  // Pip says these lines herself: "Find the number Pip asks for" (lab run, 12-28) is her talking about herself.
  for (const [k, v] of Object.entries(p)) {
    const said = Array.isArray(v) ? v.join(' ') : v;
    if (typeof said === 'string' && /\bPip\b/.test(said)) out.push(`${k} names Pip; Pip is the one speaking, so say "I" or leave it out`);
  }
  return out;
}

/** Both checks, for a whole pick. */
export const pickProblems = (pick: unknown, menu: readonly PieceOption[], missed: readonly Pick<PieceTry, 'componentId' | 'evalMode'>[] = []): string[] =>
  [...choiceProblems(pick, menu, missed), ...linesProblems(pick)];

// ── Building a piece ───────────────────────────────────────────────────────

/** The one-item manifest a piece is built from, stamped with its objective exactly as a lesson's items are. */
export function pieceManifest(args: {
  topic: string; gradeLevel: string; subject?: string; objective: LessonObjective; pick: PieceChoice; instanceId: string;
}): ExhibitManifest {
  const { topic, gradeLevel, subject, objective, pick, instanceId } = args;
  const manifest: ExhibitManifest = {
    topic, gradeLevel, themeColor: 'blue', ...(subject ? { subject } : {}),
    objectiveBlocks: [{
      objectiveId: objective.id, objectiveText: objective.text, objectiveVerb: objective.verb,
      components: [{
        componentId: pick.componentId as ManifestItem['componentId'], instanceId, title: pick.title, intent: pick.intent,
        config: { targetEvalMode: pick.evalMode, intent: pick.intent },
      }],
    }],
  };
  return { ...manifest, layout: flattenManifestToLayout(manifest, [objective]) };
}

/** The opening exhibit's manifest: the curator brief alone, so the lesson opens with no activity built. */
export function openingManifest(args: { topic: string; gradeLevel: string; subject?: string; title: string; objectives: LessonObjective[] }): ExhibitManifest {
  const manifest: ExhibitManifest = {
    topic: args.topic, gradeLevel: args.gradeLevel, themeColor: 'blue', ...(args.subject ? { subject: args.subject } : {}),
    curatorBrief: { instanceId: 'curator-brief', title: args.title, intent: 'Open the lesson' },
    objectiveBlocks: [],
  };
  return { ...manifest, layout: flattenManifestToLayout(manifest, args.objectives) };
}
