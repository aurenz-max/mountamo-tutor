import { Type, Schema } from "../aiProvider/aiTypes";
import { HundredsChartData, HundredsChartChallenge } from '../../primitives/visual-primitives/math/HundredsChart';
import { PATTERN_DESCRIPTIONS } from '../../primitives/visual-primitives/math/hundredsChartLevers';
import { buildPipTry, CELL_TYPES, type PipSlip } from '../../primitives/visual-primitives/math/hundredsChartWorkspace';
import { ai } from "../aiClient";
import type { GenerationContext } from "../generation/generationContext";
import {
  resolveEvalModeConstraint,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode";
import { difficultyBand } from '../itemSpace';
import { pickSkipLines, skipCountAccept, type SkipCountItem } from '../itemSpace/skipCount';

// ---------------------------------------------------------------------------
// Per-mode instance counts — see PRD_WITHIN_MODE_INSTANCE_DENSITY.md §5a
// One AI call produces all challenges (pool-service), so bumping past 6
// is safe for any mode resolved here.
// ---------------------------------------------------------------------------

type ChallengeType =
  | 'highlight_sequence'
  | 'complete_sequence'
  | 'identify_pattern'
  | 'find_skip_value';

const DEFAULT_INSTANCE_COUNT = 7; // tier fallback (T1)
const MAX_INSTANCE_COUNT = 8;

const COUNT_BY_MODE: Record<ChallengeType, number> = {
  highlight_sequence: 7,
  complete_sequence: 5,
  identify_pattern: 5,
  find_skip_value: 5,
};

function resolveCount(mode: ChallengeType | undefined): number {
  const base = mode != null ? COUNT_BY_MODE[mode] ?? DEFAULT_INSTANCE_COUNT : DEFAULT_INSTANCE_COUNT;
  return Math.max(1, Math.min(MAX_INSTANCE_COUNT, base));
}

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  highlight_sequence: {
    promptDoc: `"highlight_sequence": Student clicks every cell in a skip-count sequence from 1-100.`,
    schemaDescription: "'highlight_sequence' (click all skip-count cells)",
  },
  complete_sequence: {
    promptDoc: `"complete_sequence": First 3 cells are pre-highlighted. Student clicks all remaining cells of the sequence to 100.`,
    schemaDescription: "'complete_sequence' (continue a partially-shown pattern)",
  },
  identify_pattern: {
    promptDoc: `"identify_pattern": Full sequence is shown. Student picks which visual description matches the grid pattern from 4 options.`,
    schemaDescription: "'identify_pattern' (name the visual shape on the grid)",
  },
  find_skip_value: {
    promptDoc: `"find_skip_value": First 3-4 cells are shown. Student picks the correct skip interval from 4 number options.`,
    schemaDescription: "'find_skip_value' (deduce the skip interval)",
  },
};

// ---------------------------------------------------------------------------
// Within-mode SUPPORT TIER (config.difficulty) — second axis of the two-field
// contract: targetEvalMode = WHICH skill (task identity), difficulty = HOW MUCH
// support within it. Hundreds-chart has NO showOptions, so its tiers are
// generator-side STRUCTURAL levers:
//   #1 structural — `givenCells` prefill slice count (complete_sequence /
//      find_skip_value) + distractor closeness (identify_pattern /
//      find_skip_value pools).
//   #2 instruction-as-scaffold — buildInstruction strategy-naming + hint tone.
// The invariant: a tier NEVER changes skipValue / grade-band number pool /
// magnitude / task identity. See memory [[structural-difficulty-not-numeric]]
// and [[feedback_llm-window-code-builds-structure]].
// ---------------------------------------------------------------------------

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; grade-band defaults stand). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

const TIER_GUARDRAIL =
  'Keep every number within this lesson/grade-band scope. This tier changes ' +
  'problem STRUCTURE (how many cells are pre-filled, how close the distractors ' +
  'are) and instruction/hint explicitness — NOT raw magnitude. The skipValue and ' +
  'number pool are fixed; never just "make the numbers bigger".';

/** Scaffolding tone (instruction strategy-naming + hint explicitness, #2). */
interface SupportScaffold {
  promptLines: string[];
}

/** easy → hard scaffolding tone, per pinned eval mode (prompt-tone only). */
function resolveSupportStructure(mode: ChallengeType, tier: SupportTier): SupportScaffold {
  switch (mode) {
    case 'highlight_sequence':
      // No structural prefill lever here (the whole sequence IS the task).
      // The instruction + hint are the only dials.
      return {
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: the instruction NAMES the counting strategy (count by the skip value; the ones digits repeat). Hint is explicit and walks the pattern.'
            : tier === 'medium'
              ? 'MEDIUM: bare task instruction; hint appears only after a miss and nudges the pattern without naming the rule.'
              : 'HARD: bare instruction; terse hint — ask what changes from one cell to the next, never name the count-by rule or a number.',
        ],
      };
    case 'complete_sequence':
      return {
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: more starting cells are pre-filled and the instruction names the strategy ("keep adding the same amount; the ones digits repeat"). Hint is explicit.'
            : tier === 'medium'
              ? 'MEDIUM: the current default prefill; hint nudges the pattern without naming the rule.'
              : 'HARD: the fewest cells are pre-filled (still ≥2); terse hint — ask what the gap between highlighted cells is, never name the skip value.',
        ],
      };
    case 'find_skip_value':
      return {
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: more cells are shown and the distractor options are FAR from the answer; hint is explicit ("subtract two highlighted numbers next to each other").'
            : tier === 'medium'
              ? 'MEDIUM: current cell count + distractor spread; hint nudges without naming the interval.'
              : 'HARD: the fewest cells are shown (still ≥3) and the distractors are ADJACENT (answer ±1), so the student must compute carefully; terse hint, never name the value.',
        ],
      };
    case 'identify_pattern':
      // RECOGNITION mode — the pattern shape IS the answer, so neither the
      // instruction NOR the hint may name it at any tier. The lever is purely
      // distractor closeness (handled in resolveProblemShape) + hint depth.
      return {
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: the distractor descriptions are far-off / obviously wrong; hint may use shape vocabulary ("look at the rows vs the columns") WITHOUT naming the correct shape.'
            : tier === 'medium'
              ? 'MEDIUM: the current distractor pool; hint nudges where to look without naming the shape.'
              : 'HARD: the distractors are near-misses (plausible shapes); terse hint — never name or strongly hint the correct shape.',
        ],
      };
  }
}

// ---------------------------------------------------------------------------
// Structural PROBLEM difficulty (the second thing config.difficulty drives).
// In-mode, structural, never magnitude. Each mode exposes ONE lever:
//   complete_sequence → prefill slice count (5 / 3 / 2-FLOOR)
//   find_skip_value   → prefill slice count (5 / 4 / 3-FLOOR) + distractor closeness
//   identify_pattern  → distractor closeness (far / current / near-miss)
//   highlight_sequence→ none structural (instruction/hint only)
// Numeric levers (prefill counts, distractor pool) are CODE-ENFORCED in
// buildChallenge; never trusted to the LLM.
// ---------------------------------------------------------------------------

type DistractorCloseness = 'far' | 'current' | 'near';

interface ProblemShape {
  /** complete_sequence / find_skip_value: exact pre-fill cell count to enforce. */
  prefillCount?: number;
  /** identify_pattern / find_skip_value: how close the distractor options sit. */
  distractorCloseness?: DistractorCloseness;
}

/**
 * Structural levers, code-enforced in buildChallenge. FLOORS (task collapses
 * otherwise): complete_sequence ≥2 given cells (fewer → it IS highlight_sequence);
 * find_skip_value ≥3 given cells (2 = under-determined interval). prefillCount is
 * additionally clamped against the sequence length in buildChallenge so a
 * prefill can never swallow the whole answer set.
 */
function resolveProblemShape(mode: ChallengeType, tier: SupportTier): ProblemShape {
  switch (mode) {
    case 'complete_sequence':
      return { prefillCount: tier === 'easy' ? 5 : tier === 'medium' ? 3 : 2 };
    case 'find_skip_value':
      return {
        prefillCount: tier === 'easy' ? 5 : tier === 'medium' ? 4 : 3,
        distractorCloseness: tier === 'hard' ? 'near' : 'far',
      };
    case 'identify_pattern':
      return {
        distractorCloseness: tier === 'easy' ? 'far' : tier === 'medium' ? 'current' : 'near',
      };
    case 'highlight_sequence':
    default:
      return {};
  }
}

/**
 * Combined tier prompt block: scaffolding tone (resolveSupportStructure) — the
 * structural levers (resolveProblemShape) are code-enforced, not LLM-shaped, so
 * they need no prompt lines beyond the scaffolding tone, but TIER_GUARDRAIL
 * already states the structure-not-magnitude contract.
 */
function buildTierPromptSection(mode: ChallengeType, tier: SupportTier): string {
  const lines = resolveSupportStructure(mode, tier).promptLines;
  return `\n## WITHIN-MODE SUPPORT TIER "${tier}" (scaffolding + structural — NOT bigger numbers)\n${lines.map((l) => `- ${l}`).join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// Schema — the model provides only title/description and per-challenge type +
// skipValue + hint. The `instruction` field is generated deterministically
// inside buildChallenge so it cannot desync with the canonical cell data
// (SP-17). The `hint` is shown after a wrong answer and makes no structural
// claims about cells, so it stays LLM-generated.
// ---------------------------------------------------------------------------

function buildHundredsChartSchema(count: number, legalSkips: number[]): Schema {
  return {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Fun, kid-friendly title (e.g., 'Skip-Count Safari!', 'The Fives Train')",
    },
    description: {
      type: Type.STRING,
      description: "One-sentence description of what the student will explore",
    },
    challenges: {
      type: Type.ARRAY,
      description: `Exactly ${count} challenges, each a DIFFERENT (type, skipValue) pair — the count is exactly the number of distinct pairs available, so no pair repeats.`,
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            description: "'highlight_sequence', 'complete_sequence', 'identify_pattern', or 'find_skip_value'",
          },
          skipValue: {
            type: Type.INTEGER,
            description: `Skip interval — MUST be one of: ${legalSkips.join(', ')}${legalSkips.includes(1) ? ' (1 = count in order, no skipping)' : ''}. Prefer a DIFFERENT value per challenge.`,
          },
          hint: {
            type: Type.STRING,
            description: "Helpful, encouraging hint shown after a wrong answer. Must not give away the answer or the skip value.",
          },
        },
        required: ["type", "skipValue", "hint"],
      },
    },
  },
  required: ["title", "description", "challenges"],
  };
}

// ---------------------------------------------------------------------------
// Deterministic helpers — all math + instruction text computed here, never
// by the LLM. Eliminates SP-17 (instruction-data desync) by construction.
// ---------------------------------------------------------------------------

function buildSequence(skipValue: number, startNumber: number, gridMax: number): number[] {
  const seq: number[] = [];
  for (let n = startNumber; n <= gridMax; n += skipValue) {
    seq.push(n);
  }
  return seq;
}

/**
 * Instruction text — modality #2 (instruction-as-scaffold). At the EASY tier
 * the instruction NAMES the counting strategy (count by N, the ones digits
 * repeat); at medium/hard it is the bare task. identify_pattern is a RECOGNITION
 * mode — the shape IS the answer, so its instruction never gains a strategy
 * name at any tier. `givenCount` keeps the prose honest about how many cells are
 * pre-filled (which the tier changes). `tier == null` → byte-identical default.
 *
 * `gridMax` keeps the prose honest about where the chart actually ENDS. It used
 * to be the literal "100" while the grid was always 1-100; once the lesson
 * window became resolvable (a "counting to 10" lesson renders a 1-10 chart) a
 * hardcoded 100 told the student to walk off the end of the board.
 *
 * Two skip=1 carve-outs, both live only inside a resolved sub-100 window:
 *   • "Count by 1s" is not a skip-counting strategy — it is just counting, so
 *     the by-1s instruction is written in counting language.
 *   • "the ones digits repeat in a pattern" is a 10-wide-grid observation. On a
 *     single-row (gridMax ≤ 10) chart there is no second row to repeat into, so
 *     the tip is withheld rather than stated falsely.
 */
function buildInstruction(
  type: string,
  skipValue: number,
  givenCount: number,
  tier: SupportTier | null,
  gridMax: number,
  startNumber: number = skipValue,
): string {
  const namesStrategy = tier === 'easy';
  // A count that does not start at its own step (by 10s from 23, by 5s from 35) names where it starts: the
  // learner cannot tap the first number otherwise.
  if (type === 'highlight_sequence' && skipValue > 1 && startNumber !== skipValue) {
    return namesStrategy
      ? `Start at ${startNumber}. Count by ${skipValue}s and tap every number you land on, all the way to ${gridMax}.${gridMax > 10 ? ' Tip: the ones digits repeat in a pattern.' : ''}`
      : `Start at ${startNumber} and count by ${skipValue}s. Tap every number you land on, all the way to ${gridMax}.`;
  }
  // The ones-digit pattern only exists once the grid wraps to a second row.
  const onesDigitTip = gridMax > 10 ? ' Tip: the ones digits repeat in a pattern.' : '';
  switch (type) {
    case 'highlight_sequence':
      if (skipValue === 1) {
        return namesStrategy
          ? `Tap the numbers in order, one at a time, all the way to ${gridMax}. Tip: say each number out loud as you tap it.`
          : `Tap every number in order, all the way to ${gridMax}.`;
      }
      return namesStrategy
        ? `Count by ${skipValue}s and tap every number you land on, all the way to ${gridMax}.${onesDigitTip}`
        : `Tap every number in the skip-counting-by-${skipValue}s pattern, all the way to ${gridMax}.`;
    case 'complete_sequence':
      return namesStrategy
        ? `The first ${givenCount} numbers are highlighted. Keep adding ${skipValue} each time — tap all the remaining numbers in the pattern up to ${gridMax}.`
        : `The first ${givenCount} numbers are highlighted. Tap all the remaining numbers in the pattern up to ${gridMax}.`;
    case 'identify_pattern':
      // Recognition: never name the shape, any tier.
      return `Look at the highlighted cells. Which description best matches the visual pattern on the grid?`;
    case 'find_skip_value':
      return `Look at the highlighted numbers. What is the skip value (how much is added each step)?`;
    default:
      return `Look at the highlighted numbers.`;
  }
}

/**
 * Pip's tries (USER 2026-12-27: elevate the old number tools): from the second cell item on (highlight or complete),
 * every other one opens with Pip's wrong try on the chart, and the child checks and fixes it. A lesson has three to five
 * items, so the pilot's "third build on" would leave most lessons with none; the first cell item is still the child's
 * own. Pip's slip is a known one (`PipSlip`), taking turns: the jump onto a new row (or, by 10s, one right for ten
 * more), then a number left out where the tens change. The key, the chart's check and the misses are unchanged: the
 * fixed chart is the item's own answer. Runs after every gate, so the item it stamps is the item the child sees.
 */
export function stampPipTries(challenges: HundredsChartChallenge[]): void {
  let cellItems = 0, tries = 0;
  for (const c of challenges) {
    if (!CELL_TYPES.has(c.type)) continue;
    cellItems += 1;
    delete c.pipCells; delete c.pipSlip;
    if (cellItems < 2 || cellItems % 2 === 1) continue;
    const rowSlip: PipSlip = c.skipValue === 10 ? 'one_right' : 'row_end';
    const order: PipSlip[] = tries % 2 === 0 ? [rowSlip, 'skipped'] : ['skipped', rowSlip];
    for (const slip of order) {
      const cells = buildPipTry(c, slip);
      if (!cells) continue;
      c.pipCells = cells;
      c.pipSlip = slip;
      c.instruction = `${c.instruction} Pip tried it first: Pip's numbers are orange. Check Pip's numbers and fix them.`;
      tries += 1;
      break;
    }
  }
}

// Correct visual pattern descriptions per skip value: `PATTERN_DESCRIPTIONS` in hundredsChartLevers.ts, shared with
// the identify_pattern levers (model chart, simpler chart) so a caption is always an option's exact text.

/** Skip-value distractor options for find_skip_value */
const SKIP_VALUE_DISTRACTORS: Record<number, number[]> = {
  1:  [2, 3, 5],
  2:  [3, 5, 10],
  3:  [2, 4, 5],
  4:  [2, 3, 5],
  5:  [2, 3, 10],
  6:  [3, 5, 8],
  7:  [5, 6, 9],
  8:  [4, 6, 10],
  9:  [7, 8, 10],
  10: [2, 5, 20],
};

/** Grade-appropriate skip values */
/** The four modes, as the single source for both the parse filter and the cap. */
const validChallengeTypes = new Set<ChallengeType>([
  'highlight_sequence',
  'complete_sequence',
  'identify_pattern',
  'find_skip_value',
]);

const GRADE_SKIP_VALUES: Record<string, number[]> = {
  '1': [2, 5, 10],
  '2': [2, 5, 10],
  '3': [2, 3, 4, 5],
  '4': [3, 4, 6, 7, 8, 9],
};

// ---------------------------------------------------------------------------
// NUMERIC WINDOW — the chart's ceiling comes from the lesson, not from the
// primitive's name.
//
// The defect this closes: buildSequence/buildInstruction/gridMax all hardcoded
// 100, and the objective section mined `intent` for a skip INTERVAL only. So a
// Kindergarten "counting to 10" lesson whose manifest intent read "Introduce the
// numbers 1-10 in order ... use the highlight mode for numbers 1 to 10" rendered
// the full 1-100 board and asked the student to "Count by 5s and tap every
// number you land on, all the way to 100" — the window was structurally
// invisible, and no grade pool contained 1, so "count in order" was unreachable
// at any grade. Template: generate-number-sequencer's resolveNumberSequencerRange
// (one temperature-0 Flash Lite call, explicit-bound-only).
//
// The chart always starts at 1 (that is what makes it a hundreds chart), so
// only the ceiling is resolved. Absent an explicit lesson bound the legacy
// 1-100 board stands byte-for-byte.
// ---------------------------------------------------------------------------

/** Below 10 it stops being a chart; above 100 it stops being a hundreds chart. */
const CHART_WINDOW_MIN = 10;
const CHART_WINDOW_MAX = 100;

const chartScopeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    hasExplicitRange: {
      type: Type.BOOLEAN,
      description: 'True ONLY when the lesson itself names or clearly implies a highest number.',
    },
    max: {
      type: Type.INTEGER,
      description: 'The highest number the lesson works with (10-100). 100 when unbounded.',
    },
    namedSkips: {
      type: Type.ARRAY,
      items: { type: Type.INTEGER },
      description:
        'The skip-counting intervals the lesson NAMES, as integers (e.g. "count by 2s and 5s" '
        + '-> [2, 5]; "counting by tens" -> [10]). Empty when the lesson names none. Read the '
        + 'words as well as the digits ("by fives" is 5). Never invent an interval the lesson '
        + 'does not name.',
    },
  },
  required: ['hasExplicitRange', 'max', 'namedSkips'],
};

/** What one lesson bounds about a chart: how far it counts, and by what. */
interface ChartScope {
  /** Resolved ceiling, or null when the lesson names none (the 1-100 board stands). */
  max: number | null;
  /** The intervals the lesson names, unfiltered. Empty when it names none. */
  namedSkips: number[];
}

const UNSCOPED: ChartScope = { max: null, namedSkips: [] };

/**
 * Resolve what the lesson bounds about this chart, from its own words: the ceiling
 * and the skip intervals it names. Both come back empty for a generic lesson, which
 * leaves the legacy 1-100 board and the full grade pool untouched.
 *
 * The intervals are read by the model, not by a regex over the objective: "by fives"
 * and "counting in tens" are ordinary lesson prose that no pattern catches, and the
 * model is already reading this text for the ceiling ([[schema-over-regex-and-prompt]]).
 * Runs on every render, including one whose gridMax is pinned by the manifest — the
 * pin settles the ceiling, never which intervals the lesson is about.
 */
export async function resolveChartScope(
  topic: string,
  objectiveText: string | undefined,
  intent: string | undefined,
): Promise<ChartScope> {
  try {
    const result = await ai.models.generateContent({
      model: 'fast',
      contents: `Resolve the numeric ceiling for ONE hundreds-chart activity.

TOPIC: "${topic}"
${objectiveText ? `LEARNING OBJECTIVE: "${objectiveText}"\n` : ''}${intent ? `COMPONENT INTENT: "${intent}"\n` : ''}
A hundreds chart is a grid of 1..max, 10 numbers per row. Return the highest number the LESSON works with, and the skip intervals it names.

Return hasExplicitRange=true ONLY when the lesson content itself names or clearly implies a highest number.
Examples: "counting to 10" -> 10; "numbers 1 to 20 in order" -> 20; "skip count within 50" -> 50; "count to 100" -> 100.
- Do NOT treat grade names ("Grade 1"), challenge counts, dates, IDs, or generic "number practice"/"skip counting patterns" as a ceiling.
- Clamp max to at least ${CHART_WINDOW_MIN} and at most ${CHART_WINDOW_MAX}.
- If the lesson names no ceiling, return hasExplicitRange=false, max=${CHART_WINDOW_MAX}.

namedSkips: every skip-counting interval the lesson names, digits or words.
Examples: "count by 2s and 5s" -> [2, 5]; "skip count by fives to 100" -> [5]; "counting in tens" -> [10]; "count to 20 in order" -> []; "skip counting patterns" -> [].
- Return [] whenever the lesson leaves the interval open. Never add an interval it does not name.`,
      config: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: chartScopeSchema,
      },
    });
    if (!result.text) return UNSCOPED;
    const parsed = JSON.parse(result.text) as {
      hasExplicitRange?: unknown;
      max?: unknown;
      namedSkips?: unknown;
    };
    const namedSkips = Array.isArray(parsed.namedSkips)
      ? parsed.namedSkips
        .map((value) => Math.round(Number(value)))
        .filter((value) => Number.isInteger(value) && value >= 1 && value <= CHART_WINDOW_MAX)
      : [];
    if (parsed.hasExplicitRange !== true) return { max: null, namedSkips };
    const max = Math.round(Number(parsed.max));
    if (!Number.isFinite(max)) return { max: null, namedSkips };
    return { max: Math.min(CHART_WINDOW_MAX, Math.max(CHART_WINDOW_MIN, max)), namedSkips };
  } catch (error) {
    console.warn('[HundredsChart] scope resolution failed:', error);
    return UNSCOPED;
  }
}

/** A sequence shorter than this is not a pattern the student can read. */
const MIN_SEQUENCE_CELLS = 4;

/**
 * Intersect the grade's skip pool with what the resolved window can actually
 * hold. On the default 1-100 board every grade pool survives untouched, so this
 * is a no-op for unbounded lessons.
 *
 * Two things happen once the window shrinks:
 *   • skips too coarse to draw a pattern drop out (by-10s on a 1-10 board is
 *     one cell, not a sequence), and
 *   • counting by ONES enters the pool at windows ≤20 — at that scale "say the
 *     numbers in order" IS the skill, and it is the one interval no grade pool
 *     ever offered. Without it a "counting to 10" lesson has no legal move.
 *
 * Never returns empty: a window that starves the whole pool still yields by-1s.
 */
export function resolveLegalSkips(gradeSkips: number[], gridMax: number): number[] {
  const fits = gradeSkips.filter((sv) => Math.floor(gridMax / sv) >= MIN_SEQUENCE_CELLS);
  if (gridMax <= 20) return [1, ...fits];
  return fits.length > 0 ? fits : [gradeSkips[0]];
}

/**
 * Narrow the pool to the intervals the LESSON names.
 *
 * The defect this closes (HC-4): a K objective reading "count by 2s and 5s" drew
 * from the whole band-1 pool [2, 5, 10], so one or two challenges per session asked
 * the child to count by 10s - a skill the lesson was not teaching and the curriculum
 * had not reached. The grade pool is a CAPABILITY ceiling; the objective is the
 * assignment, and where it names the intervals it is the tighter of the two.
 *
 * An interval the window cannot hold is dropped before it gets here, and a lesson
 * whose every named interval is unholdable falls back to the window pool rather than
 * shipping a one-cell "sequence".
 */
export function restrictToNamedSkips(pool: number[], named: number[]): number[] {
  const holdable = named.filter((skip) => pool.includes(skip));
  return holdable.length > 0 ? Array.from(new Set(holdable)).sort((a, b) => a - b) : pool;
}

/**
 * A hint that cannot name the answer, whatever mode it lands on. The deterministic
 * paths (empty-model fallback, distinct-problem top-up) write their own hints, and
 * "start at 5 and keep adding 5" IS the answer to find_skip_value.
 */
function genericHint(type: string): string {
  return type === 'find_skip_value' || type === 'identify_pattern'
    ? 'Look at the highlighted numbers - how far apart are they each time?'
    : 'Make the same size jump every time, and tap every number you land on.';
}

/** Obviously-wrong "far" pattern distractors (used at the easy tier). The
 *  per-sv `distractors` above are the plausible "current"/"near" pool. */
const FAR_PATTERN_DISTRACTORS = [
  'They are scattered randomly',
  'They fill every row completely',
  'They fill the whole grid',
];

function getPatternOptions(
  sv: number,
  closeness: DistractorCloseness = 'current',
): { options: string[]; correctAnswer: string } {
  const entry = PATTERN_DESCRIPTIONS[sv] ?? PATTERN_DESCRIPTIONS[5];
  // 'far' (easy) → obvious non-shape distractors; 'current'/'near' → the
  // plausible per-sv pool (near-miss shapes). Same correct answer always.
  const distractors =
    closeness === 'far'
      ? FAR_PATTERN_DISTRACTORS.filter(d => d !== entry.correct).slice(0, 3)
      : entry.distractors;
  const allOptions = [entry.correct, ...distractors];
  const shuffled = allOptions.sort(() => Math.random() - 0.5);
  return { options: shuffled, correctAnswer: entry.correct };
}

/** Adjacent (answer ±1) numeric distractors for the HARD find_skip_value tier:
 *  the student can't eliminate by gross magnitude and must compute carefully.
 *  In-scope: drawn from sv-2..sv+2, clamped to the valid 2-10 interval. */
function nearSkipDistractors(sv: number): number[] {
  // Up to 20, so a count by 10s still gets three neighbours (9, 11, 8), not two.
  const candidates = [sv - 1, sv + 1, sv - 2, sv + 2, sv + 3]
    .filter(d => d >= 2 && d <= 20 && d !== sv);
  return Array.from(new Set(candidates)).slice(0, 3);
}

function getSkipValueOptions(
  sv: number,
  closeness: DistractorCloseness = 'current',
): { options: string[]; correctAnswer: string } {
  const distractors =
    closeness === 'near'
      ? nearSkipDistractors(sv)
      : (SKIP_VALUE_DISTRACTORS[sv] ?? [2, 5, 10]);
  const allNums = [sv, ...distractors.filter(d => d !== sv)].slice(0, 4);
  const shuffled = allNums.sort(() => Math.random() - 0.5);
  return { options: shuffled.map(String), correctAnswer: String(sv) };
}

/** Floors that keep each mode's identity intact when the tier changes prefill:
 *  complete_sequence ≥2 given cells (fewer collapses into highlight_sequence);
 *  find_skip_value ≥3 given cells (2 = under-determined interval). prefillCount
 *  is also clamped so it never swallows the whole answer set (leave ≥1 to find).
 */
const PREFILL_FLOOR: Partial<Record<ChallengeType, number>> = {
  complete_sequence: 2,
  find_skip_value: 3,
};

/** Resolve the prefill slice count for a mode under a tier, applying the mode's
 *  floor and clamping against the sequence length so ≥1 cell is always left to
 *  answer (find_skip_value uses all given cells as its data, so it isn't clamped
 *  for an answer set — only floored). */
function resolvePrefillCount(
  type: ChallengeType,
  seqLen: number,
  defaultCount: number,
  shape: ProblemShape | null,
): number {
  const requested = shape?.prefillCount ?? defaultCount;
  const floor = PREFILL_FLOOR[type] ?? 0;
  let n = Math.max(floor, requested);
  if (type === 'complete_sequence') {
    // Leave at least one cell to find; never prefill the entire sequence.
    n = Math.min(n, Math.max(floor, seqLen - 1));
  } else {
    n = Math.min(n, seqLen);
  }
  return n;
}

/**
 * Build the full challenge data deterministically from type + skipValue.
 * The model provides only the hint text. `tier` (when present) drives the
 * structural levers — prefill slice count + distractor closeness — which are
 * code-enforced here, never trusted to the LLM. `tier == null` reproduces the
 * pre-tier defaults byte-for-byte.
 */
function buildChallenge(
  index: number,
  type: string,
  skipValue: number,
  hint: string,
  tier: SupportTier | null = null,
  gridMax: number = 100,
  start?: number,
): HundredsChartChallenge {
  // Tidy multiples (by-1s starts at 1) unless an item-space count names its start.
  const asked = start ?? skipValue;
  // find_skip_value: a count shown from its own step puts the answer on the board as the first highlighted number
  // (by 5s: 5, 10, 15), so picking the first number passes without finding the gap. Show it from its second step
  // (10, 15, 20) when the board still holds three cells of it; picking the first number is then `twice_the_step`.
  const startNumber = type === 'find_skip_value' && asked === skipValue && 4 * skipValue <= gridMax ? 2 * skipValue : asked;
  const fullSeq = buildSequence(skipValue, startNumber, gridMax);
  const shape = tier ? resolveProblemShape(type as ChallengeType, tier) : null;

  let givenCells: number[] = [];
  let correctCells: number[] = [];
  let options: string[] = [];
  let correctAnswer = '';

  switch (type) {
    case 'highlight_sequence': {
      correctCells = fullSeq;
      break;
    }
    case 'complete_sequence': {
      // Default 3 (current); tier may raise (easy=5) or lower to the floor (hard=2).
      const prefill = resolvePrefillCount('complete_sequence', fullSeq.length, 3, shape);
      givenCells = fullSeq.slice(0, prefill);
      const givenSet = new Set(givenCells);
      // correctCells = fullSeq minus givenCells → a bigger easy slice auto-removes
      // those from the answer set, so a prefill can never include the answer.
      correctCells = fullSeq.filter(n => !givenSet.has(n));
      break;
    }
    case 'identify_pattern': {
      givenCells = fullSeq;
      correctCells = fullSeq;
      const patternOpts = getPatternOptions(skipValue, shape?.distractorCloseness);
      options = patternOpts.options;
      correctAnswer = patternOpts.correctAnswer;
      break;
    }
    case 'find_skip_value': {
      // Default 4 (current); tier may raise (easy=5) or lower to the floor (hard=3).
      const prefill = resolvePrefillCount('find_skip_value', fullSeq.length, 4, shape);
      givenCells = fullSeq.slice(0, prefill);
      correctCells = givenCells;
      const skipOpts = getSkipValueOptions(skipValue, shape?.distractorCloseness);
      options = skipOpts.options;
      correctAnswer = skipOpts.correctAnswer;
      break;
    }
  }

  return {
    id: `c${index + 1}`,
    type: type as HundredsChartChallenge['type'],
    instruction: buildInstruction(type, skipValue, givenCells.length, tier, gridMax, startNumber),
    skipValue,
    startNumber,
    givenCells,
    correctCells,
    correctAnswer,
    options,
    hint,
    ...(tier ? { supportTier: tier } : {}),
  };
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

type HundredsChartConfig = {
  skipValue?: number;
  gradeBand?: '1' | '2' | '3' | '4';
  challengeTypes?: string[];
  targetEvalMode?: string;
  intent?: string;
  /** Explicit chart ceiling from the manifest. Outranks the resolved window. */
  gridMax?: number;
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * Second axis of the two-field contract: targetEvalMode = which skill,
   * difficulty = how much scaffolding/structural support within it. NEVER
   * changes skipValue, the grade-band number pool, or magnitude.
   */
  difficulty?: string;
};

/**
 * Canonical-grade → gradeBand mapper (reader-fit 14i, an instance of systemic 14m).
 *
 * The band previously came from `config?.gradeBand ?? '2'` — a hard default that
 * never read `ctx.grade`, so every production lesson ran band '2': a Grade-1
 * lesson stamped "Grade 2" (the component hands `Grade ${gradeBand}` to the live
 * tutor) and bands '3'/'4' with their richer skip pools were unreachable. The
 * band picks the skip-value pool, so it has to come from the canonical grade
 * whenever there is one. Returns null when there isn't (the '2' default stands).
 * K clamps to '1' (the chart's floor rung); grades 5+ clamp to '4' (the ceiling).
 */
export function hundredsChartGradeBandFromGrade(grade?: string): '1' | '2' | '3' | '4' | null {
  if (!grade) return null;
  const g = grade.trim().toUpperCase();
  if (g === 'K') return '1';
  const n = parseInt(g, 10);
  if (isNaN(n)) return null;
  if (n <= 1) return '1';
  if (n >= 4) return '4';
  return String(n) as '2' | '3';
}

export const generateHundredsChart = async (
  ctx: GenerationContext,
): Promise<HundredsChartData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const intent = ctx.intent;
  const config = ctx.raw as HundredsChartConfig;
  // ── Resolve eval mode ──
  const evalConstraint = resolveEvalModeConstraint(
    'hundreds-chart',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );

  const effectiveChallengeTypes = evalConstraint?.allowedTypes ?? config?.challengeTypes;
  // Explicit config pin wins; canonical objective grade next; the legacy '2'
  // default only when neither exists (fallback never deleted — 14m template).
  const gradeBand = config?.gradeBand ?? hundredsChartGradeBandFromGrade(ctx.grade) ?? '2';
  const gradeSkips = GRADE_SKIP_VALUES[gradeBand] ?? GRADE_SKIP_VALUES['2'];

  // ── Resolve what the lesson bounds: the ceiling and the intervals it names.
  // An explicit config gridMax pin outranks the resolved ceiling; nothing outranks
  // the named intervals. A generic lesson bounds neither, and keeps the 1-100 board
  // with the untouched grade pool. ──
  const pinnedMax = config?.gridMax != null
    ? Math.min(CHART_WINDOW_MAX, Math.max(CHART_WINDOW_MIN, Math.round(config.gridMax)))
    : null;
  const scope = await resolveChartScope(topic, ctx.objective?.text, intent);
  const gridMax = pinnedMax ?? scope.max ?? CHART_WINDOW_MAX;
  const windowSkips = resolveLegalSkips(gradeSkips, gridMax);
  const namedPool = restrictToNamedSkips(windowSkips, scope.namedSkips);
  // An explicit config.skipValue is a soft "include this one", never a restriction,
  // so it survives the narrowing whenever the window allowed it at all.
  const legalSkips = config?.skipValue != null
    && windowSkips.includes(config.skipValue)
    && !namedPool.includes(config.skipValue)
    ? [...namedPool, config.skipValue].sort((a, b) => a - b)
    : namedPool;
  console.log(
    `[HundredsChart] numeric window: 1-${gridMax} `
    + `(source=${pinnedMax ? 'config' : scope.max ? 'topic-intent' : 'default'}) `
    + `→ legal skips [${legalSkips.join(', ')}]`
    + (scope.namedSkips.length > 0
      ? ` (lesson names [${scope.namedSkips.join(', ')}]; window pool was [${windowSkips.join(', ')}])`
      : ''),
  );

  // ── Resolve per-mode instance count (only meaningful when an eval mode is pinned) ──
  const singleMode = effectiveChallengeTypes && effectiveChallengeTypes.length === 1
    ? (effectiveChallengeTypes[0] as ChallengeType)
    : undefined;

  // ── Cap the session at the number of DISTINCT problems that exist ──
  // Everything a challenge shows is derived from (type, skipValue) once the board and
  // the tier are fixed, so a session cannot hold more problems than that product. The
  // atlas caught the arithmetic: 7 highlight_sequence slots against a two-interval
  // lesson shipped by-5s-from-5 five times, byte-identical. Asking for exactly the
  // distinct count is not a cap below the lesson's intent — it IS the intent, sized
  // ([[trust-intent-over-hardcoded-caps]]).
  const sessionTypes = (effectiveChallengeTypes ?? Array.from(validChallengeTypes)) as ChallengeType[];
  const requestedCount = resolveCount(singleMode);

  // ── Item space (skip-count): with a tier, code picks each count (its step AND its start) at the tier's
  // band. Before, every tier drew the same counts from their own step (2, 4, 6 / 5, 10, 15 / 10, 20, 30;
  // 10-14 probe) and only the prefill moved, and a lesson naming one interval shipped one challenge.
  // identify_pattern stays on its own path: the shape is set by the step, and its descriptions are written
  // for counts from the step. ──
  const spaceBand = difficultyBand(config?.difficulty);
  let spacePicks: SkipCountItem[] = [];
  if (spaceBand && singleMode && singleMode !== 'identify_pattern') {
    // The board's end is not the line's: the chart draws every count to its own end, so only the grade's scope
    // bounds the start (a by-10s line capped at 100 could start at 20 at most).
    const lesson = skipCountAccept(ctx.grade, scope.namedSkips);
    // On the chart: forward, from 1 up (a count from 0 is the count from its step), six cells or more, and an
    // interval this board allows.
    const drawable = (it: SkipCountItem) => lesson(it) && it.direction === 'forward' && it.start >= 1
      && legalSkips.includes(it.step) && it.start + 5 * it.step <= gridMax;
    const log = (m: string) => console.log(`[HundredsChart] Item space skip-count: ${m}`);
    const picks = pickSkipLines(requestedCount, spaceBand, drawable, log, Math.min(3, requestedCount));
    // A one-interval lesson holds few counts in a third (by 10s: one rote count, three from a multiple): three
    // distinct counts make a session, as the old path's distinct-problem cap allows.
    const enough = Math.min(3, requestedCount);
    log(`${singleMode} band [${spaceBand.join(', ')}]: ${picks.length >= enough
      ? picks.map((p) => `${p.step}s from ${p.start}@${p.beta}`).join(' ') : `${picks.length} of ${requestedCount}; own path kept`}`);
    if (picks.length >= enough) spacePicks = picks;
  }
  const distinctProblems = spacePicks.length || Math.max(1, legalSkips.length * sessionTypes.length);
  const count = Math.min(requestedCount, distinctProblems);
  if (count < requestedCount) {
    console.log(
      `[HundredsChart] session capped ${requestedCount} → ${count} `
      + `(${sessionTypes.length} type(s) × ${legalSkips.length} skip(s) = every distinct problem)`,
    );
    if (count < 3) {
      console.warn(
        `[HundredsChart] only ${count} distinct problem(s) exist for [${sessionTypes.join(', ')}] `
        + `× [${legalSkips.join(', ')}] — below the 3-challenge mastery floor. The lesson's named `
        + `intervals bound this session; widen the objective or blend a second mode.`,
      );
    }
  }

  // ── Resolve support tier (config.difficulty) — DRIVES application per challenge.
  // pinnedType is ONLY for the prompt-section tone (a blend has no single mode). ──
  const supportTier = normalizeSupportTier(config?.difficulty);
  const pinnedType = singleMode;
  const tierSection = pinnedType && supportTier
    ? buildTierPromptSection(pinnedType, supportTier)
    : '';

  // ── Per-instance objective (ctx.intent) — the SPECIFIC focus the manifest
  // assigned to THIS activity (≠ the broad topic). When it names a particular
  // skip-counting interval, concentrate the activity on it (in-pool); otherwise
  // the variety rule below stands. The interval is NEVER shown to the student
  // (instructions/hints stay generic), so this cannot leak a find_skip_value answer.
  const objectiveSection = intent
    ? `\n## PRIMARY OBJECTIVE FOR THIS ACTIVITY\n${intent}\n`
      + `- This is the specific focus the lesson assigned for this activity. The skip pool below is `
      + `ALREADY narrowed to the intervals this lesson works with, and the challenge count is `
      + `exactly the number of distinct problems available — so cover the pool rather than `
      + `favouring one interval, and never reuse a (type, skipValue) pair.\n`
      + (legalSkips.includes(1)
        ? `- skipValue=1 is legal here and means COUNTING IN ORDER (1, 2, 3, ...). When the objective is `
          + `about naming/identifying/ordering the numbers themselves rather than about skip-counting, `
          + `skipValue=1 is the right choice for MOST challenges.\n`
        : '')
    : '';

  // ── Build prompt — the model only picks types/skips and writes hints + topic flavor ──
  const challengeTypeSection = buildChallengeTypePromptSection(evalConstraint, CHALLENGE_TYPE_DOCS);

  const prompt = `
Create a hundreds-chart activity for "${topic}" for ${gradeLevel} students.

A hundreds chart is a grid of 10 numbers per row. THIS chart runs 1 through ${gridMax} — every sequence stops at ${gridMax}. Students explore counting and skip-counting patterns on it.
${objectiveSection}
${challengeTypeSection}
${tierSection}
${!evalConstraint ? `
PROGRESSION (use this order when no eval mode is specified):
1. highlight_sequence — click all cells in the pattern
2. complete_sequence — continue a partially-shown pattern
3. identify_pattern — name the visual pattern
4. find_skip_value — discover the hidden skip rule
` : ''}

RULES:
- Generate exactly ${count} challenges.
- skipValue MUST come from this pool: ${legalSkips.join(', ')}. Any other value is rejected.
- Every challenge must be a DIFFERENT problem: no two challenges may share the same (type, skipValue) pair. The count above is exactly the number of distinct pairs available, so use each pool value before any type repeats. A duplicate pair is rejected in code and replaced.
${config?.skipValue ? `- At least one challenge must use skipValue=${config.skipValue}.` : ''}
${effectiveChallengeTypes ? `- All challenges must use type: ${effectiveChallengeTypes.join(' or ')}.` : ''}
- Hints should guide thinking without giving away the answer or the skip value. Keep them short (one sentence).
- Title and description may reference the topic for flavor; do NOT name specific numbers, rows, or quantities (the chart and instruction handle that).
`;

  logEvalModeResolution('HundredsChart', config?.targetEvalMode, evalConstraint);

  const result = await ai.models.generateContent({
    model: "fast",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: buildHundredsChartSchema(count, legalSkips),
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw: any = result.text ? JSON.parse(result.text) : null;

  if (!raw) {
    throw new Error('No valid hundreds chart data returned from AI API');
  }

  // ── Build challenges deterministically; the model supplies only type/skip/hint ──
  const validTypes = validChallengeTypes;

  const rawChallenges = Array.isArray(raw.challenges) ? raw.challenges : [];
  const challenges: HundredsChartChallenge[] = rawChallenges
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((c: any) => validTypes.has(c.type))
    .slice(0, Math.min(count, rawChallenges.length))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((c: any, i: number) => {
      // The window is code-enforced, not trusted to the LLM: a skip the resolved
      // board cannot hold (by-10s on a 1-10 chart) collapses the sequence to a
      // single cell, so it falls back to a pool value rather than rendering.
      let sv: number = c.skipValue;
      if (!sv || !legalSkips.includes(sv)) {
        const pinned = config?.skipValue;
        sv = pinned && legalSkips.includes(pinned)
          ? pinned
          : legalSkips[i % legalSkips.length];
      }
      return buildChallenge(
        i,
        c.type,
        sv,
        c.hint ?? `Look at the pattern — what do the ones digits have in common?`,
        supportTier, // structural levers code-enforced per challenge from its OWN mode
        gridMax,
      );
    });

  // ── Distinct-problem gate: (type, skipValue) IS the problem ──
  // With the board and tier fixed, two challenges sharing that pair are the same
  // screen twice — the atlas saw by-5s-from-5 five times in one draw. Reject the
  // repeat, then fill the freed slots from the pairs nobody used.
  const seenPairs = new Set<string>();
  const deduped = challenges.filter((challenge) => {
    const pair = `${challenge.type}|${challenge.skipValue}`;
    if (seenPairs.has(pair)) {
      console.warn(`[HundredsChart] Rejected duplicate problem ${pair} — already in this session`);
      return false;
    }
    seenPairs.add(pair);
    return true;
  });
  const duplicatesDropped = challenges.length - deduped.length;
  if (duplicatesDropped > 0) {
    for (const type of sessionTypes) {
      for (const skip of legalSkips) {
        if (deduped.length >= count) break;
        const pair = `${type}|${skip}`;
        if (seenPairs.has(pair)) continue;
        seenPairs.add(pair);
        deduped.push(buildChallenge(deduped.length, type, skip, genericHint(type), supportTier, gridMax));
      }
    }
    console.log(
      `[HundredsChart] Replaced ${duplicatesDropped} duplicate(s) → ${deduped.length} distinct problem(s)`,
    );
  }
  challenges.length = 0;
  challenges.push(...deduped);

  // Fallback if the model returned nothing usable
  if (challenges.length === 0) {
    const pinned = config?.skipValue;
    const sv = pinned && legalSkips.includes(pinned)
      ? pinned
      : legalSkips.includes(5) ? 5 : legalSkips[0];
    const type = effectiveChallengeTypes?.[0] ?? 'highlight_sequence';
    challenges.push(buildChallenge(0, type, sv, genericHint(type), supportTier, gridMax));
    console.log('[HundredsChart] No valid challenges from the model — using fallback');
  }

  // The space path replaces the model's (type, skip) choices: code owns every count; the model wrote the title.
  if (spacePicks.length) {
    challenges.length = 0;
    spacePicks.forEach((p, i) => {
      const c = buildChallenge(i, singleMode!, p.step, genericHint(singleMode!), supportTier, gridMax, p.start);
      challenges.push({ ...c, itemSpace: { space: 'skip-count', structure: p.structure, beta: p.beta } });
    });
  }

  // Ids are positional, so renumber after dedupe/top-up (the component keys on them).
  challenges.forEach((challenge, index) => { challenge.id = `c${index + 1}`; });

  // Pip's tries, after every gate: code picks which items and what Pip got wrong.
  stampPipTries(challenges);

  if (supportTier) {
    const tierBreakdown = challenges
      .map(c => `${c.type}(given=${c.givenCells.length})`)
      .join(', ');
    console.log(
      `[HundredsChart] Support tier "${supportTier}" applied per-challenge ` +
      `(${pinnedType ? `single-mode ${pinnedType}` : 'blended'}) → [${tierBreakdown}]`,
    );
  }

  const typeBreakdown = challenges.map(c => `${c.type}(skip=${c.skipValue})`).join(', ');
  console.log(`[HundredsChart] Final: ${challenges.length} challenge(s) → [${typeBreakdown}]`);

  return {
    title: raw.title ?? `Hundreds Chart — ${topic}`,
    description: raw.description ?? '',
    challenges,
    gridMax,
    gradeBand: gradeBand as '1' | '2' | '3' | '4',
  };
};
