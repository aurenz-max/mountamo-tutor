/**
 * Base-Ten Blocks Generator - Dedicated service for place value visualizations
 *
 * Extracted from lessonService.ts as part of the registry refactoring.
 * This reduces context window requirements when adding new primitives.
 */

import { Type, Schema } from "../aiProvider/aiTypes";
import { ai } from "../aiClient";
import { difficultyBand, getItemSpace, resolveItemSpace, tierPick } from "../itemSpace";
import type { MultiDigitItem } from "../itemSpace/multiDigit";
import type { GenerationContext } from "../generation/generationContext";
import { BaseTenBlocksData, BaseTenBlocksChallenge } from '../../primitives/visual-primitives/math/BaseTenBlocks';
import {
  resolveEvalModeConstraint,
  constrainChallengeTypeEnum,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from '../evalMode';
import { createNumberPool } from './numberPoolService';
import { analyzeBorrows, buildAdditionOperands, buildSubtractionOperands, countCarries, fromDigits, randInt, toDigits }
  from '../../primitives/visual-primitives/math/baseTenOperands';
import { BASE_TEN_DI_TYPE_DOCS, isBaseTenDiChallengeType } from '../../primitives/visual-primitives/math/baseTenModes';
import { isAskableTarget, MAX_TARGET, MIN_TARGET } from '../../primitives/visual-primitives/math/baseTenScript';
import type { BtMode } from '../../primitives/visual-primitives/math/baseTenModel';
import { selectBlockWorthContrast } from './baseTenRemediation';
import { PIP_TRIES, TWO_WAYS, pipAsk, pipColumns, twoWaysInstruction } from '../../primitives/visual-primitives/math/baseTenWorkspace';
import { adaptationTaskFor, planAdaptation, plannedMode, stampAdaptation } from '../generation/adaptationStep';
import { baseTenTeaching, eligibleBaseTenTeaching } from './placeValueTeachingCapabilities';

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------
// Each entry provides:
//   promptDoc     — injected into the AI prompt (only for allowed types)
//   schemaDescription — concise label for the schema enum description
//
// When an eval mode is active, only the relevant entries are included.
// When no eval mode, all entries are included for mixed-difficulty generation.

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  build_number: {
    promptDoc:
      `"build_number": Student builds a given number from scratch using blocks. `
      + `Set targetNumber to the value they must construct. `
      + `Use encouraging language ("Build the number 247 with blocks!"). `
      + `CRITICAL: the student answers by PLACING BLOCKS (there is no keypad), and the build is `
      + `only correct in STANDARD form — each column holding that digit. So the DECOMPOSITION is `
      + `the work: name the number and nothing else. Do NOT tell them how many of each block to `
      + `place — no "place one ten-rod and the correct number of unit cubes", no "use 2 hundreds `
      + `and 4 tens". "Build the number 12 with blocks." is right; "Build 12 with one ten-rod and `
      + `some ones." hands over the answer. The HINT names a way to work (count each column, start with the ones), never a count, a digit or the number: a hint with a number in it is not shown. `
      + `K-1: numbers 1-20, maxPlace 'tens'. Grades 2-3: numbers 1-999, maxPlace 'hundreds'. `
      + `Grades 4-5: numbers up to 9999, maxPlace 'thousands'. Full scaffolding — concrete manipulative.`,
    schemaDescription: "'build_number' (construct number from blocks)",
  },
  // read_blocks + regroup are PROJECTED from baseTenModes.ts (the DI port's one
  // source for identity, docs and the learner's action story) — never re-typed.
  read_blocks: BASE_TEN_DI_TYPE_DOCS.read_blocks,
  regroup: BASE_TEN_DI_TYPE_DOCS.regroup,
  add_with_blocks: {
    promptDoc:
      `"add_with_blocks": Student adds two numbers using blocks, regrouping as needed. `
      + `Set targetNumber to the SUM. Set secondNumber to the second addend. `
      + `Instruction names both addends: "Add 347 + 285 using blocks." `
      + `Do NOT reveal the sum. Grades 2-3: sums up to 999. Grades 4-5: sums up to 9999.`,
    schemaDescription: "'add_with_blocks' (addition with regrouping)",
  },
  subtract_with_blocks: {
    promptDoc:
      `"subtract_with_blocks": Student subtracts using blocks, borrowing as needed. `
      + `Set targetNumber to the DIFFERENCE. Set secondNumber to the subtrahend. `
      + `Instruction names the minuend and subtrahend: "Subtract 285 from 632 using blocks." `
      + `Do NOT reveal the difference. Grades 2-3: numbers up to 999. Grades 4-5: up to 9999.`,
    schemaDescription: "'subtract_with_blocks' (subtraction with borrowing)",
  },
  build_two_ways: {
    promptDoc:
      `"build_two_ways": Open build. The student shows a number with ANY blocks on an empty mat, then shows the same `
      + `number a different way (34 as 3 tens and 4 ones, then as 2 tens and 14 ones). Code picks every targetNumber and `
      + `writes every instruction, so put any number in range there. Write a short title and description about showing a `
      + `number in more than one way. The HINT names a way to think about the blocks, never a number or a count.`,
    schemaDescription: "'build_two_ways' (show a number two different ways)",
  },
};

// ---------------------------------------------------------------------------
// Within-mode support tiers (config.difficulty → scaffolding level)
// ---------------------------------------------------------------------------
// Second axis of the two-field contract: targetEvalMode = WHICH skill,
// difficulty = HOW MUCH on-screen support within it. NEVER changes the numbers.
// BaseTenBlocks has no showOptions — its scaffolds are hardcoded renders, so the
// levers are new per-challenge component fields (showColumnCounts, showBlocksTotal):
//   - showColumnCounts: the digit readout above each place column (perception aid)
//   - showBlocksTotal:  the live "Blocks Total" panel (self-check aid)
// read_blocks keeps BOTH off at every tier (BT-2: showing them leaks the answer).

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; defaults stand). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

interface SupportScaffold {
  showColumnCounts: boolean; // per-column digit readout
  showBlocksTotal: boolean;  // running "Blocks Total" self-check panel
  promptLines: string[];
}

/**
 * Guardrail line shared by BOTH axes of config.difficulty. Replaces the old
 * "numbers never change" framing, which became a lie once the structural axis
 * (resolveProblemShape) started re-selecting targets/operands: the numbers DO
 * change, but only to change problem STRUCTURE (interior-zero-place count for
 * build/read; carry/borrow count for operate), never to inflate magnitude past
 * the eval-mode + grade-band scope.
 */
const TIER_GUARDRAIL =
  'Numbers stay within the eval-mode + grade-band scope. This tier changes the '
  + 'problem STRUCTURE (how many empty place-value columns the number has, or how '
  + 'many carries/borrows an operation needs) and how much on-screen help is shown '
  + '— NOT the magnitude. 305 and 235 are the SAME band. Never just make the numbers bigger.';

/**
 * Map (challenge type, tier) → on-screen scaffolds. Scaffolding-only: the target
 * numbers never change, only how much the workspace helps the student self-check.
 * easy = workspace reads + verifies for them; hard = they place blocks and verify
 * mentally before typing the answer.
 */
function resolveSupportStructure(type: string, tier: SupportTier): SupportScaffold {
  const numbersNeverChange = TIER_GUARDRAIL;

  // build_two_ways starts bare at every tier: the counts are a lever pulled on a miss, and it never shows a total.
  if (type === TWO_WAYS) {
    return { showColumnCounts: false, showBlocksTotal: false, promptLines: [numbersNeverChange] };
  }

  // read_blocks: counts + total are contractually hidden (they leak the answer).
  // The tier cannot turn them on; it only sets the tutor/instruction tone.
  if (type === 'read_blocks') {
    return {
      showColumnCounts: false,
      showBlocksTotal: false,
      promptLines: [
        numbersNeverChange,
        'read_blocks always hides the column counts and total — keep the instruction a generic "what number do these blocks show?" prompt so the student reads the blocks unaided.',
      ],
    };
  }

  switch (tier) {
    case 'easy':
      return {
        showColumnCounts: true,
        showBlocksTotal: true,
        promptLines: [
          numbersNeverChange,
          'EASY support: the per-column digit counts and the running Blocks Total are both shown — the student can read each place and self-check their total. Keep the hint concrete and step-by-step (name the place values).',
        ],
      };
    case 'medium':
      return {
        showColumnCounts: false,
        showBlocksTotal: true,
        promptLines: [
          numbersNeverChange,
          'MEDIUM support: per-column digit counts are hidden (the student counts each place themselves) but the running Blocks Total stays on for self-checking. Hint should nudge, not narrate every step.',
        ],
      };
    case 'hard':
      return {
        showColumnCounts: false,
        showBlocksTotal: false,
        promptLines: [
          numbersNeverChange,
          'HARD support: both the per-column counts AND the running Blocks Total are hidden — the student places blocks and verifies the total mentally before answering. Keep the hint a minimal conceptual nudge that does not reveal the total.',
        ],
      };
  }
}

// ---------------------------------------------------------------------------
// Structural PROBLEM difficulty — the SECOND axis of config.difficulty.
//
// Distinct from the scaffolding above ("how much help?"), this makes the
// generated PROBLEM itself harder per tier — STRUCTURALLY, never by inflating
// magnitude and never by crossing into another eval mode. Two lever families:
//
//   build_number / read_blocks → INTERIOR-ZERO-PLACE COUNT. A number with empty
//     place-value columns (305, 1003) is structurally harder to build/read than
//     one with every column filled (235) — the classic "forgot the zero"
//     misconception — at the SAME magnitude band. Lever: 0 → 1 → 2 interior
//     zeros, clamped to places-2 so at least the top + ones digits stay non-zero
//     (floor: still a multi-digit number that requires reading the blocks).
//
//   add_with_blocks / subtract_with_blocks (operate) → REGROUP-EVENT COUNT,
//     identical to the regrouping-workbench pilot. carries/borrows 1 → 2 →
//     cascade (chained carry) / borrow-across-zero, magnitude held in band.
//     Floor 1 (operate under-tests at 0 regroups); cap places-1 so nothing
//     carries/borrows out of the top column (result stays in band, M>S strict).
//
//   regroup → NO structural lever (brief: "none"). The component renders only
//     standard-form starting states and the prompt forbids non-standard
//     arrangements, so a 2nd trade can't be shown. Its floor (exactly 1 trade)
//     is also its cap — scaffolding axis only, no branch here.
//
// The exact shape is CODE-enforced in post-process (re-selecting the target /
// operands); the prompt only describes the intent. The answer is a pure
// function of those numbers, so reconstruction stays self-consistent.
// See memory [[structural-difficulty-not-numeric]] / [[structural-difficulty-regrouping-pilot]].
// ---------------------------------------------------------------------------

const BT_OPERATE_TYPES = ['add_with_blocks', 'subtract_with_blocks'] as const;
const BT_ZEROGAP_TYPES = ['build_number', 'read_blocks'] as const;

interface ProblemShape {
  /** build/read: exact number of INTERIOR zero columns to force in the target. */
  zeroGapTarget: number;
  /** operate: exact number of carry/borrow events to force (≥1 for operate). */
  regroupTarget: number;
  /** operate subtract hard: force a borrow across a zero (e.g. 305 − 78). */
  crossZero: boolean;
  /** operate add hard: make the upper carry a CHAINED carry (own digits sum to 9). */
  chainedCarry: boolean;
  /** Prompt lines describing the structural intent (code still enforces). */
  promptLines: string[];
  /** True when this type has a structural lever; false → scaffolding-only (regroup). */
  hasLever: boolean;
}

/** ones→thousands → digit count. K-1 'tens' = 2, 2-3 'hundreds' = 3, 4-5 'thousands' = 4. */
const placeCount = (p?: string): number => (p === 'thousands' ? 4 : p === 'hundreds' ? 3 : p === 'ones' ? 1 : p === 'tens' ? 2 : 3);

/**
 * Resolve the in-mode structural lever for a tier. `places` (2/3/4 from the grade
 * band's maxPlace) bounds the achievable lever so we never push past the band:
 * a 2-digit number fits at most ONE interior zero (the tens column) and ONE
 * regroup, so its hard tier saturates there honestly (the scaffolding axis still
 * varies). The real ladder lives at 3- and 4-digit.
 */
function resolveProblemShape(type: string, tier: SupportTier, places: number): ProblemShape {
  // ── operate: regroup-event count (regrouping-workbench ladder) ──
  if ((BT_OPERATE_TYPES as readonly string[]).includes(type)) {
    const isSub = type === 'subtract_with_blocks';
    const ev = isSub ? 'borrow' : 'carry';
    // floor 1 (operate under-tests at 0); cap places-1 (no carry/borrow out of top → in band).
    const cap = Math.max(1, places - 1);
    const ideal = tier === 'easy' ? 1 : tier === 'medium' ? 2 : 3;
    const regroupTarget = Math.min(Math.max(ideal, 1), cap);
    const crossZero = isSub && tier === 'hard' && places >= 3 && regroupTarget >= 2;
    const chainedCarry = !isSub && tier === 'hard' && regroupTarget >= 2;

    let line: string;
    if (crossZero) {
      line = `PROBLEM SHAPE: a BORROW ACROSS A ZERO — the minuend has a 0 in the tens place, so the ones-place borrow cascades THROUGH the zero up to the hundreds (e.g. 305 − 78). The hardest elementary borrow.`;
    } else if (chainedCarry) {
      line = `PROBLEM SHAPE: a CASCADING carry — the ones column carries, and that carry pushes the tens column over 10 even though its own two digits sum to only 9 (a hidden, chained carry students often miss).`;
    } else if (regroupTarget >= 2) {
      line = `PROBLEM SHAPE: exactly TWO ${ev}s — both the ones and tens columns ${ev}.`;
    } else {
      line = `PROBLEM SHAPE: exactly ONE ${ev} (the ones column); keep every other column ${ev}-free.`;
    }
    return { zeroGapTarget: 0, regroupTarget, crossZero, chainedCarry, hasLever: true, promptLines: [line] };
  }

  // ── build_number / read_blocks: interior-zero-place count ──
  if ((BT_ZEROGAP_TYPES as readonly string[]).includes(type)) {
    // Interior places = the columns strictly between the top digit and the ones
    // digit (both held non-zero so the number stays multi-digit & in-band). For
    // `places` digits there are places-2 interior columns; cap the zero count there.
    const interior = Math.max(0, places - 2);
    const ideal = tier === 'easy' ? 0 : tier === 'medium' ? 1 : 2;
    const zeroGapTarget = Math.min(ideal, interior);

    let line: string;
    if (zeroGapTarget === 0) {
      line = `PROBLEM SHAPE: a number where EVERY place-value column has blocks (no empty columns), e.g. 235 / 4678. Each column is non-zero so there is no "missing place" to track.`;
    } else if (zeroGapTarget === 1) {
      line = `PROBLEM SHAPE: a number with exactly ONE interior zero — one empty place-value column the student must remember (e.g. 205, 4078). The "forgot the zero" trap.`;
    } else {
      line = `PROBLEM SHAPE: a number with TWO interior zeros — multiple empty place-value columns (e.g. 3008, 1005). Mostly-empty columns are the hardest to ${type === 'read_blocks' ? 'read' : 'build'} correctly.`;
    }
    return { zeroGapTarget, regroupTarget: 0, crossZero: false, chainedCarry: false, hasLever: true, promptLines: [line] };
  }

  // ── regroup (and any other type): NO structural lever (scaffolding axis only). ──
  return { zeroGapTarget: 0, regroupTarget: 0, crossZero: false, chainedCarry: false, hasLever: false, promptLines: [] };
}

// --- Constructive builders (code-enforced structural levers) ----------------
// The LLM picks numbers in the grade magnitude band; we re-select them in
// post-process to land the EXACT structural target (never trust the LLM to hit
// it), keeping every number `places`-digit (= in band). Digit arrays are
// ones-first to match the component's place-value reading.

// Digit helpers and the carry/borrow builders live in baseTenOperands.ts (the runtime simplify lever uses them too).

/**
 * Build a `places`-digit number with EXACTLY `zeros` interior zero columns.
 * The top digit and the ones digit are always non-zero (so the number is a true
 * `places`-digit value that still requires reading every column / leaving real
 * gaps); the `zeros` interior columns nearest the ones place are forced to 0 and
 * the remaining interior columns are non-zero. `zeros` is assumed already clamped
 * to [0, places-2] by resolveProblemShape.
 */
function buildZeroGapNumber(places: number, zeros: number, bandMax = Infinity): number {
  const placeBase = Math.pow(10, places - 1);
  // top digit non-zero; cap it so even with the minimum non-zero ones digit (1) the
  // number never exceeds the band (covers K-1's 2-digit tens band whose max is 20:
  // top must be ≤1 because 2·10+1 = 21 > 20).
  const topMax = Math.min(9, Math.max(1, Math.floor((bandMax - 1) / placeBase)));
  const d = new Array(places).fill(0);
  d[places - 1] = randInt(1, topMax);     // top digit non-zero (in band, multi-digit)
  // interior columns are indices 1 .. places-2; force the lowest `zeros` of them to 0.
  for (let i = 1; i <= places - 2; i++) {
    d[i] = i <= zeros ? 0 : randInt(1, 9);
  }
  // ones digit non-zero (never a trivial single-column read) AND keep the total in
  // band: bound the ones so top·base + interior + ones ≤ bandMax.
  const headroom = bandMax - (fromDigits(d) - d[0]);
  const onesMax = Math.min(9, Math.max(1, headroom));
  d[0] = randInt(1, onesMax);
  return fromDigits(d);
}

/** Count interior zero columns (strictly between the highest non-zero digit and the ones place). */
function countInteriorZeros(num: number, places: number): number {
  const d = toDigits(num, places);
  // highest occupied column:
  let hi = places - 1;
  while (hi > 0 && d[hi] === 0) hi--;
  let zeros = 0;
  for (let i = 1; i < hi; i++) if (d[i] === 0) zeros++;
  return zeros;
}


/**
 * Combined tier prompt block: scaffolding tone (resolveSupportStructure) PLUS
 * structural problem difficulty (resolveProblemShape). One section so the LLM
 * sees both axes of config.difficulty together — though the structural lever is
 * ultimately CODE-enforced on the numbers, not left to the LLM.
 */
function buildTierPromptSection(type: string, tier: SupportTier, places: number): string {
  const lines = [
    ...resolveSupportStructure(type, tier).promptLines,
    ...resolveProblemShape(type, tier, places).promptLines,
  ];
  return `\n## WITHIN-MODE SUPPORT TIER "${tier}" (scaffolding + problem STRUCTURE — NOT bigger numbers)\n${lines.map((l) => `- ${l}`).join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// Base schema (all challenge types)
// ---------------------------------------------------------------------------

const challengeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    type: {
      type: Type.STRING,
      enum: ["build_number", "read_blocks", "regroup", "add_with_blocks", "subtract_with_blocks", "build_two_ways"],
      description: "The type of challenge"
    },
    instruction: {
      type: Type.STRING,
      description: "Clear instruction telling the student what to do"
    },
    targetNumber: {
      type: Type.NUMBER,
      description: "The target number the student should build or identify"
    },
    secondNumber: {
      type: Type.NUMBER,
      description: "Second number for operations (add/subtract challenges). Optional.",
      nullable: true
    },
    hint: {
      type: Type.STRING,
      description: "A helpful hint shown after multiple failed attempts"
    }
  },
  required: ["type", "instruction", "targetNumber", "hint"]
};

const baseTenBlocksSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Title for the base-ten blocks visualization"
    },
    description: {
      type: Type.STRING,
      description: "Brief explanation of what the blocks demonstrate"
    },
    numberValue: {
      type: Type.NUMBER,
      description: "The primary number to represent using base-ten blocks"
    },
    interactionMode: {
      type: Type.STRING,
      enum: ["build", "decompose", "regroup", "operate"],
      description: "How the student interacts with the blocks. 'build' = construct a number, 'decompose' = break apart, 'regroup' = trade between places, 'operate' = add/subtract"
    },
    decimalMode: {
      type: Type.BOOLEAN,
      description: "Whether to include decimal places (tenths, hundredths). Default: false"
    },
    maxPlace: {
      type: Type.STRING,
      enum: ["ones", "tens", "hundreds", "thousands"],
      description: "The highest place value column to show. Default: 'hundreds'"
    },
    supplyTray: {
      type: Type.BOOLEAN,
      description: "Whether to show add/remove buttons for blocks. Default: true"
    },
    challenges: {
      type: Type.ARRAY,
      items: challengeSchema,
      description: "Array of sequential challenges for the student to complete"
    },
    gradeBand: {
      type: Type.STRING,
      enum: ["K-1", "2-3", "4-5"],
      description: "Target grade band for difficulty calibration"
    }
  },
  required: ["title", "description", "numberValue", "challenges", "gradeBand", "interactionMode"]
};

// ---------------------------------------------------------------------------
// BT-5: build_number instruction integrity (leak + target desync)
// ---------------------------------------------------------------------------
// The student answers build_number by PLACING BLOCKS (BaseTenBlocks.checkBlocks —
// this mode has no keypad), and the build counts only in STANDARD form. That makes
// the instruction the sole statement of the target, and two things break it:
//  (a) LEAK — the model spells the decomposition out ("place one ten-rod and the
//      correct number of unit cubes"). A correct build IS the decomposition, so
//      that text hands over the answer the blocks exist to teach.
//  (b) DESYNC — the structural axis re-selects targetNumber via buildZeroGapNumber
//      but (unlike the operate branch) never rewrites the instruction, so
//      "Build the number 247" can ship with targetNumber 205: the student builds
//      exactly what they were asked and is marked wrong.
// Both fixes are the same — re-emit a bare instruction naming the FINAL target.
// regroup is deliberately exempt: its instruction names the starting arrangement
// as the STIMULUS, and it is judged on the trade, not on the value.

const BUILD_NUMBER_LEAK_PATTERNS = [
  /\b\d+\s+(hundreds?|tens?|ones?|thousands?)\b/i,                        // "2 hundreds", "4 tens"
  /\b(a|an|one|two|three|four|five|six|seven|eight|nine|ten)\s+(hundred|ten|one|thousand)s?\b/i,
  /\b(ten[-\s]?rods?|tens?[-\s]?sticks?|unit[-\s]?cubes?|ones?[-\s]?cubes?|hundreds?[-\s]?flats?|flats?|rods?|longs?)\b/i,
];

const BUILD_NUMBER_INSTRUCTIONS: Array<(n: number) => string> = [
  (n) => `Build the number ${n} with blocks.`,
  (n) => `Use the blocks to show ${n}.`,
  (n) => `Make ${n} with the blocks.`,
];

/**
 * Rewrite any build_number instruction that leaks the decomposition or names a
 * stale target. Mutates in place (matching the tier passes) and returns how many
 * were rewritten.
 */
export function normalizeBuildNumberInstructions(challenges: BaseTenBlocksChallenge[]): number {
  let rewritten = 0;
  challenges.forEach((c, idx) => {
    if (c.type !== 'build_number') return;
    const instr = c.instruction ?? '';
    const target = c.targetNumber;
    // Standalone-number match (no lookbehind — this generator runs in the browser).
    const namesTarget = new RegExp(`(^|[^0-9])${target}([^0-9]|$)`).test(instr);
    const leaks = BUILD_NUMBER_LEAK_PATTERNS.some((re) => re.test(instr));
    if (namesTarget && !leaks) return;
    rewritten++;
    c.instruction = BUILD_NUMBER_INSTRUCTIONS[idx % BUILD_NUMBER_INSTRUCTIONS.length](target);
    // A hint that named the OLD target is now a lie — replace it on desync only.
    if (!namesTarget) c.hint = `Which place values make ${target}? Start with the biggest.`;
  });
  return rewritten;
}

// ---------------------------------------------------------------------------
// Pip's tries (USER 2026-12-27: elevate the old number tools)
// ---------------------------------------------------------------------------

/**
 * From the third build_number item on, every other build opens with Pip's wrong build on the mat, and the child checks
 * it and fixes it. Each try is a known place-value mistake (`PipTry`), taken in turn and skipped where the number has
 * no such mistake. The first builds stay the child's own, so checking comes after making. Runs after every gate, on
 * the final numbers; a decimal mat gets none. Returns how many were stamped.
 */
export function stampPipTries(challenges: BaseTenBlocksChallenge[], decimal = false): number {
  let builds = 0, tries = 0;
  for (const ch of challenges) {
    delete ch.pipTry;
    if (ch.type !== 'build_number') continue;
    builds += 1;
    if (decimal || builds < 3 || builds % 2 === 0) continue;
    const kind = [0, 1, 2, 3].map(k => PIP_TRIES[(tries + k) % PIP_TRIES.length]).find(k => pipColumns(ch.targetNumber, k));
    if (!kind) continue;
    tries += 1;
    ch.pipTry = kind;
    ch.instruction = pipAsk(ch.targetNumber);
  }
  return tries;
}

// ---------------------------------------------------------------------------
// BT-6: the DI modes need an ASKABLE number
// ---------------------------------------------------------------------------
// `read_blocks` and `regroup` are on the judged loop, and both need a non-zero
// digit ABOVE the ones place: read_blocks because "how many ones cubes" and
// "what are they worth" have the identical answer on the ones column, regroup
// because a standard-form mat can only break a bigger unit DOWN. A K-1 band
// asked for 1-20 will still hand back a 7, so the gate runs in code rather than
// living in the prompt. The gate is IMPORTED from the script module — the two
// sides of this wire drifted on letter-spotter when they were hand-synced.
//
// A failing target is RE-SELECTED, not backfilled into a placeholder item: the
// number is the whole stimulus, nothing else in the challenge depends on it
// (the DI pack never speaks the generated instruction), and shipping an
// unaskable challenge would put a broken ask in front of a child.

export function normalizeDiTargets(challenges: BaseTenBlocksChallenge[]): number {
  let repaired = 0;
  for (const challenge of challenges) {
    if (!isBaseTenDiChallengeType(challenge.type)) continue;
    const mode = challenge.type as BtMode;
    if (isAskableTarget(challenge.targetNumber, mode)) continue;
    const from = typeof challenge.targetNumber === 'number' ? Math.trunc(challenge.targetNumber) : 0;
    // Walk outward from whatever was asked for, so the repaired number stays in
    // the band the objective implied rather than jumping to a fixed constant.
    let picked: number | null = null;
    for (let delta = 0; delta <= MAX_TARGET && picked === null; delta++) {
      for (const candidate of [from + delta, from - delta]) {
        if (candidate >= MIN_TARGET && candidate <= MAX_TARGET && isAskableTarget(candidate, mode)) {
          picked = candidate;
          break;
        }
      }
    }
    if (picked === null) continue;
    challenge.targetNumber = picked;
    repaired++;
  }
  return repaired;
}

// ---------------------------------------------------------------------------
// build_two_ways: code owns the target, the instruction and the hint
// ---------------------------------------------------------------------------
// The model never writes the number (references/build-mode.md step 7). Each target is a whole number of at least
// ten (below ten there is only one way to build it), inside the scope range, and distinct within the session.
// Pool numbers in range are used first, so the session still varies run to run.

const TWO_WAYS_HINT = 'A big block can be swapped for the smaller blocks it is worth.';

export function normalizeTwoWaysTargets(challenges: BaseTenBlocksChallenge[], range: { min: number; max: number } | undefined,
  pool: readonly number[], rand: () => number = Math.random): number {
  const items = challenges.filter(c => c.type === TWO_WAYS);
  if (!items.length) return 0;
  const hi = Math.max(10, Math.floor(range?.max ?? 99)), lo = Math.min(hi, Math.max(10, Math.ceil(range?.min ?? 10)));
  const used = new Set<number>();
  const fits = (n: number) => Number.isInteger(n) && n >= lo && n <= hi && !used.has(n);
  const candidates = pool.filter(fits);
  for (const c of items) {
    let n = candidates.find(fits);
    for (let tries = 0; n === undefined && tries < 200; tries++) {
      const pick = lo + Math.floor(rand() * (hi - lo + 1));
      if (fits(pick)) n = pick;
    }
    // The range holds fewer numbers than the session asks for: repeat one rather than leave a target out of scope.
    n ??= lo + Math.floor(rand() * (hi - lo + 1));
    used.add(n);
    c.targetNumber = n;
    c.secondNumber = undefined;
    c.instruction = twoWaysInstruction(n);
    c.hint = TWO_WAYS_HINT;
  }
  return items.length;
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

/**
 * Generate Base-Ten Blocks content
 *
 * Creates a base-ten blocks visualization for elementary math education,
 * helping students understand place value (ones, tens, hundreds, thousands).
 * Supports multiple interaction modes: build, decompose, regroup, operate.
 *
 * @param topic - The topic being visualized
 * @param gradeContext - Educational context for the target audience
 * @param config - Optional configuration including intent
 * @returns Base-ten blocks data with number value and challenges
 */
type BaseTenBlocksConfig = {
  intent?: string;
  /** Target eval mode from the IRT calibration system. Constrains which challenge types to generate. */
  targetEvalMode?: string;
  /** Structured number range from the manifest — controls grade-appropriate values. */
  numberRange?: { min: number; max: number };
  difficulty?: string;
};

/**
 * Grade → default number range when the curator supplies none (every ad-hoc /
 * free-topic lesson — curriculum-launched objectives carry their own numberRange).
 * Mirrors the free-text GRADE BAND GUIDELINES prose below, but feeds it through
 * `createNumberPool` so the prompt takes the reliable "INFER GRADE BAND FROM
 * RANGE" path instead of asking the model to self-select a band from prose with
 * no binding to the resolved grade. Without this, grade-1 ad-hoc lessons landed
 * in the 2-3 band (3-digit numbers, zero tens) on ~1/3-1/2 of draws — see
 * qa/lesson-bench/BACKLOG.md item 26(d).
 */
function defaultRangeForGrade(grade?: string): { min: number; max: number } | undefined {
  if (grade === 'K' || grade === '1') return { min: 1, max: 20 };
  if (grade === '2' || grade === '3') return { min: 1, max: 999 };
  if (grade === '4' || grade === '5') return { min: 1, max: 9999 };
  return undefined;
}

export const generateBaseTenBlocks = async (ctx: GenerationContext): Promise<BaseTenBlocksData> => {
  const { topic } = ctx;
  const gradeContext = ctx.gradeContext;
  const config: BaseTenBlocksConfig = { ...(ctx.raw as BaseTenBlocksConfig), intent: ctx.intent };
  // ── Resolve eval mode from the catalog (single source of truth) ──
  const evalConstraint = resolveEvalModeConstraint(
    'base-ten-blocks',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );

  // ── Build mode-constrained schema ──
  const activeSchema = evalConstraint
    ? constrainChallengeTypeEnum(baseTenBlocksSchema, evalConstraint.allowedTypes, CHALLENGE_TYPE_DOCS)
    : baseTenBlocksSchema;

  // ── Resolve within-mode support tier (the STUDENT's tier — drives application) ──
  const supportTier = normalizeSupportTier(config?.difficulty);
  // pinnedType is ONLY for the prompt tone (operate mode = 2 types → no single mode to describe).
  const pinnedType = evalConstraint && evalConstraint.allowedTypes.length === 1
    ? evalConstraint.allowedTypes[0]
    : undefined;
  // Structured range: the curator's own numberRange wins; otherwise derive one from
  // the resolved grade so ad-hoc/free-topic lessons still get a deterministic pool
  // instead of asking the model to self-select a band from prose (item 26(d)).
  const effectiveNumberRange = config?.numberRange ?? defaultRangeForGrade(ctx.grade);

  // Best-effort place count for the PROMPT's structural shape (post-process uses
  // the resolved gradeBand/maxPlace, which is authoritative). Infer from the
  // effective numberRange when present, else default to 3-digit (2-3 band).
  const promptPlaces = effectiveNumberRange
    ? (effectiveNumberRange.max >= 1000 ? 4 : effectiveNumberRange.max <= 20 ? 2 : 3)
    : 3;
  const tierSection = pinnedType && supportTier
    ? buildTierPromptSection(pinnedType, supportTier, promptPlaces)
    : '';

  // ── Build prompt ──
  const challengeTypeSection = buildChallengeTypePromptSection(evalConstraint, CHALLENGE_TYPE_DOCS);

  // ── Build number pool (AI structured output is near-deterministic — we own the randomness) ──
  // The minNonZeroDigits:2 floor bars a trivial single-digit target, but it also
  // bars the interior-zero-gap SHAPE that the structural axis needs at medium/hard
  // (e.g. 205 has only 2 non-zero digits, 1005 has only 2). Relax it to 1 when a
  // zero-gap tier is active so the LLM is free to author empty columns — the
  // post-process re-selects the exact zero count anyway and never drops below a
  // multi-digit target (buildZeroGapNumber pins the top + ones digits non-zero).
  const zeroGapActive = !!supportTier
    && supportTier !== 'easy'
    && !!pinnedType
    && (BT_ZEROGAP_TYPES as readonly string[]).includes(pinnedType);
  const pool = createNumberPool(effectiveNumberRange, { minNonZeroDigits: zeroGapActive ? 1 : 2 });
  console.log(`[BaseTenBlocks] pool:`, pool?.numbers ?? 'none', `difficulty:`, config?.difficulty ?? 'none');

  const rangeSection = pool?.toPromptSection({
    extraInstructions: '- Use the FIRST number as the primary numberValue for the activity.\n- Pick from the remaining numbers for individual challenge targetNumbers.',
  }) ?? '';

  const prompt = `You are generating a Base-Ten Blocks visualization for elementary math education.

CONTEXT:
- Topic: ${topic}
- Target Audience: ${gradeContext}
- Intent: ${config?.intent || topic}

Generate base-ten blocks content that helps students understand place value (ones, tens, hundreds, thousands).

${challengeTypeSection}
${tierSection}
${rangeSection}

${!evalConstraint && !pool ? `
GRADE BAND GUIDELINES (use when no explicit range is provided):

K-1 (Kindergarten-Grade 1):
- Numbers 1-20 only
- maxPlace: 'tens'
- interactionMode: 'build' (build numbers from blocks)
- decimalMode: false
- Simple challenges: build_number, read_blocks
- 4-6 challenges

2-3 (Grades 2-3):
- Numbers 1-999
- maxPlace: 'hundreds'
- interactionMode: 'build' or 'regroup'
- decimalMode: false
- Challenges: build_number, read_blocks, regroup, add_with_blocks
- 4-6 challenges

4-5 (Grades 4-5):
- Numbers up to 9999, may include decimals
- maxPlace: 'thousands'
- interactionMode: 'operate' or 'decompose'
- decimalMode: true if topic involves decimals
- Challenges: all types including add_with_blocks, subtract_with_blocks
- 4-6 challenges
` : ''}
${!evalConstraint && pool ? `
INFER GRADE BAND FROM RANGE:
- Range max <= 20: gradeBand 'K-1', maxPlace 'tens', interactionMode 'build', 4-6 challenges
- Range max <= 999: gradeBand '2-3', maxPlace 'hundreds', interactionMode 'build' or 'regroup', 4-6 challenges
- Range max >= 1000: gradeBand '4-5', maxPlace 'thousands', interactionMode 'operate' or 'decompose', 4-6 challenges
` : ''}

REQUIREMENTS:
1. Title should be engaging and age-appropriate
2. Description should explain the place value concept being practiced
3. Choose a numberValue appropriate for the grade level and topic
4. Set interactionMode based on the learning objective
5. Include 4-6 challenges that progress in difficulty
6. Each challenge must have a clear instruction, targetNumber, and helpful hint
7. For operation challenges, include secondNumber
8. Set gradeBand based on the target audience
9. Set maxPlace and decimalMode appropriately for the grade band

Return the complete base-ten blocks data structure.`;

  logEvalModeResolution('BaseTenBlocks', config?.targetEvalMode, evalConstraint);

  const adaptationTask = adaptationTaskFor(ctx, topic, { mode: plannedMode(evalConstraint), tier: supportTier ?? undefined });
  const remediationMove = await planAdaptation(ctx, { task: adaptationTask, capability: baseTenTeaching, eligible: eligibleBaseTenTeaching });
  const response = await ai.models.generateContent({
    model: "fast",
    contents: prompt,
    config: {
      temperature: 0.9,
      topP: 0.95,
      responseMimeType: "application/json",
      responseSchema: activeSchema,
    },
  });

  if (!response.text) throw new Error("No content generated");
  const data = JSON.parse(response.text);

  // Apply defaults for optional fields
  data.interactionMode = data.interactionMode || 'build';
  data.decimalMode = data.decimalMode ?? false;
  data.maxPlace = data.maxPlace || 'hundreds';
  data.supplyTray = data.supplyTray ?? true;
  data.challenges = data.challenges || [];
  // The band follows the code-owned range (the prompt's own mapping), not the
  // model's label: Grade 4 draws came back '2-3' over four-digit numbers.
  data.gradeBand = effectiveNumberRange
    ? (effectiveNumberRange.max <= 20 ? 'K-1' : effectiveNumberRange.max <= 999 ? '2-3' : '4-5')
    : data.gradeBand || '2-3';

  // Validate numberValue is reasonable
  if (data.numberValue < 0) data.numberValue = Math.abs(data.numberValue);
  if (data.gradeBand === 'K-1' && data.numberValue > 20) data.numberValue = Math.min(data.numberValue, 20);
  if (data.gradeBand === '2-3' && data.numberValue > 999) data.numberValue = Math.min(data.numberValue, 999);
  if (data.gradeBand === '4-5' && data.numberValue > 9999) data.numberValue = Math.min(data.numberValue, 9999);

  // ── Fix interactionMode based on actual challenge types (BT-1/BT-3) ──
  // When all challenges are read_blocks or regroup, the top-level interactionMode
  // must match so the component initializes blocks correctly for the first challenge.
  if (data.challenges.length > 0) {
    const typeList = (data.challenges as BaseTenBlocksChallenge[]).map(c => c.type);
    const types = new Set(typeList);
    if (types.size === 1) {
      const onlyType = typeList[0];
      if (onlyType === 'read_blocks') data.interactionMode = 'decompose';
      else if (onlyType === 'regroup') data.interactionMode = 'regroup';
      else if (onlyType === 'add_with_blocks' || onlyType === 'subtract_with_blocks') data.interactionMode = 'operate';
      else if (onlyType === 'build_number' || onlyType === TWO_WAYS) data.interactionMode = 'build';
    }
  }

  // Validate challenges
  data.challenges = data.challenges.map((c: BaseTenBlocksChallenge) => ({
    type: c.type || 'build_number',
    instruction: c.instruction || 'Build this number with blocks',
    targetNumber: c.targetNumber ?? data.numberValue,
    secondNumber: c.secondNumber,
    hint: c.hint || 'Think about the place values',
  }));

  // ── BT-3: Strip block-count leaks from read_blocks instructions ──
  // The model often names the decomposition ("2 hundreds, 4 tens, 5 ones") in the
  // instruction text, letting the student compute the answer without looking at
  // the blocks. Replace any leaky instruction with a generic prompt.
  const READ_BLOCKS_LEAK_PATTERNS = [
    /\d+\s+(hundreds?|tens?|ones?|thousands?)\b/i,           // "2 hundreds", "4 tens", "5 ones"
    /\b(hundreds?\s+blocks?|tens?\s+rods?|ones?\s+units?|unit\s+cubes?|flats?|rods?)\b/i,
  ];
  const GENERIC_READ_BLOCKS_INSTRUCTIONS = [
    'Look at the blocks shown above. What number do they represent?',
    'What number is shown by these blocks?',
    'Count the blocks above. What number do they make?',
  ];
  let readBlocksRewriteCount = 0;
  data.challenges = (data.challenges as BaseTenBlocksChallenge[]).map((c, idx) => {
    if (c.type !== 'read_blocks') return c;
    const instr = c.instruction ?? '';
    const leaks = READ_BLOCKS_LEAK_PATTERNS.some(re => re.test(instr));
    if (!leaks) return c;
    readBlocksRewriteCount++;
    return {
      ...c,
      instruction: GENERIC_READ_BLOCKS_INSTRUCTIONS[idx % GENERIC_READ_BLOCKS_INSTRUCTIONS.length],
    };
  });
  if (readBlocksRewriteCount > 0) {
    console.warn(`[BaseTenBlocks] BT-3 safety net: rewrote ${readBlocksRewriteCount} read_blocks instruction(s) that leaked block counts`);
  }

  // ── Fallback if empty ──
  if (data.challenges.length === 0) {
    const fallbackType = evalConstraint?.allowedTypes[0] ?? 'build_number';
    const fallbacks: Record<string, BaseTenBlocksChallenge> = {
      build_number: { type: 'build_number', instruction: 'Build the number 45 with blocks!', targetNumber: 45, hint: 'Count the tens, then the ones.' },
      read_blocks: { type: 'read_blocks', instruction: 'What number do these blocks show?', targetNumber: 123, hint: 'Count each column: hundreds, tens, ones.' },
      regroup: { type: 'regroup', instruction: 'Regroup 15 ones into tens and ones.', targetNumber: 15, hint: 'Trade a full group of ones for a ten. What is left over?' },
      add_with_blocks: { type: 'add_with_blocks', instruction: 'Add 234 + 158 using blocks.', targetNumber: 392, secondNumber: 158, hint: 'Start with the ones column. Do you need to regroup?' },
      subtract_with_blocks: { type: 'subtract_with_blocks', instruction: 'Subtract 127 from 350 using blocks.', targetNumber: 223, secondNumber: 127, hint: 'Start with the ones. Can you borrow from the tens?' },
      build_two_ways: { type: 'build_two_ways', instruction: twoWaysInstruction(34), targetNumber: 34, hint: TWO_WAYS_HINT },
    };
    console.log(`[BaseTenBlocks] No valid challenges — using ${fallbackType} fallback`);
    data.challenges = [fallbacks[fallbackType] ?? fallbacks.build_number];
  }

  // ── Item space (operate): with a tier, code picks every add/subtract problem from add-sub-100 or
  // add-sub-1000 (the resolver reads the lesson's range) at the tier's band. The LLM had set maxPlace
  // 'thousands' in a within-1000 lesson (9036 + 5008) and every tier held the same kind of problem
  // (10-13 probe). The structural lever below skips operate items on this path. ──
  let operateOnSpace = false;
  const operateItems = (data.challenges as BaseTenBlocksChallenge[]).filter((c) => (BT_OPERATE_TYPES as readonly string[]).includes(c.type));
  const band = difficultyBand(config?.difficulty);
  if (band && operateItems.length && operateItems.length === data.challenges.length) {
    const space = await resolveItemSpace(
      `Lesson: ${ctx.intent || topic}. In this activity the learner adds or subtracts two numbers with base-ten blocks.`,
      ctx.grade,
      ['add-sub-100', 'add-sub-1000'],
    );
    if (space === 'add-sub-100' || space === 'add-sub-1000') {
      const text = `${topic} ${ctx.intent ?? ''}`.toLowerCase();
      const namesAdd = /\badd|\bsum|plus/.test(text);
      const namesSub = /subtract|minus|take away|difference/.test(text);
      const allowed = new Set(operateItems.map((c) => (c.type === 'add_with_blocks' ? '+' : '-')));
      if (!namesSub || namesAdd) allowed.add('+');
      if (!namesAdd || namesSub) allowed.add('-');
      if (namesAdd && !namesSub) allowed.delete('-');
      if (namesSub && !namesAdd) allowed.delete('+');
      // A result of 1000 needs a thousands cube the mat does not show at this band.
      const scope = (it: MultiDigitItem) => allowed.has(it.op) && (it.op === '-' || it.a + it.b < 1000);
      const log = (m: string) => console.log(`[BaseTenBlocks] Item space ${space}: ${m}`);
      const count = operateItems.length;
      const picks = tierPick(getItemSpace(space), log, scope)(count, band[0], band[1], undefined, scope) as MultiDigitItem[];
      log(`operate band [${band.join(', ')}]: ${picks.length >= count ? picks.map((p) => `${p.a}${p.op}${p.b}@${p.beta}`).join(' ') : 'no session fits; own path kept'}`);
      if (picks.length >= count) {
        operateOnSpace = true;
        data.maxPlace = 'hundreds';
        data.gradeBand = '2-3';
        data.challenges = picks.map((it, i) => ({
          ...operateItems[i],
          type: it.op === '+' ? 'add_with_blocks' : 'subtract_with_blocks',
          targetNumber: it.op === '+' ? it.a + it.b : it.a - it.b,
          secondNumber: it.b,
          instruction: it.op === '+' ? `Add ${it.a} + ${it.b} using blocks.` : `Subtract ${it.b} from ${it.a} using blocks.`,
          hint: it.op === '+' ? 'Start with the ones column. Do you need to regroup?' : 'Start with the ones. Can you borrow from the next column?',
          itemSpace: { space, structure: it.structure, beta: it.beta },
        }));
      }
    }
  }

  // ── Apply within-mode support tier per challenge (mode-correct, blends included) ──
  // Difficulty is a STUDENT property, so every challenge gets it — single-mode just
  // happens to give them all the same scaffold. Resolve from each challenge's OWN type
  // so a blended/operate session withdraws the right aids. read_blocks self-guards (both off).
  if (supportTier) {
    // --- AXIS 2: structural problem difficulty (code-enforced number re-selection) ---
    // Re-select each challenge's target/operands to land the EXACT structural shape
    // for the tier (honoring the LLM's numbers when they already hit it), keeping
    // every number inside the grade magnitude band (`places`-digit). The answer is a
    // pure function of these numbers (targetNumber IS the answer for build/read; the
    // component recomputes sum/difference for operate), so nothing is leaked and the
    // problem stays self-consistent. regroup has no lever (hasLever=false) → untouched.
    const places = placeCount(data.maxPlace);
    const bandMax = data.gradeBand === 'K-1' ? 20 : data.gradeBand === '4-5' ? 9999 : 999;
    let rewroteAny = false;

    for (const ch of data.challenges as BaseTenBlocksChallenge[]) {
      const shape = resolveProblemShape(ch.type, supportTier, places);
      if (!shape.hasLever) continue;

      if ((BT_ZEROGAP_TYPES as readonly string[]).includes(ch.type)) {
        // build_number / read_blocks: force the exact interior-zero count.
        const cur = ch.targetNumber;
        const needRebuild =
          !Number.isFinite(cur)
          || cur > bandMax
          || cur < Math.pow(10, Math.max(0, places - 1)) // must be a true `places`-digit number
          || countInteriorZeros(cur, places) !== shape.zeroGapTarget;
        if (needRebuild) {
          ch.targetNumber = buildZeroGapNumber(places, shape.zeroGapTarget, bandMax);
          rewroteAny = true;
        }
        ch.secondNumber = undefined;
      } else if ((BT_OPERATE_TYPES as readonly string[]).includes(ch.type) && !operateOnSpace) {
        // add_with_blocks / subtract_with_blocks: force the exact regroup count.
        const isAdd = ch.type === 'add_with_blocks';
        // For operate the LLM sets targetNumber = sum/difference and secondNumber =
        // the 2nd addend / subtrahend. We need the two OPERANDS to validate the
        // shape. Recover operand1 from (target, second): add → o1 = sum - second;
        // sub → o1 = difference + second. Fall back to a rebuild if missing.
        const second = ch.secondNumber;
        let o1: number | undefined;
        if (Number.isFinite(ch.targetNumber) && Number.isFinite(second)) {
          o1 = isAdd ? (ch.targetNumber as number) - (second as number)
                     : (ch.targetNumber as number) + (second as number);
        }
        let a: number | undefined = o1;
        let b: number | undefined = second;
        let needRebuild = !(Number.isFinite(a) && Number.isFinite(b) && (a as number) > 0 && (b as number) > 0);
        if (!needRebuild) {
          if (isAdd) {
            const sum = (a as number) + (b as number);
            needRebuild =
              countCarries(a as number, b as number, places) !== shape.regroupTarget
              || shape.chainedCarry
              || sum > bandMax;
          } else {
            if ((a as number) < (b as number)) { const tmp = a; a = b; b = tmp; }
            const { borrows, crossesZero } = analyzeBorrows(a as number, b as number, places);
            needRebuild =
              (a as number) <= (b as number)
              || borrows !== shape.regroupTarget
              || (shape.crossZero && !crossesZero)
              || (a as number) > bandMax;
          }
        }
        if (needRebuild) {
          [a, b] = isAdd
            ? buildAdditionOperands(places, shape.regroupTarget, shape.chainedCarry)
            : buildSubtractionOperands(places, shape.regroupTarget, shape.crossZero);
          rewroteAny = true;
        }
        const op1 = a as number;
        const op2 = b as number;
        ch.secondNumber = op2;
        ch.targetNumber = isAdd ? op1 + op2 : op1 - op2;
        // Rewrite the instruction so the NAMED operands match the re-selected ones
        // (the old instruction text — "Add 234 + 158" — would otherwise desync).
        ch.instruction = isAdd
          ? `Add ${op1} + ${op2} using blocks.`
          : `Subtract ${op2} from ${op1} using blocks.`;
        // Drop any pre-baked hint that named the old operands; keep a generic one.
        ch.hint = isAdd
          ? 'Start with the ones column. Do you need to regroup?'
          : 'Start with the ones. Can you borrow from the next column?';
      }
    }
    // N challenges are N problems: a zero-gap rebuild can draw the same number twice (409, 409 in one
    // 10-13 session). Redraw a repeat at the same shape.
    const seenTargets = new Set<number>();
    for (const ch of data.challenges as BaseTenBlocksChallenge[]) {
      if (!(BT_ZEROGAP_TYPES as readonly string[]).includes(ch.type)) continue;
      const shape = resolveProblemShape(ch.type, supportTier, places);
      for (let guard = 0; seenTargets.has(ch.targetNumber) && guard < 20; guard++) {
        ch.targetNumber = buildZeroGapNumber(places, shape.zeroGapTarget, bandMax);
        rewroteAny = true;
      }
      seenTargets.add(ch.targetNumber);
    }
    if (rewroteAny) {
      console.log(
        `[BaseTenBlocks] Structural tier "${supportTier}" applied (places=${places}) → `
        + `${(data.challenges as BaseTenBlocksChallenge[]).map((c) => `${c.type}:${c.targetNumber}${c.secondNumber != null ? `/${c.secondNumber}` : ''}`).join(', ')}`,
      );
    }

    // --- AXIS 1: scaffolding withdrawal (display-only flags) ---
    data.challenges = (data.challenges as BaseTenBlocksChallenge[]).map((c) => {
      const sc = resolveSupportStructure(c.type, supportTier);
      return { ...c, showColumnCounts: sc.showColumnCounts, showBlocksTotal: sc.showBlocksTotal };
    });
    data.supportTier = supportTier; // mirror onto data so the tutor matches the screen
    console.log(`[BaseTenBlocks] Support tier "${supportTier}" applied per-challenge (${pinnedType ? `single-mode ${pinnedType}` : 'blended/operate'})`);
  }

  // ── BT-5: build_number instruction integrity (leak + target desync) ──
  const buildRewriteCount = normalizeBuildNumberInstructions(data.challenges as BaseTenBlocksChallenge[]);
  if (buildRewriteCount > 0) {
    console.warn(`[BaseTenBlocks] BT-5 safety net: rewrote ${buildRewriteCount} build_number instruction(s) that leaked the decomposition or named a stale target`);
  }

  // ── The open build (build_two_ways): code owns the numbers and the words ──
  const twoWaysCount = normalizeTwoWaysTargets(data.challenges as BaseTenBlocksChallenge[], effectiveNumberRange, pool?.numbers ?? []);
  if (twoWaysCount > 0) {
    if ((data.challenges as BaseTenBlocksChallenge[]).every(c => c.type === TWO_WAYS)) {
      data.decimalMode = false;
      // A title naming one number ("Build 17 in Two Ways") is wrong for every other item in the session.
      if (/\d/.test(data.title ?? '')) data.title = 'Show a Number Two Ways';
      if (/\d/.test(data.description ?? '')) data.description = 'Show each number with blocks, then show it a different way.';
    }
    console.log(`[BaseTenBlocks] build_two_ways: ${twoWaysCount} target(s) set by code`);
  }

  // ── BT-6: the judged modes need an askable number ──
  const diRepairCount = normalizeDiTargets(data.challenges as BaseTenBlocksChallenge[]);
  if (diRepairCount > 0) {
    console.warn(`[BaseTenBlocks] BT-6: re-selected ${diRepairCount} target(s) with no place above the ones for a judged mode`);
  }

  // Existing DI items/cues consume the selected numbers; the wrapper model
  // never sees private diagnosis prose. Scope and structural shape are settled.
  // A validated move is always reported: numbers outside the four-digit band or
  // decimal mode yield insufficient-capacity, never a silent skip.
  if (remediationMove) {
    const selected = selectBlockWorthContrast(data.challenges, data.decimalMode ? null : remediationMove, effectiveNumberRange);
    data.challenges = [...selected.challenges];
    data.learningAdaptation = stampAdaptation(remediationMove, selected);
  }

  // ── Pip's tries: after every gate, on the final numbers ──
  const pipCount = stampPipTries(data.challenges as BaseTenBlocksChallenge[], !!data.decimalMode);
  if (pipCount > 0) console.log(`[BaseTenBlocks] Pip's tries: ${pipCount} build(s) open with Pip's wrong build to fix`);

  // Final summary log
  const typeBreakdown = (data.challenges as Array<{ type: string }>).map((c: { type: string }) => c.type).join(', ');
  console.log(`[BaseTenBlocks] Final: ${data.challenges.length} challenge(s) → [${typeBreakdown}]`);

  console.log('🧱 Base-Ten Blocks Generated from dedicated service:', {
    topic,
    numberValue: data.numberValue,
    gradeBand: data.gradeBand,
    interactionMode: data.interactionMode,
    challengeCount: data.challenges.length,
  });

  return data as BaseTenBlocksData;
};
