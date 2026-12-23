import { Type, Schema } from "../aiProvider/aiTypes";
import { EquationBuilderData } from "../../primitives/visual-primitives/math/EquationBuilder";
import { ai } from "../aiClient";
import type { GenerationContext } from "../generation/generationContext";
import {
  resolveEvalModeConstraint,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode";
import { buildScopePromptSection } from "../scopeContext";
import { resolveObjectiveNumberWindow } from "../objectiveNumberWindow";
import { difficultyBand, getItemSpace, resolveItemSpace, tierPick } from "../itemSpace";
import type { AddSub20Item } from "../itemSpace/addSub20";
import type { Equivalence20Item } from "../itemSpace/equivalence20";
import {
  BALANCE_INSTRUCTION, EB_SPACE_MODES, balanceSidesOf, claimFor, codeInstruction, equationOf, equivalenceFitsLesson, itemFitsMode,
  optionsFor, type EbSpaceMode,
} from "./equationBuilderItemSpace";

/**
 * balance-both-sides equations picked by code from equivalence-20 at the requested difficulty, or empty:
 * no tier, no strand fits, or the scope cannot fill a session (the mode's own path is kept whole).
 */
async function balanceFromItemSpace(opts: {
  difficulty?: string; topic: string; intent?: string; grade?: string; maxNumber: number; subtraction: boolean; count: number;
}): Promise<Equivalence20Item[]> {
  const band = difficultyBand(opts.difficulty);
  if (!band) return [];
  const space = await resolveItemSpace(
    `Lesson: ${opts.intent || opts.topic}. In this activity the learner finds the missing number that makes both sides `
      + `of an equation the same amount (8 + 4 = ? + 5, 12 = 5 + ?) with numbers up to ${opts.maxNumber}.`,
    opts.grade,
    ['equivalence-20'],
  );
  if (space !== 'equivalence-20') return [];
  const scope = (it: Equivalence20Item) => equivalenceFitsLesson(it, opts.maxNumber, opts.subtraction);
  const picks = tierPick(getItemSpace(space), (m) => console.log(`[EquationBuilder] Item space ${space}: ${m}`), scope)(
    opts.count, band[0], band[1], undefined, scope,
  ) as Equivalence20Item[];
  const ok = picks.length >= opts.count;
  console.log(`[EquationBuilder] Item space ${space} balance-both-sides band [${band.join(', ')}] within ${opts.maxNumber}: `
    + (ok ? picks.map((p) => `${p.structure}@${p.beta}`).join(' ') : 'no session fits; own path kept'));
  return ok ? picks : [];
}

/**
 * Facts picked by code from add-sub-20 at the requested difficulty (equationBuilderItemSpace.ts), or
 * empty: no tier, a mode the space does not serve, no strand fits, or the band cannot fill a session.
 */
async function factsFromItemSpace(opts: {
  difficulty?: string; mode: EbSpaceMode; topic: string; intent?: string; grade?: string;
  maxNumber: number; subtraction: boolean; count: number;
}): Promise<AddSub20Item[]> {
  const band = difficultyBand(opts.difficulty);
  if (!band) return [];
  const task = opts.mode === 'missing-operand' ? 'finds the missing number in an addition or subtraction equation'
    : opts.mode === 'true-false' ? 'decides whether an addition or subtraction equation is true'
      : 'finds the result of an addition or subtraction equation';
  const space = await resolveItemSpace(
    `Lesson: ${opts.intent || opts.topic}. In this activity the learner ${task} with numbers up to ${opts.maxNumber}.`,
    opts.grade,
    ['add-sub-20'],
  );
  if (space !== 'add-sub-20') return [];
  const scope = (it: AddSub20Item) => itemFitsMode(it, opts.mode, opts.maxNumber, opts.subtraction);
  const picks = tierPick(getItemSpace(space), (m) => console.log(`[EquationBuilder] Item space ${space}: ${m}`), scope)(
    opts.count, band[0], band[1], undefined, scope,
  ) as AddSub20Item[];
  const ok = picks.length >= opts.count;
  console.log(`[EquationBuilder] Item space ${space} ${opts.mode} band [${band.join(', ')}] within ${opts.maxNumber}: `
    + (ok ? picks.map((p) => `${p.structure}@${p.beta}`).join(' ') : 'no session fits; own path kept'));
  return ok ? picks : [];
}

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  build: {
    promptDoc:
      `"build": Student drags number and operator tiles to construct a target equation. `
      + `targetEquation is the goal (e.g., "3 + 2 = 5"). `
      + `availableTiles MUST include all tokens from targetEquation PLUS 2-3 distractor tiles `
      + `(extra numbers or operators that do NOT belong). `
      + `Example: target "3 + 2 = 5" → tiles ["3", "+", "2", "=", "5", "4", "-"]. `
      + `Use spaces in targetEquation between every token: "3 + 2 = 5" not "3+2=5". `
      + `CRITICAL: The instruction MUST NOT reveal the target equation. `
      + `Describe the goal conceptually: "Build an addition equation that equals 5", `
      + `"Use the tiles to make a true equation", "Can you find the right equation?". `
      + `NEVER write the answer in the instruction text.`,
    schemaDescription: "'build' (construct equation from tiles)",
  },
  'missing-value': {
    promptDoc:
      `"missing-value": Given an equation with one ? placeholder, student picks the correct value. `
      + `equation has a ? at one position (e.g., "3 + ? = 5" or "? + 2 = 5" or "3 + 2 = ?"). `
      + `missingPosition is the 0-based token index of the ? in the space-separated equation. `
      + `correctValue is the number that replaces ?. `
      + `options is 4 multiple-choice numbers including correctValue and 3 distractors. `
      + `IMPORTANT: For missing-result mode, ? must be AFTER the = sign. For missing-operand mode, ? must be BEFORE the = sign.`,
    schemaDescription: "'missing-value' (find unknown number)",
  },
  'true-false': {
    promptDoc:
      `"true-false": Student decides if a displayed equation is true or false. `
      + `displayEquation is a complete equation like "3 + 2 = 6" or "4 + 1 = 5". `
      + `isTrue is whether the equation is mathematically correct. `
      + `Mix true and false equations — do NOT make all true or all false. `
      + `Use spaces between every token: "3 + 2 = 6" not "3+2=6".`,
    schemaDescription: "'true-false' (evaluate equation truth)",
  },
  balance: {
    promptDoc:
      `"balance": Student finds a missing number to make both sides equal. `
      + `leftSide is an expression like "3 + 4" (always fully known). `
      + `rightSide has a ? placeholder like "? + 2" or "5 + ?". `
      + `correctAnswer is the number replacing ?. Both sides must evaluate to the same value. `
      + `This teaches that = means "same amount on both sides." `
      + `Use spaces between tokens: "3 + 4" not "3+4".`,
    schemaDescription: "'balance' (make both sides equal)",
  },
  rewrite: {
    promptDoc:
      `"rewrite": Student rewrites an equation in a different form using tiles. `
      + `originalEquation is shown (e.g., "3 + 2 = 5"). `
      + `acceptedForms lists all valid rewrites (e.g., ["2 + 3 = 5", "5 = 3 + 2", "5 = 2 + 3", "5 - 3 = 2", "5 - 2 = 3"]). `
      + `availableTiles MUST include all tokens needed for any accepted form PLUS 2-3 distractors. `
      + `This teaches relational understanding of the equal sign.`,
    schemaDescription: "'rewrite' (rewrite equation in another form)",
  },
  'make-n': {
    promptDoc:
      `"make-n": OPEN BUILD. The learner makes ANY number sentence that equals a total, from number and sign tiles `
      + `(4 + 6, 12 - 2 and 5 + 5 all pass for 10). The app chooses every total, the tile bank and the instruction; `
      + `write only the id, the type and a short placeholder instruction with no number in it.`,
    schemaDescription: "'make-n' (make any number sentence for a total)",
  },
};

// ---------------------------------------------------------------------------
// Per-mode instance counts — see PRD_WITHIN_MODE_INSTANCE_DENSITY.md §5a
// ---------------------------------------------------------------------------
// All equation-builder modes are T2 in the §5a tier table. B4 sweep replaces
// the prompt's "3-5" range with a templated per-mode count. The existing
// `challengeCount` config still wins when set (manifest override path).

type EquationBuilderChallengeType =
  | 'build'
  | 'missing-value'
  | 'true-false'
  | 'balance'
  | 'rewrite'
  | 'make-n';

/** The eval-mode IDs this primitive resolves (the manifest's targetEvalMode). */
type EquationBuilderEvalMode =
  | 'build-simple'
  | 'make-n'
  | 'missing-result'
  | 'true-false'
  | 'missing-operand'
  | 'balance-both-sides'
  | 'rewrite';

const EQUATION_BUILDER_EVAL_MODES: readonly EquationBuilderEvalMode[] = [
  'build-simple', 'make-n', 'missing-result', 'true-false', 'missing-operand', 'balance-both-sides', 'rewrite',
];

/** Narrow an arbitrary targetEvalMode string to a known eval mode (else null). */
function asEquationBuilderEvalMode(mode?: string): EquationBuilderEvalMode | null {
  return mode && (EQUATION_BUILDER_EVAL_MODES as readonly string[]).includes(mode)
    ? (mode as EquationBuilderEvalMode)
    : null;
}

// ---------------------------------------------------------------------------
// Within-mode support tier (config.difficulty) — second axis of the two-field
// contract: targetEvalMode = WHICH skill, difficulty = HOW MUCH on-screen
// scaffolding within it. For equation-builder the clean, magnitude-preserving
// lever is the AVAILABLE-CHOICE BREADTH: the tile-palette distractor count
// (build/rewrite) and the MC distractor spread (missing-value modes), plus the
// instruction tone. A tier NEVER changes the operands — those are owned by the
// gradeBand/maxNumber scope. See memory [[structural-difficulty-not-numeric]] /
// [[feedback_llm-window-code-builds-structure]].
// ---------------------------------------------------------------------------

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; current "≥2 distractors" defaults stand). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

interface SupportScaffold {
  /** Instruction tone for the LLM (strategy-named → conceptual → bare goal). */
  instructionTone: 'strategy' | 'conceptual' | 'bare';
  /** Prompt lines describing the tier to the LLM (tone/hint-explicitness only). */
  promptLines: string[];
}

interface ProblemShape {
  /** build / rewrite: exact number of distractor tiles to add beyond the needed
   *  tile set. easy = 0 (exact tiles), medium = 2 (current default), hard = 4. */
  distractorCount?: number;
  /** build / rewrite: at hard, include a distractor OPERATOR in the palette. */
  paletteIncludesOperator?: boolean;
  /** missing-value: total MC option count (easy = 3, medium/hard = 4). */
  optionCount?: number;
  /** missing-value: distractor spread. 'far' = widely-spaced (easy),
   *  'near' = ±1 near-misses (hard), undefined = current mixed default. */
  optionSpread?: 'far' | 'near';
}

const TIER_GUARDRAIL =
  'Keep every number within this lesson/grade-band scope (maxNumber). This tier ' +
  'changes how many CHOICES the student sifts (tile distractors / MC spread) and ' +
  'the instruction tone — NOT the operands. Never just "make the numbers bigger".';

/** Instruction-tone scaffold (hint explicitness), per eval mode. */
function resolveSupportStructure(mode: EquationBuilderEvalMode, tier: SupportTier): SupportScaffold {
  const tone: SupportScaffold['instructionTone'] =
    tier === 'easy' ? 'strategy' : tier === 'medium' ? 'conceptual' : 'bare';
  switch (mode) {
    case 'build-simple':
      return {
        instructionTone: tone,
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: the instruction NAMES the strategy ("Use addition to make a true equation that equals the total"). Still never write the actual equation.'
            : tier === 'medium'
              ? 'MEDIUM: a conceptual instruction ("Use the tiles to build a true equation") — no strategy named.'
              : 'HARD: a bare goal only ("Build a true equation from the tiles"). No strategy hint.',
        ],
      };
    case 'missing-result':
      return {
        instructionTone: tone,
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: the instruction may give a strategy hint ("Add the two numbers to find the result").'
            : tier === 'medium'
              ? 'MEDIUM: a neutral instruction ("What number is missing?").'
              : 'HARD: a bare prompt ("Find the missing number.") — no strategy hint.',
        ],
      };
    case 'missing-operand':
      return {
        instructionTone: tone,
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: a relational hint ("Both sides must be the same — what makes the left equal the right?").'
            : tier === 'medium'
              ? 'MEDIUM: a neutral instruction ("What number is missing?").'
              : 'HARD: a bare prompt ("Find the missing number.") — no relational hint.',
        ],
      };
    case 'true-false':
      // No structural lever for a binary task — INSTRUCTION-ONLY gradient (accepted thinner).
      return {
        instructionTone: tone,
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: the instruction NAMES the strategy ("Compute each side, then compare — are they the same amount?").'
            : tier === 'medium'
              ? 'MEDIUM: a neutral nudge ("Is this equation true or false? Check both sides.").'
              : 'HARD: a bare prompt — exactly "True or false?" — no strategy.',
        ],
      };
    case 'balance-both-sides':
      return {
        instructionTone: tone,
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: the hint ANCHORS by naming the left-side value to find first ("First work out the left side, then make the right side match that amount").'
            : tier === 'medium'
              ? 'MEDIUM: a neutral hint ("Make both sides equal.").'
              : 'HARD: a bare prompt ("What number balances both sides?") — no anchor.',
        ],
      };
    case 'rewrite':
      return {
        instructionTone: tone,
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: the hint reminds the relational idea ("The = can flip — the same amounts can sit on either side").'
            : tier === 'medium'
              ? 'MEDIUM: a neutral instruction ("Write this equation another way.").'
              : 'HARD: a bare prompt ("Rewrite this equation.") — no relational hint.',
        ],
      };
    case 'make-n':
      // The app writes the instruction and the levers start bare at every tier; easy only drops the second way.
      return { instructionTone: tone, promptLines: [TIER_GUARDRAIL] };
  }
}

/**
 * Code-enforced problem shape per eval mode + tier: the EXACT distractor count
 * (build/rewrite) or MC option count/spread (missing-value). These are applied
 * deterministically in the validators — never trusted to the LLM.
 */
function resolveProblemShape(mode: EquationBuilderEvalMode, tier: SupportTier): ProblemShape {
  switch (mode) {
    case 'build-simple':
    case 'rewrite':
      // easy: exact tiles (0 distractors) — palette still holds every needed tile.
      // medium: +2 (current default). hard: full palette (4 distractors incl. an operator).
      return {
        distractorCount: tier === 'easy' ? 0 : tier === 'medium' ? 2 : 4,
        paletteIncludesOperator: tier === 'hard',
      };
    case 'missing-result':
    case 'missing-operand':
      // easy: 3 options, FAR-spread distractors. medium: 4 (current default, mixed).
      // hard: 4 options with NEAR-miss (±1) distractors.
      return {
        optionCount: tier === 'easy' ? 3 : 4,
        optionSpread: tier === 'easy' ? 'far' : tier === 'hard' ? 'near' : undefined,
      };
    case 'true-false':
    case 'balance-both-sides':
    default:
      // No structural choice-breadth lever (binary / numeric-input tasks) —
      // the gradient is instruction-tone only (resolveSupportStructure).
      return {};
  }
}

const DEFAULT_INSTANCE_COUNT = 5; // T2 fallback
const MAX_INSTANCE_COUNT = 6;

const COUNT_BY_MODE: Record<EquationBuilderChallengeType, number> = {
  build: 5,            // T2 — B4 bump 3-5 → 5
  'missing-value': 5,  // T2 — B4 bump 3-5 → 5
  'true-false': 5,     // T2 — B4 bump 3-5 → 5
  balance: 5,          // T2 — B4 bump 3-5 → 5
  rewrite: 5,          // T2 — B4 bump 3-5 → 5
  'make-n': 4,         // open build, like counting-board build_n
};

// ---------------------------------------------------------------------------
// Per-type field relevance — controls which fields appear in the schema
// ---------------------------------------------------------------------------

/** Fields relevant to each challenge type (beyond the always-required id/type/instruction) */
const CHALLENGE_TYPE_FIELDS: Record<string, string[]> = {
  build: ['targetEquation', 'tile0', 'tile1', 'tile2', 'tile3', 'tile4', 'tile5', 'tile6'],
  'missing-value': ['equation', 'missingPosition', 'correctValue', 'option0', 'option1', 'option2', 'option3'],
  'true-false': ['displayEquation', 'isTrue'],
  balance: ['leftSide', 'rightSide', 'correctAnswer'],
  rewrite: ['originalEquation', 'tile0', 'tile1', 'tile2', 'tile3', 'tile4', 'tile5', 'tile6'],
  'make-n': [],  // code owns the total, the bank and the instruction
};

/** All optional challenge-level field definitions (reusable across schema builds) */
const OPTIONAL_FIELD_SCHEMAS: Record<string, Schema> = {
  targetEquation: {
    type: Type.STRING,
    description: "Target equation for build type. Space-separated tokens: '3 + 2 = 5'.",
  },
  tile0: { type: Type.STRING, description: "Available tile 0 (number, operator, or =). MUST include all equation tokens + distractors.", nullable: true },
  tile1: { type: Type.STRING, description: "Available tile 1.", nullable: true },
  tile2: { type: Type.STRING, description: "Available tile 2.", nullable: true },
  tile3: { type: Type.STRING, description: "Available tile 3.", nullable: true },
  tile4: { type: Type.STRING, description: "Available tile 4.", nullable: true },
  tile5: { type: Type.STRING, description: "Available tile 5 (distractor).", nullable: true },
  tile6: { type: Type.STRING, description: "Available tile 6 (distractor).", nullable: true },
  equation: {
    type: Type.STRING,
    description: "Equation with ? placeholder for missing-value type. Space-separated: '3 + ? = 5'.",
  },
  missingPosition: {
    type: Type.NUMBER,
    description: "0-based token index of the ? in the space-separated equation string.",
  },
  correctValue: {
    type: Type.NUMBER,
    description: "The correct number that replaces ?.",
  },
  option0: { type: Type.NUMBER, description: "Multiple choice option 0 (one must be correctValue)." },
  option1: { type: Type.NUMBER, description: "Multiple choice option 1." },
  option2: { type: Type.NUMBER, description: "Multiple choice option 2." },
  option3: { type: Type.NUMBER, description: "Multiple choice option 3." },
  displayEquation: {
    type: Type.STRING,
    description: "Complete equation for true-false type. Space-separated: '3 + 2 = 6'.",
  },
  isTrue: {
    type: Type.BOOLEAN,
    description: "Whether displayEquation is mathematically correct.",
  },
  leftSide: {
    type: Type.STRING,
    description: "Left side expression for balance type. Space-separated: '3 + 4'.",
  },
  rightSide: {
    type: Type.STRING,
    description: "Right side expression with ? for balance type. Space-separated: '? + 2'.",
  },
  correctAnswer: {
    type: Type.NUMBER,
    description: "The number replacing ? in rightSide so both sides are equal.",
  },
  originalEquation: {
    type: Type.STRING,
    description: "The equation to rewrite for rewrite type. Space-separated: '3 + 2 = 5'.",
  },
};

// ---------------------------------------------------------------------------
// Schema builder
// ---------------------------------------------------------------------------

/**
 * Build an AI schema tailored to the allowed challenge types.
 * When constrained to a single type, irrelevant fields are omitted
 * so the LLM focuses on the fields that matter.
 */
function buildEquationBuilderSchema(allowedTypes?: string[]): Schema {
  const types = allowedTypes ?? Object.keys(CHALLENGE_TYPE_FIELDS);
  const fieldSet: Record<string, boolean> = {};
  for (let ti = 0; ti < types.length; ti++) {
    const fields = CHALLENGE_TYPE_FIELDS[types[ti]] ?? [];
    for (let fi = 0; fi < fields.length; fi++) {
      fieldSet[fields[fi]] = true;
    }
  }

  // Build challenge item properties — always include core fields
  const challengeProps: Record<string, Schema> = {
    id: { type: Type.STRING, description: "Unique challenge ID (e.g., 'c1', 'c2')" },
    type: {
      type: Type.STRING,
      description: types.length === 1
        ? `Challenge type: always '${types[0]}'`
        : `Challenge type: ${types.map(t => CHALLENGE_TYPE_DOCS[t]?.schemaDescription ?? t).join(', ')}`,
      ...(allowedTypes ? { enum: allowedTypes } : {}),
    },
    instruction: {
      type: Type.STRING,
      description: "Student-facing instruction, warm and encouraging. Describe the concept WITHOUT revealing the answer. For build/rewrite: NEVER include the target equation in the instruction.",
    },
  };

  // Add only the relevant optional fields
  const activeFields = Object.keys(fieldSet);
  for (let i = 0; i < activeFields.length; i++) {
    const field = activeFields[i];
    if (OPTIONAL_FIELD_SCHEMAS[field]) {
      challengeProps[field] = OPTIONAL_FIELD_SCHEMAS[field];
    }
  }

  return {
    type: Type.OBJECT,
    properties: {
      title: {
        type: Type.STRING,
        description: "Title for the equation-building activity (e.g., 'Equation Workshop!', 'Balance It!')",
      },
      description: {
        type: Type.STRING,
        description: "Brief educational description of what students will learn about equations",
      },
      maxNumber: {
        type: Type.NUMBER,
        description: "Maximum number used in equations. K: 5, Grade 1: 10, Grade 2: 20.",
      },
      gradeBand: {
        type: Type.STRING,
        description: "Grade band: 'K' for Kindergarten, '1' for Grade 1, '2' for Grade 2",
      },
      challenges: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: challengeProps,
          required: ["id", "type", "instruction"],
        },
        description: `Array of 3-6 progressive challenges${types.length === 1 ? ` (all type '${types[0]}')` : ''}`,
      },
    },
    required: ["title", "description", "maxNumber", "gradeBand", "challenges"],
  };
}

// ---------------------------------------------------------------------------
// Equation evaluation helpers
// ---------------------------------------------------------------------------

/** Evaluate a simple expression like "3 + 4" or "7" to a number */
function evalSide(side: string): number | null {
  const s = side.replace(/\s+/g, '');
  const num = parseInt(s, 10);
  if (!isNaN(num) && String(num) === s) return num;

  const addMatch = s.match(/^(\d+)\+(\d+)$/);
  if (addMatch) return parseInt(addMatch[1], 10) + parseInt(addMatch[2], 10);

  const subMatch = s.match(/^(\d+)-(\d+)$/);
  if (subMatch) return parseInt(subMatch[1], 10) - parseInt(subMatch[2], 10);

  return null;
}

/** Evaluate whether a full equation string is true (e.g., "3 + 2 = 5") */
function evaluateEquation(eq: string): boolean {
  const normalized = eq.replace(/\s+/g, '');
  const parts = normalized.split('=');
  if (parts.length !== 2) return false;
  const left = evalSide(parts[0]);
  const right = evalSide(parts[1]);
  if (left === null || right === null) return false;
  return left === right;
}

/** Tokenize a space-separated equation string */
function tokenize(eq: string): string[] {
  return eq.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
}

/**
 * Generate distractor numbers near a target, within [0, max].
 * `spread` (support-tier lever) picks the candidate ordering — magnitude-neutral:
 *   - 'far'  → widely-spaced distractors (easy: obvious wrong answers)
 *   - 'near' → ±1 near-misses (hard: must compute exactly)
 *   - undefined → current mixed default (nearby-first).
 */
function generateDistractors(
  correct: number,
  count: number,
  max: number,
  spread?: 'far' | 'near',
): number[] {
  const distractors = new Set<number>();
  const candidates =
    spread === 'near'
      ? [correct + 1, correct - 1, correct + 2, correct - 2]
      : spread === 'far'
        ? [correct + 3, correct - 3, correct + 4, correct - 4, correct + 2, correct - 2]
        : [correct + 1, correct - 1, correct + 2, correct - 2, correct + 3];
  for (const c of candidates) {
    if (c !== correct && c >= 0 && c <= max && distractors.size < count) {
      distractors.add(c);
    }
  }
  // Fill remaining with random values
  let attempts = 0;
  while (distractors.size < count && attempts < 20) {
    const r = Math.floor(Math.random() * (max + 1));
    if (r !== correct) distractors.add(r);
    attempts++;
  }
  return Array.from(distractors).slice(0, count);
}

/**
 * Append EXACTLY `count` distractor tiles to an existing needed-tile set,
 * mutating `tiles` + `tileSet` in place. Support-tier lever for build/rewrite:
 * the needed tiles are already present (the invariant) — this only ADDS noise.
 * Magnitude-neutral: distractors are spare numbers in [0, max] (never operands
 * of a bigger equation) plus, when `includeOperator`, one extra operator.
 */
function addDistractorTiles(
  tiles: string[],
  tileSet: Set<string>,
  count: number,
  max: number,
  neededTokens: string[],
  includeOperator: boolean,
): void {
  if (count <= 0) return;
  let added = 0;

  // First, optionally add one distractor OPERATOR (the opposite of what's used).
  if (includeOperator) {
    const op = neededTokens.includes('+') && !tileSet.has('-')
      ? '-'
      : neededTokens.includes('-') && !tileSet.has('+')
        ? '+'
        : null;
    if (op) { tiles.push(op); tileSet.add(op); added++; }
  }

  // Fill the rest with spare numbers in scope (never already-present tiles).
  for (let n = 0; n <= max && added < count; n++) {
    const s = String(n);
    if (!tileSet.has(s)) { tiles.push(s); tileSet.add(s); added++; }
  }
  // If scope is tiny and we still need more, allow a second distractor operator.
  if (added < count && !tileSet.has('-')) { tiles.push('-'); tileSet.add('-'); added++; }
  if (added < count && !tileSet.has('+')) { tiles.push('+'); tileSet.add('+'); added++; }
}

/** Shuffle an array in place (Fisher-Yates) */
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---------------------------------------------------------------------------
// Post-validation: reconstruct arrays + verify mathematical correctness
// ---------------------------------------------------------------------------

/** Unicode minus and en dash, the two a model writes for "minus". */
const asciiMinus = (text: string) => text.replace(/[−–]/g, '-');

const EQUATION_FIELDS = ['targetEquation', 'equation', 'displayEquation', 'leftSide', 'rightSide', 'originalEquation',
  'tile0', 'tile1', 'tile2', 'tile3', 'tile4', 'tile5', 'tile6'] as const;

interface RawChallenge {
  id?: string;
  type?: string;
  instruction?: string;
  targetEquation?: string;
  tile0?: string; tile1?: string; tile2?: string; tile3?: string;
  tile4?: string; tile5?: string; tile6?: string;
  equation?: string;
  missingPosition?: number;
  correctValue?: number;
  option0?: number; option1?: number; option2?: number; option3?: number;
  displayEquation?: string;
  isTrue?: boolean;
  leftSide?: string;
  rightSide?: string;
  correctAnswer?: number;
  originalEquation?: string;
  [key: string]: unknown;
}

/**
 * Validate and reconstruct a single challenge.
 * Returns null if the challenge is fatally broken (missing required fields).
 */
function validateChallenge(
  raw: RawChallenge,
  maxNumber: number,
  evalMode?: string,
  tier?: SupportTier | null,
): import("../../primitives/visual-primitives/math/EquationBuilder").EquationBuilderChallenge | null {
  if (!raw.id || !raw.type || !raw.instruction) {
    console.log(`[EquationBuilder] REJECT challenge — missing id/type/instruction:`, JSON.stringify(raw));
    return null;
  }

  // RP-4: every parser here (and the builder's check) reads an ASCII "-". A model
  // that writes "8 − 3 = 5" would otherwise have a true statement keyed False, or a
  // true build/rewrite target rejected. Normalize once, at ingest.
  for (const field of EQUATION_FIELDS) {
    const value = raw[field];
    if (typeof value === 'string') raw[field] = asciiMinus(value);
  }

  // The support-tier choice-breadth lever keys off the EVAL MODE (the same
  // 'missing-value' type backs two modes). Gate on tier present (the no-tier
  // path keeps the current "≥2 distractors / 4 options" behavior byte-identical).
  const evalModeNarrowed = asEquationBuilderEvalMode(evalMode);
  const shape =
    tier && evalModeNarrowed && (SUPPORT_TIERS as readonly string[]).includes(tier)
      ? resolveProblemShape(evalModeNarrowed, tier)
      : null;

  switch (raw.type) {
    case 'build': return validateBuild(raw, maxNumber, shape);
    case 'missing-value': return validateMissingValue(raw, maxNumber, evalMode, shape);
    case 'true-false': return validateTrueFalse(raw);
    case 'balance': return validateBalance(raw, maxNumber);
    case 'rewrite': return validateRewrite(raw, maxNumber, shape);
    // Only the slot is the model's: `fillMakeN` writes the total, the bank and the instruction.
    case 'make-n': return buildValidChallenge({ id: raw.id, type: 'make-n', instruction: raw.instruction });
    default:
      console.log(`[EquationBuilder] REJECT challenge — unknown type: "${raw.type}"`);
      return null;
  }
}

function buildValidChallenge(fields: Record<string, unknown>) {
  return fields as unknown as import("../../primitives/visual-primitives/math/EquationBuilder").EquationBuilderChallenge;
}

function validateBuild(raw: RawChallenge, maxNumber: number, shape?: ProblemShape | null) {
  if (!raw.targetEquation) {
    console.log(`[EquationBuilder] REJECT build — missing targetEquation`);
    return null;
  }

  // Ensure spaces in target equation
  let target = raw.targetEquation;
  if (!target.includes(' ')) {
    // Insert spaces around operators and =
    target = target.replace(/([+\-=])/g, ' $1 ').replace(/\s+/g, ' ').trim();
  }

  // Verify equation is mathematically true
  if (!evaluateEquation(target)) {
    console.log(`[EquationBuilder] REJECT build — targetEquation "${target}" is not mathematically true`);
    return null;
  }

  // EB-2: Derive availableTiles deterministically — start from target tokens,
  // then add unique distractors. Never trust the model's flat tile fields for dedup.
  const targetTokens = tokenize(target);

  // Start with exactly the tokens needed for the target equation. This set is
  // the INVARIANT: the palette ALWAYS contains every target token, at every tier
  // (easy=0 distractors keeps exactly these). Distractors are only ever ADDED.
  const tiles: string[] = [...targetTokens];
  const tileSet = new Set(tiles);

  // Support-tier choice-breadth lever (code-enforced): the EXACT distractor count.
  // When a tier is active we IGNORE the model's flat tile fields entirely and build
  // the distractor set deterministically (easy 0 / medium 2 / hard 4 incl. op).
  // Default (no tier): collect the model's extras, then guarantee ≥ 2 (current behavior).
  if (shape?.distractorCount != null) {
    addDistractorTiles(tiles, tileSet, shape.distractorCount, maxNumber, targetTokens, shape.paletteIncludesOperator === true);
  } else {
    // Collect the model's extra tiles as candidate distractors (deduplicated)
    for (let i = 0; i <= 6; i++) {
      const val = raw[`tile${i}`] as string | undefined;
      if (val != null && val !== '' && !tileSet.has(val)) {
        tiles.push(val);
        tileSet.add(val);
      }
    }

    // Ensure at least 2 distractors
    const distractorCount = tiles.length - targetTokens.length;
    if (distractorCount < 2) {
      const existingNumbers = new Set(tiles.filter(t => /^\d+$/.test(t)).map(Number));
      const distractorsNeeded = 2 - distractorCount;
      let added = 0;
      for (let n = 0; n <= maxNumber && added < distractorsNeeded; n++) {
        if (!existingNumbers.has(n)) {
          tiles.push(String(n));
          tileSet.add(String(n));
          added++;
        }
      }
      // Add a distractor operator if only numbers were added
      if (!tileSet.has('-') && targetTokens.includes('+')) {
        tiles.push('-');
      } else if (!tileSet.has('+') && targetTokens.includes('-')) {
        tiles.push('+');
      }
    }
  }

  // EB-1: Strip answer leak — if instruction contains the target equation, replace it
  let instruction = raw.instruction!;
  const targetNormalized = target.replace(/\s+/g, '');
  const instructionNormalized = instruction.replace(/\s+/g, '');
  if (instructionNormalized.includes(targetNormalized)) {
    // Extract just the result to give a hint without revealing the full equation
    const eqParts = target.split('=').map(s => s.trim());
    const result = eqParts[eqParts.length - 1];
    instruction = `Can you build an equation that equals ${result}?`;
    console.log(`[EquationBuilder] EB-1: Stripped leaked equation from build instruction`);
  }

  return buildValidChallenge({
    id: raw.id,
    type: 'build',
    instruction,
    targetEquation: target,
    availableTiles: shuffle([...tiles]),
  });
}

function validateMissingValue(raw: RawChallenge, maxNumber: number, evalMode?: string, shape?: ProblemShape | null) {
  if (!raw.equation) {
    console.log(`[EquationBuilder] REJECT missing-value — missing equation`);
    return null;
  }

  let equation = raw.equation;
  if (!equation.includes(' ')) {
    equation = equation.replace(/([+\-=?])/g, ' $1 ').replace(/\s+/g, ' ').trim();
  }

  const tokens = tokenize(equation);
  const qIndex = tokens.indexOf('?');
  if (qIndex < 0) {
    console.log(`[EquationBuilder] REJECT missing-value — no ? in equation "${equation}"`);
    return null;
  }

  // Post-filter: enforce missing-result vs missing-operand based on eval mode
  const eqIndex = tokens.indexOf('=');
  if (eqIndex < 0) {
    console.log(`[EquationBuilder] REJECT missing-value — no = in equation "${equation}"`);
    return null;
  }

  if (evalMode === 'missing-result' && qIndex < eqIndex) {
    // missing-result requires ? AFTER =, but this has ? before =
    console.log(`[EquationBuilder] REJECT missing-value — eval mode "missing-result" but ? is before = in "${equation}"`);
    return null;
  }
  if (evalMode === 'missing-operand' && qIndex > eqIndex) {
    // missing-operand requires ? BEFORE =, but this has ? after =
    console.log(`[EquationBuilder] REJECT missing-value — eval mode "missing-operand" but ? is after = in "${equation}"`);
    return null;
  }

  // Compute correctValue by solving the equation
  const solveTokens = [...tokens];
  // Replace ? with a placeholder to solve
  // Parse the equation: A op B = C (or C = A op B)
  const eqParts = equation.split('=').map(s => s.trim());
  if (eqParts.length !== 2) {
    console.log(`[EquationBuilder] REJECT missing-value — bad equation format "${equation}"`);
    return null;
  }

  let correctValue: number | null = null;

  // Determine which side has the ? and solve
  const leftHasQ = eqParts[0].includes('?');
  const rightHasQ = eqParts[1].includes('?');

  if (leftHasQ && rightHasQ) {
    console.log(`[EquationBuilder] REJECT missing-value — both sides have ? in "${equation}"`);
    return null;
  }

  if (rightHasQ) {
    // Left side is fully known, right side has ?
    const leftVal = evalSide(eqParts[0]);
    if (leftVal === null) {
      console.log(`[EquationBuilder] REJECT missing-value — cannot evaluate left side "${eqParts[0]}"`);
      return null;
    }

    const rightStr = eqParts[1].replace(/\s+/g, '');
    if (rightStr === '?') {
      // Simple: A + B = ?
      correctValue = leftVal;
    } else {
      // e.g., "? + 2" or "2 + ?"
      const addMatch = rightStr.match(/^\??\+(\d+)$/) || rightStr.match(/^(\d+)\+\??$/);
      const subMatch = rightStr.match(/^\?-(\d+)$/) || rightStr.match(/^(\d+)-\?$/);
      if (rightStr.startsWith('?+') || rightStr.startsWith('? +')) {
        const other = parseInt(rightStr.replace(/\?\s*\+\s*/, ''), 10);
        correctValue = leftVal - other;
      } else if (rightStr.endsWith('+?') || rightStr.endsWith('+ ?')) {
        const other = parseInt(rightStr.replace(/\s*\+\s*\?/, ''), 10);
        correctValue = leftVal - other;
      } else if (rightStr.startsWith('?-') || rightStr.startsWith('? -')) {
        const other = parseInt(rightStr.replace(/\?\s*-\s*/, ''), 10);
        correctValue = leftVal + other;
      } else if (rightStr.endsWith('-?') || rightStr.endsWith('- ?')) {
        const other = parseInt(rightStr.replace(/\s*-\s*\?/, ''), 10);
        correctValue = other - leftVal;
      } else {
        correctValue = leftVal; // fallback: ? alone on right
      }
    }
  } else if (leftHasQ) {
    // Right side is fully known, left side has ?
    const rightVal = evalSide(eqParts[1]);
    if (rightVal === null) {
      console.log(`[EquationBuilder] REJECT missing-value — cannot evaluate right side "${eqParts[1]}"`);
      return null;
    }

    const leftStr = eqParts[0].replace(/\s+/g, '');
    if (leftStr === '?') {
      correctValue = rightVal;
    } else if (leftStr.startsWith('?+') || leftStr.startsWith('?+')) {
      const other = parseInt(leftStr.replace(/\?\+/, ''), 10);
      correctValue = rightVal - other;
    } else if (leftStr.endsWith('+?')) {
      const other = parseInt(leftStr.replace(/\+\?/, ''), 10);
      correctValue = rightVal - other;
    } else if (leftStr.startsWith('?-')) {
      const other = parseInt(leftStr.replace(/\?-/, ''), 10);
      correctValue = rightVal + other;
    } else if (leftStr.endsWith('-?')) {
      const other = parseInt(leftStr.replace(/-\?/, ''), 10);
      correctValue = other - rightVal;
    } else {
      correctValue = rightVal;
    }
  }

  if (correctValue === null || isNaN(correctValue)) {
    // Fallback: trust the model's correctValue if we can't solve
    if (raw.correctValue != null && !isNaN(raw.correctValue)) {
      correctValue = raw.correctValue;
    } else {
      console.log(`[EquationBuilder] REJECT missing-value — cannot compute correctValue for "${equation}"`);
      return null;
    }
  }

  // Scope: every number and the answer inside 0..maxNumber ("8 + ? = 23" shipped in a within-20 lesson).
  const shownNumbers = (equation.match(/\d+/g) ?? []).map(Number);
  if ([...shownNumbers, correctValue].some((n) => n < 0 || n > maxNumber)) {
    console.log(`[EquationBuilder] REJECT missing-value — "${equation}" (answer ${correctValue}) leaves 0..${maxNumber}`);
    return null;
  }

  // Use computed missingPosition (0-based token index of ?)
  const missingPosition = qIndex;

  // Support-tier choice-breadth lever (code-enforced): option COUNT + distractor
  // SPREAD per tier (easy = 3 far-spread, medium = 4 mixed, hard = 4 near-miss).
  // When a tier forces the shape we IGNORE the model's flat option fields and build
  // the set deterministically so the count/spread is exact. Default (no tier):
  // current behavior — seed from the model's options, fill to 4. correctValue is
  // ALWAYS added first, so the answer is present at every tier (the invariant).
  const targetOptionCount = shape?.optionCount ?? 4;
  const optionsSet = new Set<number>();
  optionsSet.add(correctValue);
  if (shape?.optionCount == null) {
    // Default path: seed from the model's flat option fields (byte-identical to before).
    for (let i = 0; i <= 3; i++) {
      const val = raw[`option${i}`] as number | undefined;
      if (val != null && !isNaN(val)) optionsSet.add(val);
    }
  }
  // Fill to the target count with tier-spread distractors.
  if (optionsSet.size < targetOptionCount) {
    const distractors = generateDistractors(
      correctValue,
      targetOptionCount - optionsSet.size,
      maxNumber,
      shape?.optionSpread,
    );
    for (const d of distractors) optionsSet.add(d);
  }
  const options = shuffle(Array.from(optionsSet).slice(0, targetOptionCount));

  return buildValidChallenge({
    id: raw.id,
    type: 'missing-value',
    instruction: raw.instruction,
    equation,
    missingPosition,
    correctValue,
    options,
  });
}

function validateTrueFalse(raw: RawChallenge) {
  if (!raw.displayEquation) {
    console.log(`[EquationBuilder] REJECT true-false — missing displayEquation`);
    return null;
  }

  let displayEquation = raw.displayEquation;
  if (!displayEquation.includes(' ')) {
    displayEquation = displayEquation.replace(/([+\-=])/g, ' $1 ').replace(/\s+/g, ' ').trim();
  }

  // Compute isTrue ourselves — never trust the model
  const isTrue = evaluateEquation(displayEquation);

  return buildValidChallenge({
    id: raw.id,
    type: 'true-false',
    instruction: raw.instruction,
    displayEquation,
    isTrue,
  });
}

function validateBalance(raw: RawChallenge, maxNumber: number) {
  if (!raw.leftSide || !raw.rightSide) {
    console.log(`[EquationBuilder] REJECT balance — missing leftSide or rightSide`);
    return null;
  }

  let leftSide = raw.leftSide;
  let rightSide = raw.rightSide;

  // Ensure spaces
  if (!leftSide.includes(' ')) {
    leftSide = leftSide.replace(/([+\-])/g, ' $1 ').replace(/\s+/g, ' ').trim();
  }
  if (!rightSide.includes(' ')) {
    rightSide = rightSide.replace(/([+\-?])/g, ' $1 ').replace(/\s+/g, ' ').trim();
  }

  // Compute correctAnswer from both sides
  const leftVal = evalSide(leftSide);
  if (leftVal === null) {
    console.log(`[EquationBuilder] REJECT balance — cannot evaluate leftSide "${leftSide}"`);
    return null;
  }

  // Parse rightSide to find ? and solve
  const rightNorm = rightSide.replace(/\s+/g, '');
  let correctAnswer: number | null = null;

  if (rightNorm === '?') {
    correctAnswer = leftVal;
  } else if (rightNorm.startsWith('?+')) {
    const other = parseInt(rightNorm.replace('?+', ''), 10);
    correctAnswer = leftVal - other;
  } else if (rightNorm.endsWith('+?')) {
    const other = parseInt(rightNorm.replace('+?', ''), 10);
    correctAnswer = leftVal - other;
  } else if (rightNorm.startsWith('?-')) {
    const other = parseInt(rightNorm.replace('?-', ''), 10);
    correctAnswer = leftVal + other;
  } else if (rightNorm.endsWith('-?')) {
    const other = parseInt(rightNorm.replace('-?', ''), 10);
    correctAnswer = other - leftVal;
  } else {
    // Fallback: trust the model's correctAnswer
    if (raw.correctAnswer != null && !isNaN(raw.correctAnswer)) {
      correctAnswer = raw.correctAnswer;
    }
  }

  if (correctAnswer === null || isNaN(correctAnswer) || correctAnswer < 0) {
    console.log(`[EquationBuilder] REJECT balance — cannot compute correctAnswer for "${leftSide} = ${rightSide}"`);
    return null;
  }

  return buildValidChallenge({
    id: raw.id,
    type: 'balance',
    instruction: raw.instruction,
    leftSide,
    rightSide,
    correctAnswer,
  });
}

function validateRewrite(raw: RawChallenge, maxNumber: number, shape?: ProblemShape | null) {
  if (!raw.originalEquation) {
    console.log(`[EquationBuilder] REJECT rewrite — missing originalEquation`);
    return null;
  }

  let originalEquation = raw.originalEquation;
  if (!originalEquation.includes(' ')) {
    originalEquation = originalEquation.replace(/([+\-=])/g, ' $1 ').replace(/\s+/g, ' ').trim();
  }

  // Verify original equation is mathematically true
  if (!evaluateEquation(originalEquation)) {
    console.log(`[EquationBuilder] REJECT rewrite — originalEquation "${originalEquation}" is not true`);
    return null;
  }

  // Generate acceptedForms from the original equation
  const norm = originalEquation.replace(/\s+/g, '');
  const eqParts = norm.split('=');
  if (eqParts.length !== 2) {
    console.log(`[EquationBuilder] REJECT rewrite — bad equation format "${originalEquation}"`);
    return null;
  }

  const leftVal = evalSide(eqParts[0]);
  const rightVal = evalSide(eqParts[1]);
  if (leftVal === null || rightVal === null || leftVal !== rightVal) {
    console.log(`[EquationBuilder] REJECT rewrite — equation doesn't balance`);
    return null;
  }

  // The accepted rewrites are the original's fact family: its two parts and whole, written with +
  // or -, either order, either side of =. (The old pair search treated the value of a subtraction
  // as its whole, so "7 - 3 = 4" accepted "1 = 4 - 3" and not "4 = 7 - 3", and every family also
  // accepted unrelated facts such as "3 - 3 = 0".)
  const acceptedForms: string[] = [];
  const opSide = eqParts.findIndex(side => /^\d+[+\-]\d+$/.test(side));
  const other = opSide >= 0 ? parseInt(eqParts[1 - opSide], 10) : NaN;
  if (opSide >= 0 && String(other) === eqParts[1 - opSide]) {
    const [, x, op, y] = eqParts[opSide].match(/^(\d+)([+\-])(\d+)$/)!;
    const [a, b, c] = op === '+' ? [+x, +y, other] : [+y, other, +x];
    for (const form of [`${a} + ${b} = ${c}`, `${b} + ${a} = ${c}`, `${c} = ${a} + ${b}`, `${c} = ${b} + ${a}`,
      `${c} - ${a} = ${b}`, `${c} - ${b} = ${a}`, `${b} = ${c} - ${a}`, `${a} = ${c} - ${b}`]) {
      if (evaluateEquation(form) && !acceptedForms.includes(form) && form.replace(/\s+/g, '') !== norm) acceptedForms.push(form);
    }
  }

  if (acceptedForms.length === 0) {
    // At minimum, the reversed equation is accepted
    acceptedForms.push(`${eqParts[1]} = ${eqParts[0]}`.replace(/(\d)([+\-])/g, '$1 $2 ').replace(/([+\-=])(\d)/g, '$1 $2'));
  }

  // Compute the tokens needed for ANY accepted form (the INVARIANT: the palette
  // must always contain every one of these, at every tier — easy=0 keeps exactly
  // this set). Built FROM the accepted forms + original, not from the model's tiles,
  // so withdrawing distractors can never drop a needed tile.
  // Each token as many times as one form needs it ("2 + 2 = 4" needs two 2s).
  const neededCounts = new Map<string, number>();
  for (const form of [...acceptedForms, originalEquation]) {
    const counts = new Map<string, number>();
    for (const token of tokenize(form)) counts.set(token, (counts.get(token) ?? 0) + 1);
    counts.forEach((n, token) => neededCounts.set(token, Math.max(n, neededCounts.get(token) ?? 0)));
  }

  // Start the palette with exactly the needed tiles (the invariant set).
  const neededTokenArr = Array.from(neededCounts).flatMap(([token, n]) => Array<string>(n).fill(token));
  const tiles: string[] = [...neededTokenArr];
  const tileSet = new Set(tiles);

  if (shape?.distractorCount != null) {
    // Support-tier lever (code-enforced): IGNORE the model's flat tile fields and
    // add EXACTLY the tier's distractor count (easy 0 / medium 2 / hard 4 incl op).
    addDistractorTiles(tiles, tileSet, shape.distractorCount, maxNumber, neededTokenArr, shape.paletteIncludesOperator === true);
  } else {
    // Default (no tier): fold in the model's extras as distractors, then guarantee ≥ 2.
    for (let i = 0; i <= 6; i++) {
      const val = raw[`tile${i}`] as string | undefined;
      if (val != null && val !== '' && !tileSet.has(val)) {
        tiles.push(val);
        tileSet.add(val);
      }
    }
    const distractorCount = tiles.length - neededTokenArr.length;
    if (distractorCount < 2) {
      let added = 0;
      for (let n = 0; n <= maxNumber && added < 2 - distractorCount; n++) {
        const s = String(n);
        if (!tileSet.has(s)) {
          tiles.push(s);
          tileSet.add(s);
          added++;
        }
      }
    }
  }

  // Strip answer leak — if instruction reveals any accepted form, replace it
  let rewriteInstruction = raw.instruction!;
  const rewriteInstrNorm = rewriteInstruction.replace(/\s+/g, '');
  for (const form of acceptedForms) {
    if (rewriteInstrNorm.includes(form.replace(/\s+/g, ''))) {
      rewriteInstruction = `Can you write this equation another way?`;
      console.log(`[EquationBuilder] Stripped leaked accepted form from rewrite instruction`);
      break;
    }
  }

  return buildValidChallenge({
    id: raw.id,
    type: 'rewrite',
    instruction: rewriteInstruction,
    originalEquation,
    acceptedForms,
    availableTiles: shuffle([...tiles]),
  });
}

// ---------------------------------------------------------------------------
// make-n (open build): code owns every number
// ---------------------------------------------------------------------------

/** The bound an objective names ("within 10", "to 20", "make 10"), read in code; undefined when it names none. */
function namedBound(texts: Array<string | undefined>): { bound: number; made: boolean } | undefined {
  for (const text of texts) {
    const make = (text ?? '').match(/\bmak(?:e|es|ing)\s+(\d{1,2})\b/i);
    if (make) return { bound: parseInt(make[1], 10), made: true };
    const upTo = (text ?? '').match(/\b(?:to|within|up to)\s+(\d{1,2})\b/i);
    if (upTo) return { bound: parseInt(upTo[1], 10), made: false };
  }
  return undefined;
}

/**
 * Fill every make-n slot: distinct totals from 3 to the ceiling (a total the objective names, "make 10", comes first),
 * one bank of the numbers 1..ceiling with + (and − past Kindergarten, so 12 − 2 can make 10), and the instruction.
 * Every second item asks for two different ways, except at the easy tier.
 */
function fillMakeN(
  challenges: import("../../primitives/visual-primitives/math/EquationBuilder").EquationBuilderChallenge[],
  opts: { ceiling: number; named?: number; takeAway: boolean; twoWays: boolean },
) {
  const others = shuffle(Array.from({ length: Math.max(0, opts.ceiling - 2) }, (_, i) => i + 3).filter(n => n !== opts.named));
  const totals = opts.named ? [opts.named, ...others] : others;
  const bank = [...Array.from({ length: opts.ceiling }, (_, i) => String(i + 1)), '+', ...(opts.takeAway ? ['-'] : [])];
  let k = 0;
  return challenges.map(c => {
    if (c.type !== 'make-n') return c;
    const target = totals[k % totals.length] ?? 3;
    const ways = opts.twoWays && k % 2 === 1 ? 2 : 1;
    k += 1;
    return { id: c.id, type: 'make-n' as const, target, ways, availableTiles: [...bank],
      instruction: ways > 1 ? `Make two different number sentences that equal ${target}.` : `Make a number sentence that equals ${target}.` };
  });
}

// ---------------------------------------------------------------------------
// Hardcoded fallback challenges
// ---------------------------------------------------------------------------

function getFallbackChallenges(
  evalMode: string | undefined,
  maxNum: number,
  gradeBand: string,
): import("../../primitives/visual-primitives/math/EquationBuilder").EquationBuilderChallenge[] {
  const a = Math.min(3, maxNum - 2);
  const b = 2;
  const total = a + b;

  const fallbacks: Record<string, () => import("../../primitives/visual-primitives/math/EquationBuilder").EquationBuilderChallenge> = {
    'build': () => ({
      id: 'fallback-1',
      type: 'build',
      instruction: `Can you build an equation that equals ${total}?`,
      targetEquation: `${a} + ${b} = ${total}`,
      availableTiles: shuffle([String(a), '+', String(b), '=', String(total), String(a + 1), '-']),
    }),
    'missing-value': () => ({
      id: 'fallback-1',
      type: 'missing-value',
      instruction: `What number is missing? ${a} + ${b} = ?`,
      equation: `${a} + ${b} = ?`,
      missingPosition: 4,
      correctValue: total,
      options: shuffle([total, ...generateDistractors(total, 3, maxNum)]),
    }),
    'true-false': () => ({
      id: 'fallback-1',
      type: 'true-false',
      instruction: `Is this equation true or false?`,
      displayEquation: `${a} + ${b} = ${total}`,
      isTrue: true,
    }),
    'balance': () => ({
      id: 'fallback-1',
      type: 'balance',
      instruction: `Make both sides equal: ${a} + ${b} = ? + 1`,
      leftSide: `${a} + ${b}`,
      rightSide: `? + 1`,
      correctAnswer: total - 1,
    }),
    'rewrite': () => ({
      id: 'fallback-1',
      type: 'rewrite',
      instruction: `Write this equation another way: ${a} + ${b} = ${total}`,
      originalEquation: `${a} + ${b} = ${total}`,
      acceptedForms: [`${b} + ${a} = ${total}`, `${total} = ${a} + ${b}`, `${total} - ${a} = ${b}`, `${total} - ${b} = ${a}`],
      availableTiles: shuffle([String(a), String(b), String(total), '+', '-', '=', String(a + 1)]),
    }),
    // A slot only: `fillMakeN` writes its total, bank and instruction after the fallback is chosen.
    'make-n': () => ({ id: 'fallback-1', type: 'make-n', instruction: '' }),
  };

  // Map eval modes to challenge types
  const evalModeToType: Record<string, string> = {
    'build-simple': 'build',
    'make-n': 'make-n',
    'missing-result': 'missing-value',
    'true-false': 'true-false',
    'missing-operand': 'missing-value',
    'balance-both-sides': 'balance',
    'rewrite': 'rewrite',
  };

  const challengeType = evalMode ? (evalModeToType[evalMode] ?? 'build') : 'build';
  const factory = fallbacks[challengeType] ?? fallbacks['build'];

  // For missing-operand fallback, fix the equation to have ? before =
  if (evalMode === 'missing-operand') {
    return [{
      id: 'fallback-1',
      type: 'missing-value',
      instruction: `What number is missing? ? + ${b} = ${total}`,
      equation: `? + ${b} = ${total}`,
      missingPosition: 0,
      correctValue: a,
      options: shuffle([a, ...generateDistractors(a, 3, maxNum)]),
    }];
  }

  return [factory()];
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

/**
 * Generate equation builder data for interactive equation-building activities.
 *
 * Grade-aware content:
 * - Kindergarten (K): maxNumber 5, focus on build and missing-value
 * - Grade 1: maxNumber 10, all 5 challenge types
 * - Grade 2: maxNumber 20, emphasis on balance and rewrite
 *
 * @param topic - The math topic or concept
 * @param gradeLevel - Grade level for age-appropriate content
 * @param config - Optional configuration hints from the manifest
 * @returns EquationBuilderData with complete configuration
 */
type EquationBuilderConfig = Partial<{
  maxNumber: number;
  challengeTypes: string[];
  challengeCount: number;
  /** Target eval mode from the IRT calibration system */
  targetEvalMode: string;
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * Second axis of the two-field contract: targetEvalMode = which skill,
   * difficulty = how much on-screen scaffolding within it. NEVER changes numbers.
   */
  difficulty: string;
}>;

export const generateEquationBuilder = async (
  ctx: GenerationContext,
): Promise<EquationBuilderData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const scopeSection = buildScopePromptSection(ctx.scope);
  const config = ctx.raw as EquationBuilderConfig;

  // ── Resolve eval mode from the catalog (single source of truth) ──
  const evalConstraint = resolveEvalModeConstraint(
    'equation-builder',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );

  const effectiveChallengeTypes = evalConstraint?.allowedTypes ?? config?.challengeTypes;

  // ── Resolve per-mode instance count up-front ──
  const pinnedType =
    evalConstraint?.allowedTypes.length === 1
      ? (evalConstraint.allowedTypes[0] as EquationBuilderChallengeType)
      : undefined;
  const instanceCount = Math.max(
    1,
    Math.min(
      MAX_INSTANCE_COUNT,
      config?.challengeCount ??
        (pinnedType ? COUNT_BY_MODE[pinnedType] : undefined) ??
        DEFAULT_INSTANCE_COUNT,
    ),
  );

  // ── Resolve the within-mode support tier (config.difficulty) ──
  // supportTier DRIVES application (validators code-enforce the per-mode distractor
  // count / option spread). pinnedEvalMode is ONLY for the prompt tier section: it
  // is the resolved eval-mode ID (e.g. 'missing-result') — distinct from the
  // challenge type, since one type backs two eval modes.
  const supportTier = normalizeSupportTier(config?.difficulty);
  const pinnedEvalMode =
    evalConstraint?.allowedTypes.length === 1
      ? asEquationBuilderEvalMode(config?.targetEvalMode)
      : null;
  let tierSection = '';
  if (pinnedEvalMode && supportTier) {
    const scaffold = resolveSupportStructure(pinnedEvalMode, supportTier);
    const shape = resolveProblemShape(pinnedEvalMode, supportTier);
    const lines = [...scaffold.promptLines];
    if (shape.distractorCount != null) {
      lines.push(
        `Tile palette: the code adds exactly ${shape.distractorCount} distractor tile(s) `
        + `beyond the needed tiles — write the instruction to match this support level.`,
      );
    }
    tierSection =
      `\n## WITHIN-MODE SUPPORT TIER "${supportTier}" (scaffolding level — NOT number size)\n`
      + lines.map((l) => `- ${l}`).join('\n')
      + '\n';
  }

  // ── Build mode-constrained schema ──
  const activeSchema = buildEquationBuilderSchema(evalConstraint?.allowedTypes ?? effectiveChallengeTypes);

  // ── Build prompt ──
  const challengeTypeSection = buildChallengeTypePromptSection(evalConstraint, CHALLENGE_TYPE_DOCS);

  const prompt = `
Create an educational equation-building activity for teaching "${topic}" to ${gradeLevel} students.
${scopeSection}
CONTEXT:
- Students build, evaluate, and balance equations using draggable number and operator tiles
- The MOST IMPORTANT concept: the equal sign = means "same amount on both sides," NOT "answer comes next"
- Challenge types progress from concrete tile-building to abstract relational reasoning
- This is a K-2 math manipulative for equation understanding

${challengeTypeSection}
${tierSection}
${!evalConstraint ? `
GUIDELINES FOR GRADE LEVELS:
- Kindergarten (gradeBand "K"):
  * maxNumber: 5 (numbers 0-5)
  * Focus on 'build' and 'missing-value' types
  * Use warm, playful language ("Can you build this equation?")
  * Simple addition only (no subtraction)

- Grade 1 (gradeBand "1"):
  * maxNumber: 10 (numbers 0-10)
  * Include all challenge types, progressing in difficulty
  * Addition and subtraction
  * Introduce balance and rewrite to build relational understanding

- Grade 2 (gradeBand "2"):
  * maxNumber: 20 (numbers 0-20)
  * Emphasis on balance and rewrite for deeper relational understanding
  * More complex expressions on both sides of =
` : ''}

${(() => {
  const hints: string[] = [];
  if (config?.maxNumber) hints.push(`- Max number: ${config.maxNumber}`);
  if (effectiveChallengeTypes) hints.push(`- Challenge types: ${effectiveChallengeTypes.join(', ')}`);
  hints.push(`- Number of challenges: ${instanceCount}`);
  return hints.length > 0 ? `CONFIGURATION HINTS:\n${hints.join('\n')}` : '';
})()}

REQUIREMENTS:
1. Generate EXACTLY ${instanceCount} challenges that progress in difficulty
2. Use warm, encouraging instruction text appropriate for young children
3. For 'build': targetEquation must be mathematically true. Include all equation tokens PLUS 2-3 distractor tiles in tile0-tile6
4. For 'missing-value': equation must have exactly one ?. Provide 4 multiple-choice options (option0-option3) including the correct answer
5. For 'true-false': MIX true and false equations (not all the same). displayEquation must be complete
6. For 'balance': leftSide is fully known, rightSide has one ?. Both sides must evaluate to the same value
7. For 'rewrite': originalEquation must be mathematically true. Include tiles for alternative forms + distractors
${effectiveChallengeTypes?.includes('make-n') || !evalConstraint ? `7b. For 'make-n': write only id, type and a short placeholder instruction; the app writes the total and the tiles\n` : ''}8. ALL equations must use spaces between tokens: "3 + 2 = 5" not "3+2=5"
9. Numbers must not exceed maxNumber
10. Vary the numbers across challenges — don't repeat the same equation

Return the complete equation builder configuration.
`;

  logEvalModeResolution('EquationBuilder', config?.targetEvalMode, evalConstraint);

  // ── Item space: with a tier, code picks every fact at the tier's difficulty (missing-result,
  // missing-operand, true-false). The scope is the explicit maxNumber, else the objective's own number
  // window, else the band's (K 5, Grade 1 10, Grade 2 20); addition only at K or when the lesson names it.
  const spaceMode = pinnedEvalMode && EB_SPACE_MODES.includes(pinnedEvalMode) && difficultyBand(config?.difficulty)
    ? pinnedEvalMode as EbSpaceMode : null;
  const balanceMode = pinnedEvalMode === 'balance-both-sides' && !!difficultyBand(config?.difficulty);
  const bandKey = ctx.grade === 'K' || gradeLevel.toLowerCase().includes('kinder') ? 'K' : ctx.grade === '1' ? '1' : ctx.grade === '2' ? '2'
    : /grade\s*2|second/i.test(gradeLevel) ? '2' : '1';
  const bandMax = ({ K: 5, '1': 10, '2': 20 } as const)[bandKey];
  const opText = `${topic} ${ctx.intent ?? ''}`.toLowerCase();
  const spaceSubtraction = bandKey !== 'K'
    && (/subtract|minus|take away|difference/.test(opText) || !/\badd|\bsum|plus/.test(opText));
  const spaceMax = spaceMode || balanceMode
    ? config?.maxNumber ?? (await resolveObjectiveNumberWindow({
      topic, intent: ctx.intent, gradeLevel, bandDefault: bandMax, ceiling: 20, logPrefix: 'EquationBuilder',
    })) ?? bandMax
    : 0;
  const spaceFacts = spaceMode
    ? await factsFromItemSpace({
      difficulty: config?.difficulty, mode: spaceMode, topic, intent: ctx.intent, grade: ctx.grade,
      maxNumber: spaceMax, subtraction: spaceSubtraction, count: instanceCount,
    })
    : [];
  const spaceBalances = balanceMode
    ? await balanceFromItemSpace({
      difficulty: config?.difficulty, topic, intent: ctx.intent, grade: ctx.grade,
      maxNumber: spaceMax, subtraction: spaceSubtraction, count: instanceCount,
    })
    : [];

  // On the item-space path code owns every number, so a failed wording call ships code instructions.
  let data: any = null;
  try {
    const result = await ai.models.generateContent({
      model: "fast",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: activeSchema,
      },
    });
    data = result.text ? JSON.parse(result.text) : null;
  } catch (err) {
    if (!spaceFacts.length && !spaceBalances.length) throw err;
    console.warn('[EquationBuilder] wording call failed on the item-space path; code instructions used:', err);
  }
  if (!data && (spaceFacts.length || spaceBalances.length)) data = { title: 'Equation Builder', description: 'Find the numbers that make each equation true.', challenges: [] };

  // ── Item-space path: each challenge is a picked fact; the LLM's equations are discarded and its
  // instruction kept only when it names no number (a number would belong to its own equation). ──
  if (spaceFacts.length && spaceMode) {
    const written = (data.challenges ?? []) as Array<{ instruction?: string }>;
    const isTrue = (() => { const first = Math.random() < 0.5; return (i: number) => (i % 2 === 0) === first; })();
    data.gradeBand = bandKey;
    data.maxNumber = spaceMax;
    data.challenges = spaceFacts.map((it, i) => {
      const instruction = written[i]?.instruction && !/\d/.test(written[i].instruction!) ? written[i].instruction : codeInstruction(spaceMode);
      return spaceMode === 'true-false'
        ? { id: `c${i + 1}`, type: 'true-false', instruction,
          displayEquation: equationOf(it, claimFor(getItemSpace('add-sub-20'), it, spaceMax, isTrue(i), supportTier === 'easy')), _item: it }
        : { id: `c${i + 1}`, type: 'missing-value', instruction, equation: equationOf(it), _item: it };
    });
  }

  // balance-both-sides: each challenge is a picked equation; the box's answer is solved again in validateBalance.
  if (spaceBalances.length) {
    const written = (data.challenges ?? []) as Array<{ instruction?: string }>;
    data.gradeBand = bandKey;
    data.maxNumber = spaceMax;
    data.challenges = spaceBalances.map((it, i) => {
      const { left, right } = balanceSidesOf(it);
      const instruction = written[i]?.instruction && !/\d/.test(written[i].instruction!) ? written[i].instruction : BALANCE_INSTRUCTION;
      return { id: `c${i + 1}`, type: 'balance', instruction, leftSide: left, rightSide: right, _eq: it };
    });
  }

  if (!data) {
    throw new Error('No valid equation builder data returned from AI API');
  }

  // ---- Validation & defaults ----

  // Validate gradeBand
  if (data.gradeBand !== 'K' && data.gradeBand !== '1' && data.gradeBand !== '2') {
    if (gradeLevel.toLowerCase().includes('kinder')) data.gradeBand = 'K';
    else if (gradeLevel.includes('2')) data.gradeBand = '2';
    else data.gradeBand = '1';
  }

  // Validate maxNumber
  const gradeBandMaxes: Record<string, number> = { K: 5, '1': 10, '2': 20 };
  const gradeMax = gradeBandMaxes[data.gradeBand] ?? 10;
  if (!data.maxNumber || data.maxNumber < 2) {
    data.maxNumber = gradeMax;
  }
  // The item-space path set its scope from the objective (a Grade-1 "within 20" lesson is 20).
  if (data.maxNumber > gradeMax && !spaceFacts.length && !spaceBalances.length) {
    data.maxNumber = gradeMax;
  }

  // Validate challenges through post-validation pipeline
  const validTypes = ['build', 'missing-value', 'true-false', 'balance', 'rewrite', 'make-n'];

  const validatedChallenges: import("../../primitives/visual-primitives/math/EquationBuilder").EquationBuilderChallenge[] = [];

  for (const raw of (data.challenges || [])) {
    // Skip unknown types
    if (!validTypes.includes(raw.type)) {
      console.log(`[EquationBuilder] SKIP challenge with invalid type: "${raw.type}"`);
      continue;
    }

    const validated = validateChallenge(raw, data.maxNumber, config?.targetEvalMode, supportTier);
    // Item-space path: options are the space's wrong answers at the tier's count and spread.
    const item = (raw as { _item?: AddSub20Item })._item;
    if (validated && item) {
      if (validated.type === 'missing-value' && supportTier && pinnedEvalMode) {
        const shape = resolveProblemShape(pinnedEvalMode, supportTier);
        validated.options = optionsFor(getItemSpace('add-sub-20'), item, data.maxNumber, shape.optionCount ?? 4, shape.optionSpread);
      }
      validated.itemSpace = { space: 'add-sub-20', structure: item.structure, beta: item.beta };
    }
    const eq = (raw as { _eq?: Equivalence20Item })._eq;
    if (validated && eq) {
      if (validated.correctAnswer !== eq.answer) {
        console.log(`[EquationBuilder] REJECT balance — solved ${validated.correctAnswer}, space says ${eq.answer}`);
        continue;
      }
      validated.itemSpace = { space: 'equivalence-20', structure: eq.structure, beta: eq.beta };
    }
    if (validated) {
      validatedChallenges.push(validated);
    }
  }

  if (supportTier) {
    // Persist the tier so the live tutor matches the on-screen scaffold level
    // (keeps the tutor from leaking what a hard tier's instruction withheld).
    data.supportTier = supportTier;
    console.log(
      `[EquationBuilder] Support tier "${supportTier}" applied`
      + `${pinnedEvalMode ? ` (mode ${pinnedEvalMode})` : ' (multi-mode)'}`,
    );
  }

  // Use validated challenges or fallbacks
  if (validatedChallenges.length > 0) {
    data.challenges = validatedChallenges;
  } else {
    console.log(`[EquationBuilder] No valid challenges — using fallback`);
    data.challenges = getFallbackChallenges(config?.targetEvalMode, data.maxNumber, data.gradeBand);
  }

  // Defensive count clamp — even with an explicit count in the prompt, the model
  // occasionally over-shoots. Trim to instanceCount when over; if under, the
  // shorter list is accepted as-is.
  if (data.challenges.length > instanceCount) {
    data.challenges = data.challenges.slice(0, instanceCount);
  }

  // make-n is code-owned end to end: a pinned session is exactly `instanceCount` slots whatever the model returned,
  // and every slot (pinned or in a mix) gets its total, bank and instruction here.
  if (pinnedType === 'make-n') {
    data.challenges = Array.from({ length: instanceCount }, (_, i) => ({ id: `c${i + 1}`, type: 'make-n', instruction: '' }));
  }
  if ((data.challenges as Array<{ type: string }>).some(c => c.type === 'make-n')) {
    const named = namedBound([topic, ctx.scope?.intent, ctx.scope?.objectiveText]);
    // A bound the objective names wins over the band's default maxNumber (a cap below the lesson's intent is a bug).
    const ceiling = Math.min(20, Math.max(4, named?.bound ?? data.maxNumber));
    data.maxNumber = Math.max(data.maxNumber, ceiling);
    data.challenges = fillMakeN(data.challenges, { ceiling, named: named?.made ? Math.max(3, ceiling) : undefined,
      takeAway: data.gradeBand !== 'K', twoWays: supportTier !== 'easy' });
  }
  // Each item carries the tier: it sets when the rewrite model comes (the lever set's `support`).
  if (supportTier) data.challenges = (data.challenges as EquationBuilderData["challenges"]).map(c => ({ ...c, supportTier }));

  // Apply explicit config overrides
  if (config?.maxNumber !== undefined) {
    data.maxNumber = Math.min(config.maxNumber, gradeMax);
  }

  // Final summary log
  const typeBreakdown = (data.challenges as Array<{ type: string }>).map(c => c.type).join(', ');
  console.log(`[EquationBuilder] Final: ${data.challenges.length} challenge(s) → [${typeBreakdown}]`);

  return data;
};
