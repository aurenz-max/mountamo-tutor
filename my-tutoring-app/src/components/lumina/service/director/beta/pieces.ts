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
import { UNIVERSAL_CATALOG } from '../../manifest/catalog';
import { recordsAct } from '../../manifest/catalog/affordances';
import { flattenManifestToLayout, type LessonObjective } from '../../manifest/flattenManifest';
import { lineProblems } from '../plan';

/** Answers a piece may ask for. Hands and typing are judged by the activity itself; a spoken answer by the item's own
 *  boss path (Pip's reply, read by the dialogue observer), with the director writing that reply (`directedSpokenAnswer.ts`).
 *  Chris, 12-28: "why would you remove the foundation of my spoken boss modes?" */
const ANSWERS = new Set(['build', 'tap', 'manipulate', 'spoken', 'type']);

/** The evalMode of a piece built from a primitive with no eval modes. */
export const ONLY_MODE = 'default';

export interface PieceOption {
  componentId: string;
  evalMode: string;
  /** What the mode asks of the child, from the catalog. */
  what: string;
  /** The catalog's difficulty prior: lower is easier. */
  beta: number;
  /** Ready-made (a library canvas): what the agent reads about it, since the catalog does not list it. */
  about?: string;
}

/**
 * Activities a model writes item by item in a tool loop: 25 s to 2 minutes (Chris's first run waited 104 s on a
 * practice-studio, 2026-12-28). They are built ahead while the child works, never while the child waits.
 */
export const SLOW_TO_BUILD: ReadonlySet<string> = new Set(['practice-studio', 'wonder-walk', 'deep-dive', 'annotated-example']);

/**
 * Activities a child explores that send no result, found by `tutorWiring.test.ts` (which keeps this list exact). They stay on
 * the menu: the lesson ends one itself when the child has played with it and stopped, and counts it as neither right nor missed.
 */
export const REPORTS_NOTHING: ReadonlySet<string> = new Set(['dot-plot', 'pulley-system-builder', 'wheel-axle-explorer', 'molecule-viewer', 'scale-comparator']);

/**
 * Activities with no boss that tell the tutor nothing when an answer is right (no note, no "correct" sound), kept exact by the same
 * test. Pip cannot answer each answer there, so the tutor is told to pick them only when nothing else teaches the idea. The
 * way off this list is the standard boss (`/add-live-tutor-tools`), never a patch inside the activity.
 */
export const SILENT_ON_A_RIGHT_ANSWER: ReadonlySet<string> = new Set([
  'blueprint-canvas', 'bridge-builder', 'character-web', 'evolution-timeline', 'molecule-viewer', 'moon-phases-lab',
  'pulley-system-builder', 'scale-comparator', 'shape-strength-tester', 'story-talk', 'wheel-axle-explorer',
]);

/**
 * Whether the lesson hears and sees every answer in this activity: it runs on a boss (a ready-made canvas always does). One that does
 * not leaves Pip reading its choices out and waiting: "A, hissing snake; B, Big S" to a child who cannot read, then half a
 * minute of nothing, three times (pretend-child lesson, 2026-12-29).
 */
export const onBoss = (componentId: string, catalog: readonly ComponentDefinition[] = UNIVERSAL_CATALOG): boolean =>
  componentId.startsWith(CANVAS_PREFIX) || Boolean(catalog.find(c => c.id === componentId)?.teachingWorkspace);

/** The activities to choose from: for a pre-reader, those on a boss while there is one. The rest stay for when nothing else is left. */
export function heardFirst<T extends { componentId: string }>(pieces: readonly T[], grade: string): T[] {
  const heard = preReader(grade) ? pieces.filter(p => onBoss(p.componentId)) : [];
  return heard.length ? heard : pieces.slice();
}

/** The menu's mark for those: the tutor cannot follow the child's work in them. */
const UNHEARD = 'LAST RESORT (you cannot hear the child\'s answers in it). ';

/** What the child does in an activity, from its catalog entry, so Pip's hand-over fits it. */
export function howItWorks(componentId: string, catalog: readonly ComponentDefinition[] = UNIVERSAL_CATALOG): string {
  const entry = catalog.find(c => c.id === componentId);
  const task = (entry?.tutoring as { taskDescription?: string } | undefined)?.taskDescription ?? entry?.description ?? '';
  // The template's live values ("{{currentGateIndex}} of {{totalGates}}") say nothing before the activity runs.
  return task.split(/(?<=[.!?])\s+/).filter(s => !s.includes('{{')).join(' ').replace(/\s+/g, ' ').slice(0, 400);
}

/** A library canvas on the menu: `canvas:<id>`, as the lesson manifest names one. */
export const CANVAS_PREFIX = 'canvas:';
export const canvasOption = (c: { id: string; title: string; summary: string }): PieceOption =>
  ({ componentId: `${CANVAS_PREFIX}${c.id}`, evalMode: ONLY_MODE, what: c.title, beta: 1, about: c.summary.replace(/\s+/g, ' ').slice(0, 180) });

/** Pre-readers (preschool, K) get no piece that needs a developing reader. */
const preReader = (grade: string) => /^(k|kindergarten|pre|preschool|toddler|pk)/i.test(grade.trim());

/**
 * One catalog entry's pieces the beta can use: every mode whose answers a lesson can judge (hands, typing, speech), in an
 * activity that records what the child does (so code can read a result and decide). An entry with no modes is one piece.
 */
export function pieceModes(entry: ComponentDefinition | undefined, grade = ''): PieceOption[] {
  if (!entry || !recordsAct(entry) || entry.affordances?.audience === 'caregiver') return [];
  // A 3D camera to orbit or steer is beyond a pre-reader's hands (as `catalogForGradeLevel` drops it from preschool lessons).
  if (preReader(grade) && entry.scene3d) return [];
  const base = entry.affordances;
  const desc = entry.description.replace(/\s+/g, ' ');
  const modes = entry.evalModes?.length
    ? entry.evalModes.map(m => ({ evalMode: m.evalMode, answers: m.affordances?.answers ?? base?.answers, reader: m.affordances?.reader ?? base?.reader,
        what: `${m.label}: ${m.description}`, beta: m.beta }))
    : [{ evalMode: ONLY_MODE, answers: base?.answers, reader: base?.reader, what: desc, beta: 5 }];
  return modes.flatMap(m => {
    const answers = (m.answers ?? []) as string[];
    if (!answers.length || !answers.every(a => ANSWERS.has(a))) return [];
    if (preReader(grade) && (m.reader === 'developing' || answers.includes('type'))) return [];
    return [{ componentId: entry.id, evalMode: m.evalMode, what: m.what.replace(/\s+/g, ' ').slice(0, 160), beta: m.beta }];
  });
}

/** Whether every answer in this activity is said aloud and judged by its boss mode. `evalMode` may be a blend ("a|b"). */
export function answersAloud(componentId: string, evalMode: string | undefined, catalog: readonly ComponentDefinition[] = UNIVERSAL_CATALOG): boolean {
  const entry = catalog.find(c => c.id === componentId);
  if (!entry) return false;
  const modes = entry.evalModes?.length ? entry.evalModes.filter(m => !evalMode || evalMode === 'mixed' || evalMode.split('|').includes(m.evalMode)) : [undefined];
  return modes.length > 0 && modes.every(m => {
    const answers = m?.affordances?.answers ?? entry.affordances?.answers ?? [];
    return answers.length > 0 && answers.every(a => a === 'spoken');
  });
}

/** Every piece the beta may build for a grade, easiest first within each activity: the whole catalog, filtered by what
 *  the session can judge (Chris, 12-28: "why did we not generalize?"). */
export function pieceMenu(grade = '', catalog: readonly ComponentDefinition[] = UNIVERSAL_CATALOG): PieceOption[] {
  // The generic canvas entry names no canvas; the ready-made ones are offered by id (`canvasOption`).
  return catalog.filter(entry => entry.id !== 'agent-canvas').flatMap(entry => pieceModes(entry, grade).sort((a, b) => a.beta - b.beta));
}

/** The menu as the agent reads it: one line per activity, its modes after it. */
export function menuText(menu: readonly PieceOption[], catalog: readonly ComponentDefinition[] = UNIVERSAL_CATALOG, grade = ''): string {
  const byComponent = new Map<string, PieceOption[]>();
  menu.forEach(o => byComponent.set(o.componentId, [...(byComponent.get(o.componentId) ?? []), o]));
  return Array.from(byComponent, ([id, opts]) => {
    if (opts[0].about) return `${id}: READY-MADE "${opts[0].what}". ${opts[0].about} | modes: ${ONLY_MODE}`;
    const desc = (catalog.find(c => c.id === id)?.description ?? '').replace(/\s+/g, ' ').slice(0, 140);
    const modes = opts.map(o => (o.evalMode === ONLY_MODE ? ONLY_MODE : `${o.evalMode} (${o.what.split(':')[0]})`)).join('; ');
    return `${id}: ${SILENT_ON_A_RIGHT_ANSWER.has(id) || REPORTS_NOTHING.has(id) || (preReader(grade) && !onBoss(id, catalog)) ? UNHEARD : ''}${desc} | modes: ${modes}`;
  }).join('\n');
}

// ── The lesson's state ─────────────────────────────────────────────────────

export type PieceResult = 'right' | 'miss';

export interface PieceTry {
  instanceId: string;
  componentId: string;
  evalMode: string;
  /** Null while the child is still working on it, and for one left before it was finished. */
  result: PieceResult | null;
}

export interface ObjectiveRun {
  objective: LessonObjective;
  tries: PieceTry[];
  status: 'open' | 'got' | 'moved_on';
}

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

/** Records what the activity judged. What happens next is the tutor's choice (`next.ts`). */
export const recordResult = (runs: readonly ObjectiveRun[], instanceId: string, result: PieceResult): ObjectiveRun[] =>
  runs.map(r => ({ ...r, tries: r.tries.map(t => (t.instanceId === instanceId ? { ...t, result } : t)) }));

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
  /** Said before the activity comes up, while the last thing is still on the board: what we do next. */
  bring?: string;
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

/** The agent's answer when no piece on the menu teaches the objective. */
export const NONE_FITS = 'none';

/** Every way a choice breaks the rules. Empty when it can be built. `missed`: pieces already missed on this objective. */
export function choiceProblems(pick: unknown, menu: readonly PieceOption[], missed: readonly Pick<PieceTry, 'componentId' | 'evalMode'>[] = []): string[] {
  if (!pick || typeof pick !== 'object') return ['send the piece'];
  const p = pick as Partial<PieceChoice>;
  // Nothing on the menu teaches this objective: say so, never force an activity onto a topic it does not teach.
  if (p.componentId === NONE_FITS) return [];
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
  // The child hears what to do within seconds of the board changing (Chris, 12-28), so what comes before it is short.
  // The child's turn comes after at most about two sentences (Chris's teach-check-apply design, 12-27): the open line is
  // optional, and the idea is one line.
  if (p.bring !== undefined) out.push(...lineProblems(p.bring, 'bring', { question: 'none', max: 12 }));
  if (p.open !== '') out.push(...lineProblems(p.open, 'open', { question: 'none', praise: false }));
  if (!Array.isArray(p.teach) || p.teach.length !== 1) out.push('teach: exactly one line');
  else p.teach.forEach((t, i) => out.push(...lineProblems(t, `teach ${i + 1}`, { question: 'none', praise: false, max: 18 })));
  out.push(...lineProblems(p.handOver, 'handOver', { question: 'none', praise: false }));
  // The activity asks its own task. A hand-over that asks for something else sends the child looking for it: "Can you find the
  // parts that match?" over a true-or-false panel, "Find the part that carries the dirt" over four job cards (12-28).
  if (typeof p.handOver === 'string' && /\b(find|which|where|count|how many|point to|show me)\b/i.test(p.handOver)) out.push('handOver gives a task of its own; the activity asks its own, so only invite the child to start, the way how says it works');
  out.push(...lineProblems(p.right, 'right', { question: 'none' }));
  out.push(...lineProblems(p.miss, 'miss', { question: 'none', praise: false }));
  // Pip says these lines herself: "Find the number Pip asks for" (lab run, 12-28) is her talking about herself.
  for (const [k, v] of Object.entries(p)) {
    const said = Array.isArray(v) ? v.join(' ') : v;
    if (typeof said === 'string' && /\bPip\b/.test(said)) out.push(`${k} names Pip; Pip is the one speaking, so say "I" or leave it out`);
  }
  return out;
}

/** What Pip says for a piece when she has no line of her own: a plain hand-over, and nothing that could describe it wrongly. */
export const PLAIN_LINES: PieceLines = {
  bring: 'Now let\'s try something new!', open: '', teach: [], handOver: 'Your turn! Give it a try.',
  right: 'Yes, you did it!', miss: 'Let\'s look at that one again together.',
};

/** Keeps every line that passes the checks and puts the plain one in place of each that does not: one long line must not cost the rest. */
export function repairLines(lines: Partial<PieceLines>): PieceLines {
  const good = { ...PLAIN_LINES, teach: ['It is ready.'] };
  const ok = <K extends keyof PieceLines>(key: K) => lines[key] !== undefined && !linesProblems({ ...good, [key]: lines[key] }).length;
  return Object.fromEntries((Object.keys(PLAIN_LINES) as (keyof PieceLines)[]).map(k => [k, ok(k) ? lines[k] : PLAIN_LINES[k]])) as unknown as PieceLines;
}

/** Two or more of the things the child is about to find, named in the line that teaches: the check is given away. One is an example. */
export function givenAway(teach: unknown, finds: readonly string[] = []): string[] {
  const line = Array.isArray(teach) ? teach.join(' ') : '';
  const named = finds.filter(f => new RegExp(`\\b${f.replace(/[^a-z' -]/gi, '')}\\b`, 'i').test(line));
  return named.length > 1 ? [`teach names ${named.join(', ')}: those are what the child is about to find. Teach with one other example`] : [];
}

/** Both checks, for a whole pick. */
export const pickProblems = (pick: unknown, menu: readonly PieceOption[], missed: readonly Pick<PieceTry, 'componentId' | 'evalMode'>[] = []): string[] =>
  [...choiceProblems(pick, menu, missed), ...linesProblems(pick)];

// ── Building a piece ───────────────────────────────────────────────────────

/** The one-item manifest a piece is built from, stamped with its objective exactly as a lesson's items are. */
export function pieceManifest(args: {
  topic: string; gradeLevel: string; subject?: string; objective: LessonObjective; pick: PieceChoice & { /** The planner's own settings for it (`lessonPlan.ts`). */ config?: Record<string, unknown> }; instanceId: string;
}): ExhibitManifest {
  const { topic, gradeLevel, subject, objective, pick, instanceId } = args;
  const canvasId = pick.componentId.startsWith(CANVAS_PREFIX) ? pick.componentId.slice(CANVAS_PREFIX.length) : null;
  const manifest: ExhibitManifest = {
    topic, gradeLevel, themeColor: 'blue', ...(subject ? { subject } : {}),
    objectiveBlocks: [{
      objectiveId: objective.id, objectiveText: objective.text, objectiveVerb: objective.verb,
      components: [{
        componentId: (canvasId ? 'agent-canvas' : pick.componentId) as ManifestItem['componentId'], instanceId, title: pick.title, intent: pick.intent,
        // One piece, not a whole activity: a canvas shows its first three problems.
        config: { ...pick.config, ...(canvasId ? { canvasId, targetEvalMode: 'canvas', maxProblems: 3 } : pick.evalMode === ONLY_MODE ? {} : { targetEvalMode: pick.evalMode }), intent: pick.intent },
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
