import { Type, Schema } from "../aiProvider/aiTypes";
import { sceneForTopic, thingsWord, TEN_FRAME_SCENES, type MathScene } from "./mathScenes";
import { TenFrameData, TenFrameChallenge } from "../../primitives/visual-primitives/math/TenFrame";
import { ai } from "../aiClient";
import type { GenerationContext } from "../generation/generationContext";
import { adaptationTaskFor, planAdaptation, plannedMode, stampAdaptation } from '../generation/adaptationStep';
import {
  eligibleTenFrameTeaching,
  selectSameFirstContrast,
  tenFrameTeachingFor,
  type TenFrameOperateMove,
} from "./tenFrameRemediation";
import {
  resolveEvalModes,
  constrainChallengeTypeEnum,
  buildModeConstraintSection,
  type ChallengeTypeDoc,
} from "../evalMode";
import { resolvePedagogicalScope, buildScopePromptSection } from "../scopeContext";
import { resolveTeenWindow, teenSweep, TEEN_MIN, TEEN_MAX } from "./teenWindow";
import { resolveObjectiveNumberWindow } from "../objectiveNumberWindow";
import { difficultyBand, getItemSpace, resolveItemSpace, tierPick } from "../itemSpace";
import type { AddSub20Item } from "../itemSpace/addSub20";
import { itemAsOperate, operateChallenge, pairTotals, pickOperate, type SpaceOperate } from "./tenFrameItemSpace";

export { pairTotals };

/**
 * Operate problems picked by code from add-sub-20 at the requested difficulty (tenFrameItemSpace.ts),
 * or empty: no tier, not the operate mode, no strand fits, or the band cannot fill a session in scope.
 */
async function operateFromItemSpace(opts: {
  difficulty?: string; topic: string; intent?: string; grade?: string; maxNumber: number; count: number;
  ops: { add: boolean; subtract: boolean };
}): Promise<SpaceOperate[]> {
  const band = difficultyBand(opts.difficulty);
  if (!band) return [];
  const space = await resolveItemSpace(
    `Lesson: ${opts.intent || opts.topic}. In this activity the learner adds or subtracts on a ten frame `
      + `with numbers up to ${opts.maxNumber}.`,
    opts.grade,
    ['add-sub-20'],
  );
  if (space !== 'add-sub-20') return [];
  const scope = (it: AddSub20Item) => itemAsOperate(it, opts.maxNumber, opts.ops) !== null;
  const ops = pickOperate({
    pick: tierPick(getItemSpace(space), (m) => console.log(`[TenFrame] Item space ${space}: ${m}`), scope),
    band, count: opts.count, maxNumber: opts.maxNumber, ops: opts.ops,
  });
  console.log(`[TenFrame] Item space ${space} operate band [${band.join(', ')}] within ${opts.maxNumber}: `
    + (ops.length ? ops.map((o) => `${o.itemSpace.structure}@${o.itemSpace.beta}`).join(' ') : 'no session fits; own path kept'));
  return ops;
}

// ---------------------------------------------------------------------------
// Per-mode instance counts — see PRD_WITHIN_MODE_INSTANCE_DENSITY.md §5a
// ---------------------------------------------------------------------------

type ChallengeType =
  | 'build'
  | 'subitize'
  | 'make_ten'
  | 'split'
  | 'build_teen'
  | 'decompose_teen'
  | 'build_pair'
  | 'add'
  | 'subtract';

/** The two K.NBT.1 modes, and the ONLY ones allowed a double frame at
 *  Kindergarten (contract R2 fork, 2026-09-08). A teen number cannot be shown
 *  as "a ten and some ones" on a frame that holds exactly ten, so these two
 *  are pinned to a DOUBLE frame at every band — the mirror image of the
 *  single-frame pins `make_ten` and `split` carry. */
const TEEN_TYPES: readonly ChallengeType[] = ['build_teen', 'decompose_teen'];

const DEFAULT_INSTANCE_COUNT = 7; // tier fallback (T1 — fast-tap K-1 number sense)
const MAX_INSTANCE_COUNT = 8;

const COUNT_BY_MODE: Record<ChallengeType, number> = {
  build: 7,        // T1 bump — fast-tap "place N counters"
  subitize: 7,     // T1 bump — flash & identify
  make_ten: 7,     // T1 bump — closest match to PRD "count_shown" (counters shown, find complement)
  split: 6,        // T1 — fast flip, but "a DIFFERENT way" needs room to run out
                   // of ways honestly: totals 2-5 offer 1-4 ordered pairs each,
                   // so six items across varied totals stays answerable.
  build_teen: 7,   // T1 — fast-tap, and 11-19 is nine distinct teen numbers, so
                   // a seven-item session is still all-distinct content.
  decompose_teen: 6, // T1 flip, but counting out ten from a scattered group is
                   // slower work than placing a few ones.
  build_pair: 6,   // open build: three totals, each made two different ways
  add: 5,          // hold at current (operate mode)
  subtract: 5,     // hold at current (operate mode)
};

function resolveCount(allowedTypes?: string[]): number {
  // Single-call generator: pick the count for the active eval mode's first allowed type.
  // When no eval mode is active (mixed-mode session), fall back to DEFAULT_INSTANCE_COUNT.
  if (allowedTypes && allowedTypes.length > 0) {
    const firstType = allowedTypes[0] as ChallengeType;
    const perMode = COUNT_BY_MODE[firstType];
    if (perMode != null) {
      return Math.max(1, Math.min(MAX_INSTANCE_COUNT, perMode));
    }
  }
  return Math.max(1, Math.min(MAX_INSTANCE_COUNT, DEFAULT_INSTANCE_COUNT));
}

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
  build: {
    promptDoc:
      `"build": Student places exactly N counters on the frame. targetCount = N. `
      + `Use warm language ("Put 5 counters on the frame!"). `
      + `Numbers 1-7 for K, 1-10 for grades 1-2. Full scaffolding — concrete manipulative.`,
    schemaDescription: "'build' (place counters)",
  },
  subitize: {
    promptDoc:
      `"subitize": Counters flash briefly, then hide; the student SAYS OUT LOUD how many they saw. `
      + `Set flashDuration: 1500-2000ms for K, 1000-1500ms for grades 1-2. `
      + `Numbers 1-5 for K, 1-10 for grades 1-2 — NEVER 0 (an empty frame has no sayable answer). `
      + `Vary arrangements for perceptual fluency.`,
    schemaDescription: "'subitize' (flash and identify count)",
  },
  make_ten: {
    promptDoc:
      `"make_ten": The frame shows some counters; the student supplies how many MORE fill it — `
      + `said out loud at grades 1-2, tapped onto the frame at Kindergarten. `
      + `For single frame: make 10. For double frame: make 20. `
      + `targetCount = number of counters ALREADY shown (at least 1, and strictly less than frame capacity). `
      + `Use varied starting counts (3-8 for single frame). Focus on number bonds to 10.`,
    schemaDescription: "'make_ten' (find complement to 10)",
  },
  split: {
    promptDoc:
      `"split": The frame opens with targetCount RED counters already on it; the student turns SOME of them `
      + `yellow, and where they put the line between the two colours is the decomposition (K.OA.3). `
      + `targetCount = the size of the WHOLE group to be split — at least 2 (a group of one cannot be split) `
      + `and no larger than the frame. K: 2-5 for "pairs to 5", up to 10 otherwise. `
      + `VARY targetCount ACROSS CHALLENGES, but REPEAT each total at least twice: a total asked once can only `
      + `ever show one way, and "decompose in more than one way" is the skill. A total of N has N-1 ways `
      + `(five has four: 1+4, 2+3, 3+2, 4+1), so never ask the same total more times than it has ways. `
      + `Good shape for a 6-item set: 3, 3, 4, 4, 5, 5. There is no addend/startCount field to set.`,
    schemaDescription: "'split' (partition a group into two colour groups)",
  },
  build_pair: {
    promptDoc:
      `"build_pair": OPEN BUILD. The frame starts EMPTY; the student makes the number with red AND yellow counters, `
      + `any pair, and presses "I'm done!" (K.OA.3: decompose numbers up to 10 into pairs in more than one way). `
      + `The app chooses every targetCount (a few totals, each made twice, a different way the second time); `
      + `write only the title, description, hint and narration, and never name a pair of numbers in any of them.`,
    schemaDescription: "'build_pair' (make a number from two colours, a different way each time)",
  },
  build_teen: {
    promptDoc:
      `"build_teen": A DOUBLE frame. The top frame arrives FULL — ten counters, a ten as one unit — `
      + `and the student places the remaining ones in the bottom frame. `
      + `targetCount = the TEEN NUMBER itself, 11-19 (never 10, never 20). `
      + `VARY targetCount across the set; nine teen numbers exist, so a set should not repeat one. `
      + `This is CCSS K.NBT.1 composition: 14 is ten and four more.`,
    schemaDescription: "'build_teen' (make a teen number beside a given ten)",
  },
  decompose_teen: {
    promptDoc:
      `"decompose_teen": A DOUBLE frame. A group of targetCount RED counters arrives SCATTERED across `
      + `both frames, and the student turns exactly TEN of them yellow to find the ten inside. `
      + `targetCount = the TEEN NUMBER itself, 11-19 (never 10, never 20). `
      + `VARY targetCount across the set. There is no addend or startCount field to set. `
      + `This is CCSS K.NBT.1 decomposition: 14 is ten and four more, with the ten FOUND rather than given.`,
    schemaDescription: "'decompose_teen' (find the ten inside a teen number)",
  },
  add: {
    promptDoc:
      `"add": The frame starts EMPTY — no counters are pre-placed; the student places both addends. `
      + `Provide addend1 and addend2 (both > 0) and set targetCount = addend1 + addend2 (the sum). `
      + `Use numbers that encourage the make-ten strategy (e.g., addend1=8, addend2=5; addend1=7, addend2=6).`,
    schemaDescription: "'add' (addition)",
  },
  subtract: {
    promptDoc:
      `"subtract": Student removes counters from a pre-filled frame. `
      + `MUST set startCount (counters shown initially) AND targetCount (counters remaining). `
      + `Example: startCount=7, targetCount=4 means "start with 7, take away 3, 4 remain". `
      + `startCount MUST be greater than targetCount.`,
    schemaDescription: "'subtract' (subtraction)",
  },
};

// ---------------------------------------------------------------------------
// Within-mode difficulty = structural SUPPORT tier (config.difficulty)
// ---------------------------------------------------------------------------
// The two-field contract: config.evalMode says WHICH skill (task identity,
// matched to the objective by the manifest); config.difficulty says how much
// on-frame SUPPORT the student gets while doing it ('easy' = max scaffolding,
// 'hard' = min). The tier is per-component — the manifest withdraws support
// across Introduce → Visualize → Apply, and personalization routes through this
// field. It NEVER changes the target numbers: the pedagogical scope owns those.
// See memory: structural-difficulty-not-numeric.

type SupportTier = 'easy' | 'medium' | 'hard';

const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/**
 * Read the manifest's support tier. The manifest schema enum-constrains
 * config.difficulty to exactly these values, so this is a STRICT lookup.
 * Unknown/absent → null (no tier applied; grade-band defaults stand).
 */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

interface SupportScaffold {
  /** Numeric count readout under the frame (build/make_ten/operate). */
  showCount: boolean;
  /** Equation display alongside the frame (operate modes). */
  showEquation: boolean;
  /** Subitize flash window (ms) — longer = more support. */
  flashDuration: number;
  /** Prompt guidance describing the scaffolding level at this tier. */
  promptLines: string[];
}

/**
 * Resolve the on-frame support structure for a tier on a pinned challenge type.
 * Support is withdrawn as the tier hardens; the per-mode lines reframe the SAME
 * task with less scaffolding — never a different task, never bigger numbers.
 */
function resolveSupportStructure(pinnedType: ChallengeType, tier: SupportTier): SupportScaffold {
  const flashDuration = tier === 'easy' ? 2000 : tier === 'medium' ? 1500 : 1000;
  const showCount = tier === 'easy';
  const showEquation = tier === 'easy';

  const promptLines: string[] = [
    `Support tier: ${tier.toUpperCase()} — this sets on-frame SCAFFOLDING only (${tier === 'easy' ? 'maximum support: the frame helps the student self-check' : tier === 'medium' ? 'moderate support: the student tracks the quantity themselves' : 'minimum support: the student works unaided and justifies their thinking'}). Keep every target number within the pedagogical scope above; a harder tier NEVER means bigger numbers.`,
  ];
  switch (pinnedType) {
    case 'subitize':
      promptLines.push(
        tier === 'easy'
          ? 'Arrange flashed counters in standard ten-frame order (fill row 1 left-to-right, then row 2) so the quantity is easy to recognize. Hints should name the quantity.'
          : tier === 'hard'
            ? 'Scatter flashed counters in irregular, non-standard positions; hints should prompt the student to break the count into parts (e.g. "a full row of 5 and 2 more").'
            : 'Use varied arrangements; hints should point to the row-of-5 anchor rather than naming the count.',
      );
      break;
    case 'build':
    case 'make_ten':
      promptLines.push(
        tier === 'easy'
          ? 'Keep the running count visible so the student can self-check while placing counters; narration names the target.'
          : tier === 'hard'
            ? 'Hide the running count; narration/hints should ask the student to explain or find more than one way to reach the target (e.g. two number bonds that make 10).'
            : 'Hide the running count; the student tracks the quantity themselves while applying the strategy.',
      );
      break;
    case 'split':
      // The tier lever here is the TOTAL'S BRANCHING FACTOR, not a readout: a
      // total of three has one way and asks for recognition, five has four and
      // asks the child to search. Numbers stay inside pedagogical scope either
      // way — a harder tier picks a richer total, never a bigger one.
      // Code sets the totals from the tier's window (pairTotals, after the content call); the prompt
      // line only tells the model its hints must not depend on them.
      promptLines.push('Totals are set by the app. Hints point to the two colours and a different way, never to a pair of numbers.');
      break;
    case 'build_teen':
      // The teen numbers themselves are code-owned (teenSweep covers the lesson's window, and a session
      // holds most of the nine), so the tier withdraws the running count only.
      promptLines.push(
        tier === 'easy'
          ? 'Keep the running count visible so the student can self-check.'
          : tier === 'hard'
            ? 'Hide the running count so the student must count on from ten unaided.'
            : 'Hide the running count; the student tracks the ones themselves.',
      );
      break;
    case 'decompose_teen':
      // The teen numbers are code-owned (teenSweep), and the hint and narration too, so no tier line
      // reaches the model: "favour 11, 12 at easy" was never applied (10-13 probe, same sweep at every tier).
      break;
    case 'build_pair':
      // The levers are bare at every tier (open build); the tier states only how much the hints may say.
      promptLines.push('Hints point to the two colours and to counting the whole, never to a pair of numbers.');
      break;
    case 'add':
    case 'subtract':
      promptLines.push(
        tier === 'easy'
          ? 'Show the equation alongside the frame to connect symbols to counters; narration walks the steps.'
          : tier === 'hard'
            ? 'Hide the equation; narration/hints should ask the student to justify the make-ten strategy or compare two ways to reach the answer.'
            : 'Hide the equation; the student works the operation from the frame alone.',
      );
      break;
  }
  return { showCount, showEquation, flashDuration, promptLines };
}

// ---------------------------------------------------------------------------
// Deterministic instruction synthesis (SP-17)
// ---------------------------------------------------------------------------
// The student-facing prompt is the one field whose numbers must match what the
// frame renders and the component scores. The component owns those numbers
// (targetCount, startCount, addends, frame capacity), so we synthesize the
// instruction from them rather than asking the LLM for a parallel text that can
// drift. Single source of truth → no consistency guard can ever false-negative.

function buildInstruction(ch: TenFrameChallenge, mode: 'single' | 'double', scene?: MathScene): string {
  const frameTarget = mode === 'double' ? 20 : 10;
  // The one-colour kinds say the scene's thing and place (`mathScenes.ts`); the ask the tutor speaks says the same.
  if (scene && ch.type === 'build') {
    return ch.pipStart != null
      ? `Pip tried to put ${ch.targetCount} ${thingsWord(scene, ch.targetCount)} ${scene.into}. Fix it!`
      : `Put ${ch.targetCount} ${thingsWord(scene, ch.targetCount)} ${scene.into}!`;
  }
  if (scene && ch.type === 'subitize') return `How many ${scene.many} did you see?`;
  if (scene && ch.type === 'make_ten') return `There are ${ch.targetCount} ${thingsWord(scene, ch.targetCount)} ${scene.into}. How many more make ${frameTarget}?`;
  switch (ch.type) {
    case 'build':
      return ch.pipStart != null
        ? `Pip tried to put ${ch.targetCount} counters on the ten frame. Fix it!`
        : `Put ${ch.targetCount} counters on the ten frame!`;
    case 'subitize':
      return 'How many counters did you see?';
    case 'make_ten':
      return `There are ${ch.targetCount} counters on the frame. How many more do you need to make ${frameTarget}?`;
    case 'split':
      return `Turn some of the ${ch.targetCount} counters yellow to make two groups!`;
    case 'build_teen':
      return `The top frame is full — that is 10. Make ${ch.targetCount}!`;
    case 'decompose_teen':
      return `Here are ${ch.targetCount} counters. Turn 10 of them yellow!`;
    case 'build_pair':
      return `Make ${ch.targetCount} with red and yellow counters!`;
    case 'add':
      return `Show ${ch.addend1} + ${ch.addend2} on the frame!`;
    case 'subtract': {
      const remove = (ch.startCount ?? ch.targetCount) - ch.targetCount;
      return `The frame starts with ${ch.startCount} counters. Take away ${remove}. How many are left?`;
    }
    default:
      return `Build ${ch.targetCount} on the ten frame!`;
  }
}

/**
 * Pip's tries: from the third build item on, every other build opens with Pip's wrong try on the frame, off by one or
 * two, and the child fixes it. The first builds stay the child's own, so checking comes after making.
 */
export function stampPipTries(challenges: TenFrameChallenge[], capacity: number): void {
  const OFFSETS = [-1, 2, 1, -2];
  let builds = 0, tries = 0;
  for (const ch of challenges) {
    if (ch.type !== 'build') continue;
    builds += 1;
    delete ch.pipStart;
    if (builds < 3 || builds % 2 === 0) continue;
    const off = OFFSETS[tries++ % OFFSETS.length];
    const fits = (n: number) => n >= 1 && n <= capacity && n !== ch.targetCount;
    const pip = [ch.targetCount + off, ch.targetCount - off, ch.targetCount + Math.sign(off), ch.targetCount - Math.sign(off)].find(fits);
    if (pip != null) ch.pipStart = pip;
  }
}

// ---------------------------------------------------------------------------
// Base schema (all challenge types)
// ---------------------------------------------------------------------------

function buildTenFrameSchema(count: number): Schema {
  return {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Title for the ten frame activity (e.g., 'Building Numbers to 10', 'Make Ten!')"
    },
    description: {
      type: Type.STRING,
      description: "Brief educational description of what students will learn"
    },
    mode: {
      type: Type.STRING,
      description: "Frame mode: 'single' for one 2x5 frame (numbers 0-10), 'double' for two frames (numbers 0-20)"
    },
    counters: {
      type: Type.OBJECT,
      properties: {
        count: {
          type: Type.NUMBER,
          description: "Initial number of counters to place (usually 0 for build challenges)"
        },
        color: {
          type: Type.STRING,
          description: "Counter color: 'red', 'yellow', 'blue', or 'green'"
        },
        positions: {
          type: Type.ARRAY,
          items: { type: Type.NUMBER },
          description: "Initial counter positions (0-9 for single, 0-19 for double). Usually empty array for build challenges."
        }
      },
      required: ["count", "color", "positions"]
    },
    twoColorMode: {
      type: Type.OBJECT,
      properties: {
        enabled: {
          type: Type.BOOLEAN,
          description: "Whether two-color decomposition is active"
        },
        color1Count: {
          type: Type.NUMBER,
          description: "Number of counters in color 1"
        },
        color2Count: {
          type: Type.NUMBER,
          description: "Number of counters in color 2"
        },
        color1: {
          type: Type.STRING,
          description: "First counter color"
        },
        color2: {
          type: Type.STRING,
          description: "Second counter color"
        }
      },
      required: ["enabled", "color1Count", "color2Count", "color1", "color2"]
    },
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique challenge ID (e.g., 'c1', 'c2')"
          },
          type: {
            type: Type.STRING,
            description: "Challenge type: 'build' (place counters), 'subitize' (flash and identify count), 'make_ten' (find complement to 10), 'split' (partition a group into two colour groups), 'build_teen' (make a teen number beside a given ten), 'decompose_teen' (find the ten inside a teen number), 'add' (addition), 'subtract' (subtraction)"
          },
          targetCount: {
            type: Type.NUMBER,
            description: "Target number for this challenge (0-10 for single, 0-20 for double). For 'split' this is the SIZE OF THE WHOLE GROUP to be partitioned (at least 2). For 'build_teen' and 'decompose_teen' this is the TEEN NUMBER itself, 11-19."
          },
          startCount: {
            type: Type.NUMBER,
            description: "For subtract challenges: how many counters are pre-filled on the frame before removal. E.g. startCount=7, targetCount=4 means 'start with 7, take away 3, 4 remain'."
          },
          addend1: {
            type: Type.NUMBER,
            description: "For 'add' challenges only: the first addend. Must be > 0 and addend1 + addend2 = targetCount (e.g., addend1=8, addend2=5, targetCount=13)."
          },
          addend2: {
            type: Type.NUMBER,
            description: "For 'add' challenges only: the second addend. Must be > 0 and addend1 + addend2 = targetCount."
          },
          flashDuration: {
            type: Type.NUMBER,
            description: "Duration in ms for subitize flash (e.g., 1500). Only used for subitize challenges."
          },
          hint: {
            type: Type.STRING,
            description: "Hint text shown after 2+ incorrect attempts"
          },
          narration: {
            type: Type.STRING,
            description: "AI narration for this challenge (used by the tutor to introduce the challenge)"
          }
        },
        required: ["id", "type", "targetCount", "hint", "narration"]
      },
      description: `Array of exactly ${count} progressive challenges`
    },
    showOptions: {
      type: Type.OBJECT,
      properties: {
        showCount: {
          type: Type.BOOLEAN,
          description: "Show counter count below the frame"
        },
        showEquation: {
          type: Type.BOOLEAN,
          description: "Show equation representation (for add/subtract)"
        },
        showEmptyCount: {
          type: Type.BOOLEAN,
          description: "Show the number of empty spaces"
        },
        allowFlip: {
          type: Type.BOOLEAN,
          description: "Allow flipping counter colors"
        }
      },
      required: ["showCount", "showEquation", "showEmptyCount", "allowFlip"]
    },
    gradeBand: {
      type: Type.STRING,
      description: "Grade band: 'K' for Kindergarten, '1-2' for Grades 1-2"
    }
  },
  required: ["title", "description", "mode", "counters", "challenges", "showOptions", "gradeBand"]
  };
}

// ---------------------------------------------------------------------------
// build_pair: the totals are CODE-OWNED (open build)
// ---------------------------------------------------------------------------

/** The bound the lesson names ("to 5", "within 10", "up to 7"), the same pattern the oracle checks. */
function namedCeiling(...texts: Array<string | undefined>): number | undefined {
  const bounds = texts.map(t => (t ?? '').match(/\b(?:to|within|up to)\s+(\d{1,3})\b/i)).filter(Boolean)
    .map(m => parseInt((m as RegExpMatchArray)[1], 10));
  return bounds.length ? Math.min(...bounds) : undefined;
}

// pairTotals (the build_pair and split totals) lives in tenFrameItemSpace.ts, with the tier windows.

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

type TenFrameConfig = {
  mode?: 'single' | 'double';
  gradeBand?: 'K' | '1-2';
  challengeTypes?: string[];
  counterColor?: string;
  twoColorEnabled?: boolean;
  /**
   * Eval mode that pins which challenge types to generate. Set by the MANIFEST
   * (curator matches the mode to the objective) and by the eval-test tester —
   * both write this single field. Resolved through the catalog constraint.
   */
  targetEvalMode?: string;
  /** Intent from the manifest item. */
  intent?: string;
  /** Learning objective this component serves (injected by flattenManifestToLayout). */
  objectiveText?: string;
  /**
   * Bloom's verb for the objective (injected by flattenManifestToLayout).
   * Scope context only — surfaced as the COGNITIVE LEVEL line in the prompt.
   * NOT the difficulty source: config.difficulty owns the support tier.
   */
  objectiveVerb?: string;
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * The second axis of the two-field contract: evalMode = which skill,
   * difficulty = how much on-frame scaffolding within it.
   */
  difficulty?: string;
};

export const generateTenFrame = async (ctx: GenerationContext): Promise<TenFrameData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const config: TenFrameConfig = { ...(ctx.raw as TenFrameConfig), intent: ctx.intent };
  // ── Resolve eval mode(s): single | curated blend | mixed ──
  // An explicit config.targetEvalMode (tester / curator) pins exactly that mode
  // with NO LLM call. Otherwise the generator resolves its OWN mode set from the
  // component intent via a flash-lite enum micro-call scoped to ten-frame's modes
  // (see resolveEvalModes). null = genuine mixed → schema left unconstrained.
  const resolution = await resolveEvalModes(
    'ten-frame',
    { targetEvalMode: config?.targetEvalMode, intent: config?.intent, objectiveText: config?.objectiveText },
    CHALLENGE_TYPE_DOCS,
  );
  const allowedTypes = resolution?.allowedTypes;

  // For config.challengeTypes without a resolved mode, use them as a hint.
  const effectiveChallengeTypes = allowedTypes ?? config?.challengeTypes;

  // ── Within-mode support tier (only meaningful within ONE pinned mode) ──
  // The eval mode owns WHAT skill; config.difficulty owns how much on-frame
  // scaffolding within it. A curated BLEND has no single tier surface, so the
  // tier scaffold applies only when exactly one mode is selected.
  const pinnedType = allowedTypes?.[0] as ChallengeType | undefined;
  const supportTier = normalizeSupportTier(config?.difficulty);
  const tierScaffold =
    resolution && resolution.modes.length === 1 && pinnedType && supportTier
      ? resolveSupportStructure(pinnedType, supportTier)
      : null;
  const tierSection = tierScaffold
    ? `\n## WITHIN-MODE SUPPORT TIER (scaffolding level — NOT number size)\n${tierScaffold.promptLines.map((l: string) => `- ${l}`).join('\n')}\n`
    : '';

  // ── Resolve per-mode instance count (PRD §5a) ──
  const count = resolveCount(allowedTypes);

  // ── Build mode-constrained schema ──
  // When mode(s) are resolved, the schema enum restricts challenge.type to the
  // union of the selected modes' types so the model *cannot* produce others.
  const baseSchema = buildTenFrameSchema(count);
  const activeSchema = resolution
    ? constrainChallengeTypeEnum(baseSchema, resolution.allowedTypes, CHALLENGE_TYPE_DOCS)
    : baseSchema;

  // ── Build prompt ──
  const challengeTypeSection = buildModeConstraintSection(resolution, CHALLENGE_TYPE_DOCS);

  // ── Pedagogical scope — binds output to the lesson objective (topic wins over grade band) ──
  const scope = resolvePedagogicalScope(topic, config, config?.intent);
  const scopeSection = buildScopePromptSection(scope);

  const prompt = `
Create an educational ten frame activity for teaching "${topic}" to ${gradeLevel} students.
${scopeSection}
CONTEXT:
- A ten frame is a 2×5 rectangular grid used to build number sense
- Students place counters (colored circles) on the grid to represent numbers
- Key skills: subitizing (instant recognition), composing/decomposing numbers, making 10
- The frame makes the relationship to 5 and 10 highly visible

${challengeTypeSection}
${tierSection}
${!resolution ? `
GUIDELINES FOR GRADE LEVELS:
- Kindergarten (gradeBand "K"):
  * Build challenges with numbers 1-10 (single frame)
  * Subitize flash with numbers 1-5 (short flash durations, 1500-2000ms)
  * Two-color decomposition (e.g., 3 red + 4 yellow = 7)
  * Focus on "how many?" and "how many more to make 5/10?"
  * Use single frame mode ONLY — unless generating build_teen or decompose_teen,
    which are Kindergarten place-value modes and require the double frame (11-19)
  * Simple, encouraging language ("Put 4 counters on the frame!")

- Grades 1-2 (gradeBand "1-2"):
  * Make-ten challenges (given some counters, find the complement to 10)
  * Addition using double frames (e.g., 8 + 5 = 13)
  * Subtraction with counters (start with N, remove some)
  * Subitize with larger numbers (up to 10), faster flash (1000-1500ms)
  * Can use double frame for numbers 11-20
  * Build on make-ten strategy for mental math
` : ''}

SUBTRACTION GUIDELINES (if generating subtract challenges):
- Always include startCount for subtract challenges (it controls how many counters appear)
- Use numbers within 10 for single frame (startCount ≤ 10)
- startCount MUST be greater than targetCount (the student removes startCount − targetCount counters)
- targetCount (how many are LEFT) must be at least 1 — a subtraction down to nothing has no sayable answer

SPOKEN-ANSWER WINDOW (this activity is answered OUT LOUD to a live tutor):
- Every answer the student says must be a whole number from 1 to 20. NEVER 0.
- subitize → the answer is targetCount. make_ten → the answer is (frame capacity − targetCount).
  add → the answer is addend1 + addend2. subtract → the answer is targetCount.
- 'build', 'split', 'build_teen' and 'decompose_teen' are answered WITH HANDS, not spoken,
  so this window does not bind them — but 'split' still needs targetCount >= 2 (a group of
  one has no two parts), and the teen types need targetCount in 11-19 on a DOUBLE frame.
- Any challenge whose answer would be 0 or above 20 is discarded before the student sees it,
  so choosing such numbers wastes the slot.

${(() => {
  const hints: string[] = [];
  if (config?.mode) hints.push(`- Frame mode: ${config.mode}`);
  if (config?.gradeBand) hints.push(`- Grade band: ${config.gradeBand}`);
  if (effectiveChallengeTypes) hints.push(`- Challenge types to include: ${effectiveChallengeTypes.join(', ')}`);
  if (config?.counterColor) hints.push(`- Counter color: ${config.counterColor}`);
  if (config?.twoColorEnabled) hints.push(`- Two-color decomposition: enabled`);
  return hints.length > 0 ? `CONFIGURATION HINTS:\n${hints.join('\n')}` : '';
})()}

IMPORTANT — NO INSTRUCTION TEXT:
Do NOT write any student-facing instruction text. The app generates the on-screen prompt
deterministically from the numeric fields (type, targetCount, startCount, addend1/addend2),
so the displayed problem always matches what the frame shows. Your job is to choose
pedagogically sound NUMBERS, not to phrase the question. Topic flavor lives in title/description.

REQUIREMENTS:
1. Generate exactly ${count} challenges that progress in difficulty
2. Start with easier challenges and build up
3. For 'add' challenges, provide addend1 and addend2 (both > 0) whose sum equals targetCount
4. Set initial counter count and positions to 0/empty for build challenges
5. For subitize challenges, use flashDuration between 1000-2000ms
6. For make_ten challenges, targetCount should be the number of counters ALREADY on the frame (must be less than frame capacity: <10 for single, <20 for double)
6b. For split challenges, targetCount is the SIZE OF THE WHOLE GROUP to partition (>= 2, <= frame capacity).
    Repeat each total at least twice across the set so a second, different way is actually asked for,
    and never ask a total more times than it has ways (a total of N has N-1 ways)
7. Include meaningful hints that guide without giving the answer
8. Include narration text the AI tutor can use to introduce each challenge
6c. For 'build_teen' and 'decompose_teen', targetCount is the TEEN NUMBER (11-19) and the
    frame mode is 'double'. Vary the teen number across the set — nine exist, so a set of
    six or seven should not repeat one.
9. For Kindergarten: stick to single frame, numbers 1-10, build and subitize only —
   EXCEPT 'build_teen' and 'decompose_teen', which are Kindergarten place-value modes
   (CCSS K.NBT.1) and always use the double frame with numbers 11-19
10. For Grades 1-2: can include make_ten, add, subtract, and double frame
11. Set showOptions appropriately:
    - showCount: true for build challenges; false for subitize and for add/subtract
      (there the running count equals the answer the student is about to say aloud)
    - showEmptyCount: false for make_ten (showing empty count leaks the complement answer)
    - showEquation: true for add/subtract (it shows the FACT, never the answer)

Return the complete ten frame configuration.
`;

  console.log(
    `[TenFrame] modes: ${resolution ? `${resolution.modes.map(m => m.evalMode).join('+')} (${resolution.source})` : 'mixed'} → types [${(allowedTypes ?? ['all']).join(', ')}]`,
  );

  // Saved observations reach only the shared applicability planner, never the generation prompt.
  // No observations or an ineligible task → no planner call.
  const adaptationMode = plannedMode(resolution);
  const adaptationTask = adaptationTaskFor(ctx, topic, { mode: adaptationMode, tier: supportTier ?? undefined });
  // ── Item space (operate only): with a tier, code picks every problem at the tier's difficulty. The
  // scope is a single frame (K, or a manifest override) at 10, else the objective's own number window,
  // else 20; additions unless the lesson names subtraction only, subtractions unless it names addition only.
  const isOperate = !!allowedTypes?.length && allowedTypes.every((t) => t === 'add' || t === 'subtract');
  const isKinder = ctx.grade === 'K' || gradeLevel.toLowerCase().includes('kinder');
  const opText = `${topic} ${config?.intent ?? ''} ${config?.objectiveText ?? ''}`.toLowerCase();
  const namesAdd = /\badd|\bsum|plus|join/.test(opText);
  const namesSub = /subtract|minus|take away|difference/.test(opText);
  const spaceMax = isOperate && difficultyBand(config?.difficulty)
    ? (config?.mode === 'single' || isKinder ? 10 : (await resolveObjectiveNumberWindow({
      topic, intent: config?.intent, gradeLevel, bandDefault: 20, ceiling: 20, logPrefix: 'TenFrame',
    }) ?? 20))
    : 0;
  const spaceOps = spaceMax
    ? await operateFromItemSpace({
      difficulty: config?.difficulty, topic, intent: config?.intent, grade: ctx.grade, maxNumber: spaceMax, count,
      ops: {
        add: allowedTypes!.includes('add') && (namesAdd || !namesSub),
        subtract: allowedTypes!.includes('subtract') && (namesSub || !namesAdd),
      },
    })
    : [];

  // On the item-space path code owns every number and string, so a failed content call ships the
  // space's problems instead of failing the lesson.
  const [result, move] = await Promise.all([
    ai.models.generateContent({
      model: "fast",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: activeSchema,
      },
    }).catch((err) => {
      if (!spaceOps.length) throw err;
      console.warn('[TenFrame] content call failed on the item-space path; code content used:', err);
      return null;
    }),
    planAdaptation<TenFrameOperateMove>(ctx, { task: adaptationTask, capability: tenFrameTeachingFor(adaptationMode), eligible: eligibleTenFrameTeaching }),
  ]);

  const data = result?.text ? JSON.parse(result.text)
    : spaceOps.length ? { title: 'Ten Frame Math', description: 'Add and subtract on the ten frame.', mode: 'double', challenges: [] }
      : null;

  if (!data) {
    throw new Error('No valid ten frame data returned from AI API');
  }

  // ── Structural validation (mode, gradeBand, counters) ──

  if (data.mode !== 'single' && data.mode !== 'double') {
    data.mode = 'single';
  }

  if (data.gradeBand !== 'K' && data.gradeBand !== '1-2') {
    data.gradeBand = gradeLevel.toLowerCase().includes('kinder') ? 'K' : '1-2';
  }

  // The two K.NBT.1 modes are the ONE exemption to R2's K single-frame pin, and
  // it is a fork rather than a widening: they are pinned to a DOUBLE frame at
  // every band, and every other mode still collapses to a single frame at K.
  const hasTeenTypes = !!resolution?.allowedTypes.some(
    (t) => (TEEN_TYPES as readonly string[]).includes(t),
  );
  if (hasTeenTypes) {
    data.mode = 'double';
  } else if (data.gradeBand === 'K' && data.mode === 'double') {
    data.mode = 'single';
  }

  // make_ten is pedagogically "complement to 10" — the catalog label/beta and the tutor
  // scaffold all assume a single 10-frame. Pin it to single frame here (and again after
  // config overrides). A double-frame "make 20" is a different skill → separate eval mode.
  const isMakeTenEvalMode =
    resolution?.allowedTypes.length === 1 && resolution.allowedTypes[0] === 'make_ten';
  if (isMakeTenEvalMode) {
    data.mode = 'single';
  }

  // split is a K decomposition skill on groups of 2-10 — a double frame adds
  // twenty empty boxes around a group of five and nothing else. Single, always.
  const isSplitEvalMode =
    resolution?.allowedTypes.length === 1
    && (resolution.allowedTypes[0] === 'split' || resolution.allowedTypes[0] === 'build_pair');
  if (isSplitEvalMode) {
    data.mode = 'single';
  }

  // Filter to valid challenge types (safety net — schema enum handles the eval mode case)
  const validTypes = ['build', 'subitize', 'make_ten', 'split', 'build_teen', 'decompose_teen', 'build_pair', 'add', 'subtract'];
  data.challenges = (data.challenges || []).filter(
    (c: { type: string }) => validTypes.includes(c.type)
  );

  // Clamp to the per-mode instance count (PRD §5a) — the model occasionally returns more.
  if (Array.isArray(data.challenges) && data.challenges.length > count) {
    data.challenges = data.challenges.slice(0, count);
  }

  // ── Item-space path: each operate challenge is a picked problem; the LLM's numbers are discarded.
  // A saved-observation adaptation rewrites operate items itself, so it keeps the own path. ──
  if (spaceOps.length && !move) {
    data.challenges = spaceOps.map((o, i) => operateChallenge(o, `c${i + 1}`));
    data.mode = spaceMax > 10 ? 'double' : 'single';
  }

  // ── split with a tier: the totals are code-owned (pairTotals over the tier's window), and so are the
  // hint and narration, which were written for the model's totals. The LLM gave 3,3,4,4,5,5 at easy
  // and medium alike (10-13 probe). ──
  if (pinnedType === 'split' && supportTier) {
    const splits = (data.challenges as TenFrameChallenge[]).filter((ch) => ch.type === 'split');
    const ceiling = namedCeiling(topic, config?.objectiveText, config?.intent) ?? 10;
    const totals = pairTotals(splits.length, ceiling, Math.random, supportTier);
    splits.forEach((ch, i) => {
      ch.targetCount = totals[i];
      ch.hint = 'Turn some yellow, but leave some red!';
      ch.narration = `Here is a group of ${totals[i]}. Let's break it into two groups.`;
    });
    console.log(`[TenFrame] split ${supportTier} totals (bound ${ceiling}): [${totals.join(', ')}]`);
  }

  // ── Domain-specific validation ──

  // Validate subtract challenges: ensure startCount is present and sensible
  for (const ch of data.challenges as Array<{ type: string; startCount?: number; targetCount: number; instruction: string }>) {
    if (ch.type === 'subtract') {
      const maxCount = data.mode === 'double' ? 20 : 10;
      if (ch.startCount == null || ch.startCount <= 0) {
        ch.startCount = Math.min(ch.targetCount + 2, maxCount);
      }
      if (ch.startCount <= ch.targetCount) {
        ch.startCount = Math.min(ch.targetCount + 1, maxCount);
      }
      if (ch.startCount > maxCount) ch.startCount = maxCount;
    }
  }

  // make_ten: keep targetCount within frame capacity so the pre-fill + complement are valid.
  for (const ch of data.challenges as TenFrameChallenge[]) {
    if (ch.type === 'make_ten') {
      const frameTarget = data.mode === 'double' ? 20 : 10;
      if (ch.targetCount < 0 || ch.targetCount >= frameTarget) {
        ch.targetCount = Math.max(1, frameTarget - 3);
      }
    }
  }

  // split: the total must be splittable and must fit the frame. A total of 0
  // or 1 has no two-part decomposition at all, so it is repaired to the
  // smallest one that does rather than dropped — unlike a spoken answer of
  // zero, there is nothing unsayable here, only an unaskable number.
  for (const ch of data.challenges as TenFrameChallenge[]) {
    if (ch.type === 'split') {
      const maxCount = data.mode === 'double' ? 20 : 10;
      if (!Number.isInteger(ch.targetCount) || ch.targetCount < 2) ch.targetCount = 3;
      if (ch.targetCount > maxCount) ch.targetCount = maxCount;
    }
  }

  // ── build_pair: every total is CODE-OWNED, and so are the hint and narration (a model line naming a pair
  // would answer the item). The bound is the one the lesson names, else the frame. ──
  {
    const pairChallenges = (data.challenges as TenFrameChallenge[]).filter((ch) => ch.type === 'build_pair');
    if (pairChallenges.length > 0) {
      const ceiling = namedCeiling(topic, config?.objectiveText, config?.intent) ?? 10;
      const totals = pairTotals(pairChallenges.length, ceiling, Math.random, supportTier ?? undefined);
      pairChallenges.forEach((ch, i) => {
        ch.targetCount = totals[i];
        ch.hint = 'Use red and yellow. Count all the counters on the frame.';
        ch.narration = 'Make the number with two colours, your own way.';
      });
      console.log(`[TenFrame] build_pair totals (bound ${ceiling}): [${totals.join(', ')}]`);
    }
  }

  // ── The teen numbers are CODE-OWNED ──────────────────────────────────────
  // Not repaired, not clamped: assigned. The first live draw against "Break
  // apart numbers 16-19" came back 13, 14, 14, 15, 15, 16 — one item of six
  // inside the window the objective names — which is the same defect the
  // atlas filed against `build`. The window comes from the lesson's own words
  // and the sweep covers it; the model keeps the hints, the narration and the
  // title. See `teenWindow.ts` for the reasoning and the standing ruling.
  {
    const teenChallenges = (data.challenges as TenFrameChallenge[])
      .filter((ch) => ch.type === 'build_teen' || ch.type === 'decompose_teen');
    if (teenChallenges.length > 0) {
      const window = await resolveTeenWindow(ctx.scope, gradeLevel);
      const sweep = teenSweep(window, teenChallenges.length);
      teenChallenges.forEach((ch, i) => {
        ch.targetCount = sweep[i];
        // THE HINT AND THE NARRATION ARE CODE-OWNED HERE TOO. A content check on
        // the second live draw caught both stating the ONES outright ("Add 1
        // more counter to the bottom row to make 11", "ten and two more makes
        // 12") — the answer, in model prose, on a mode whose whole point is
        // that the child works it out. The judged loop does not render or speak
        // either field today, which is precisely how a leak like this survives
        // until something starts rendering it. Same rule as `instruction`
        // (SP-17): the app owns every student-facing string on this mode.
        if (ch.type === 'build_teen') {
          ch.hint = 'The top frame is a whole ten. Count on from ten.';
          ch.narration = 'The top frame is full — that is one ten. Now make the number.';
        } else {
          ch.hint = 'Count them out one at a time and stop at ten.';
          ch.narration = 'Here is a mixed-up group. Find the ten hiding inside it.';
        }
      });
      console.log(
        `[TenFrame] Teen window ${window.start}-${window.end} from the lesson text `
        + `→ ${teenChallenges.length} item(s): [${sweep.join(', ')}]`,
      );
    }
  }

  // add: addends are the source of truth; derive targetCount from them. If the model
  // omitted or gave inconsistent addends, derive a make-ten-friendly split.
  for (const ch of data.challenges as TenFrameChallenge[]) {
    if (ch.type === 'add') {
      const maxCount = data.mode === 'double' ? 20 : 10;
      const a1 = typeof ch.addend1 === 'number' && ch.addend1 > 0 ? ch.addend1 : null;
      const a2 = typeof ch.addend2 === 'number' && ch.addend2 > 0 ? ch.addend2 : null;
      if (a1 != null && a2 != null && a1 + a2 <= maxCount) {
        ch.targetCount = a1 + a2;
      } else {
        const sum = Math.max(2, Math.min(ch.targetCount || 0, maxCount));
        const second = Math.max(1, Math.min(5, sum - 1));
        ch.addend2 = second;
        ch.addend1 = sum - second;
        ch.targetCount = sum;
      }
    }
  }

  // Ensure counter positions is an array
  if (!data.counters) {
    data.counters = { count: 0, color: 'red', positions: [] };
  }
  if (!Array.isArray(data.counters.positions)) {
    data.counters.positions = [];
  }

  // Apply explicit config overrides from manifest
  if (config) {
    if (config.mode !== undefined) data.mode = config.mode;
    if (config.gradeBand !== undefined) data.gradeBand = config.gradeBand;
    if (config.counterColor !== undefined) data.counters.color = config.counterColor;
  }

  // make_ten and split stay single-frame even if the manifest passed a
  // double-frame override; the teen modes stay DOUBLE for the mirror reason —
  // a single frame cannot hold a teen number at all, so a single-frame override
  // would silently drop every item in the session.
  if (isMakeTenEvalMode || isSplitEvalMode) data.mode = 'single';
  if (hasTeenTypes) data.mode = 'double';

  // ── The spoken-answer gate: KEEP OR DROP, never backfill ──────────────────
  // This activity is answered OUT LOUD to a live tutor, so an item whose answer
  // falls outside the benched `number_word_to_20` window cannot be asked at
  // all. ZERO is the live one: an empty frame is a legitimate subitize stimulus
  // and a subtraction can land on nothing, but "zero"/"none" is an unbenched
  // spoken answer (di-shapes rung 2 residual). A repaired placeholder would
  // become a spoken ask the tutor has to judge, so these DROP.
  //
  // The same predicate runs build-side in `tenFrameScript.itemFromChallenge` —
  // belt and suspenders on both sides of the wire. Runs after every config
  // override so it sees the frame capacity the child will actually get.
  {
    const capacity = data.mode === 'double' ? 20 : 10;
    const sayable = (n: unknown): n is number =>
      typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 20;

    const askable = (ch: TenFrameChallenge): boolean => {
      switch (ch.type) {
        case 'build':
          // Gestural: the target is the QUESTION, the placement is the answer.
          return Number.isInteger(ch.targetCount) && ch.targetCount >= 1 && ch.targetCount <= capacity;
        case 'subitize':
          return sayable(ch.targetCount) && ch.targetCount <= capacity;
        case 'make_ten':
          return Number.isInteger(ch.targetCount)
            && ch.targetCount >= 1
            && ch.targetCount < capacity
            && sayable(capacity - ch.targetCount);
        case 'split':
        case 'build_pair':
          // Gestural, and the total is PUBLIC (the ask states it), so the
          // spoken bench does not bind. Two is the floor: a group of one has
          // no two-part decomposition and the item would have no right answer.
          return Number.isInteger(ch.targetCount)
            && ch.targetCount >= 2
            && ch.targetCount <= capacity;
        case 'build_teen':
        case 'decompose_teen':
          // Gestural; both the teen number and the ten are PUBLIC. The binding
          // constraint is the FRAME: a teen number on a single frame has no
          // ten-and-some-ones picture to make, so those items drop here rather
          // than shipping as a truncated build. The same predicate runs
          // build-side in `tenFrameScript.itemFromChallenge`.
          return Number.isInteger(ch.targetCount)
            && ch.targetCount >= TEEN_MIN
            && ch.targetCount <= TEEN_MAX
            && ch.targetCount <= capacity;
        case 'add':
          return sayable(ch.addend1) && sayable(ch.addend2)
            && sayable((ch.addend1 ?? 0) + (ch.addend2 ?? 0))
            && (ch.addend1 ?? 0) + (ch.addend2 ?? 0) <= capacity;
        case 'subtract':
          return sayable(ch.startCount) && (ch.startCount ?? 0) <= capacity
            && sayable(ch.targetCount) && ch.targetCount < (ch.startCount ?? 0);
        default:
          return false;
      }
    };

    const before = (data.challenges as TenFrameChallenge[]).length;
    data.challenges = (data.challenges as TenFrameChallenge[]).filter(askable);
    const dropped = before - data.challenges.length;
    if (dropped > 0) {
      console.log(`[TenFrame] Dropped ${dropped}/${before} challenge(s) outside the spoken-answer window (1-20, never 0)`);
    }
  }

  // ── Fallback if empty ──
  if (data.challenges.length === 0) {
    const fallbackType = resolution?.allowedTypes[0] ?? 'build';
    // instruction is synthesized below — these objects only carry the numeric
    // fields, and every one of them clears the spoken-answer gate above.
    const fallbacks: Record<string, Omit<TenFrameChallenge, 'id' | 'instruction'>> = {
      build: { type: 'build', targetCount: 5, hint: 'Fill up one whole row!', narration: "Let's start by building the number 5 on the ten frame." },
      subitize: { type: 'subitize', targetCount: 4, hint: 'Think about how many fit in one row.', narration: "Watch carefully — how many counters flash on the frame?", flashDuration: 1500 },
      make_ten: { type: 'make_ten', targetCount: 6, hint: 'Count the empty spaces!', narration: "Some counters are already here. How many more do we need?" },
      split: { type: 'split', targetCount: 5, hint: 'Turn some yellow — but leave some red!', narration: "Here is a group of five. Let's break it into two groups." },
      build_teen: { type: 'build_teen', targetCount: 14, hint: 'The top frame is a ten. Count on from ten!', narration: "The top frame is full — that is ten. Let's make a teen number." },
      build_pair: { type: 'build_pair', targetCount: 5, hint: 'Use red and yellow. Count all the counters on the frame.', narration: 'Make the number with two colours, your own way.' },
      decompose_teen: { type: 'decompose_teen', targetCount: 14, hint: 'Count them out one at a time and stop at ten!', narration: "Here is a mixed-up group. Let's find the ten hiding inside it." },
      add: { type: 'add', targetCount: 7, addend1: 3, addend2: 4, hint: 'Place 3, then add 4 more.', narration: "Let's add these numbers using the ten frame." },
      subtract: { type: 'subtract', targetCount: 5, startCount: 8, hint: 'Tap counters to take them off!', narration: "Let's practice taking away." },
    };
    console.log(`[TenFrame] No valid challenges — using ${fallbackType} fallback`);
    // split is the one mode whose skill a SINGLE item cannot assess: "decompose
    // in more than one way" needs a second ask on the same total, and the
    // component's distinctness rule only has something to compare against from
    // item two onward. So its fallback is a pair, not a singleton.
    data.challenges = fallbackType === 'split' || fallbackType === 'build_pair'
      ? [
          { id: 'c1', ...fallbacks[fallbackType] },
          { id: 'c2', ...fallbacks[fallbackType] },
        ] as TenFrameChallenge[]
      : [{ id: 'c1', ...fallbacks[fallbackType] ?? fallbacks.build }];
  }

  // ── Saved-observation adaptation ──
  // After every gate, override and fallback, before the support tier and the instruction text. The selector
  // reads the final frame and returns the baseline unless every item is still an operate item.
  if (move) {
    const baseline = data.challenges as TenFrameChallenge[];
    const selected = selectSameFirstContrast(baseline, move, data.mode === 'double' ? 20 : 10);
    // The model's hint and narration were written for the old numbers; the app owns them on a rewritten item.
    data.challenges = selected.challenges.map((ch, i) => (ch === baseline[i] ? ch : {
      ...ch,
      hint: ch.type === 'add' ? 'Put the first group on the frame, then add the second group.' : 'Take the counters off one at a time.',
      narration: ch.type === 'add' ? "Let's add on the ten frame." : "Let's take some away on the ten frame.",
    }));
    data.learningAdaptation = stampAdaptation(move, selected);
    console.log(`[TenFrame] Adaptation ${move}: ${selected.status}, ${selected.count} item(s) in the contrast`);
  }

  // Final summary log
  const typeBreakdown = (data.challenges as Array<{ type: string }>).map((c: { type: string }) => c.type).join(', ');
  console.log(`[TenFrame] Final: ${data.challenges.length} challenge(s) → [${typeBreakdown}]`);

  // ── Apply the support-tier structure deterministically (code owns the SUPPORT
  // structure; the LLM only chose numbers). Withdraws scaffolds as the tier
  // hardens — never alters the target numbers. ──
  if (tierScaffold && pinnedType) {
    if (!data.showOptions) {
      data.showOptions = { showCount: true, showEquation: false, showEmptyCount: false, allowFlip: false };
    }
    // The count readout is the child's own trace of what they placed, so it is
    // a tier lever on build and make_ten only. Subitize is flashed, so its
    // count display stays off regardless of tier — and on add/subtract the
    // readout EQUALS the sum or difference the child is about to say aloud,
    // which makes it an answer leak in the judged loop rather than a scaffold.
    if (pinnedType === 'build' || pinnedType === 'make_ten' || pinnedType === 'build_teen') {
      // build_teen's readout is the TOTAL on the frames, which the ask states
      // aloud — the child's own trace toward a public target, exactly as on
      // build. decompose_teen is excluded for split's reason: its honest
      // readout would be the yellow count, which is what is being asked for.
      data.showOptions.showCount = tierScaffold.showCount;
    } else {
      data.showOptions.showCount = false;
    }
    if (pinnedType === 'add' || pinnedType === 'subtract') {
      data.showOptions.showEquation = tierScaffold.showEquation;
    }
    // make_ten: showing empty spaces leaks the complement — force off at every tier.
    if (pinnedType === 'make_ten') {
      data.showOptions.showEmptyCount = false;
    }
    // subitize: flash window is the support lever.
    if (pinnedType === 'subitize') {
      for (const ch of data.challenges as TenFrameChallenge[]) {
        if (ch.type === 'subitize') ch.flashDuration = tierScaffold.flashDuration;
      }
    }
    console.log(`[TenFrame] Support tier "${supportTier}" on mode "${pinnedType}" → showCount=${data.showOptions.showCount}, showEquation=${data.showOptions.showEquation}, flash=${tierScaffold.flashDuration}`);
  }

  // ── The scene and Pip's tries (USER 2026-12-27: elevate the old number tools) ──
  // Code picks both. A scene gives the count a reason (eggs in the egg box) and changes only words and pictures;
  // Pip's try turns a later build into checking and fixing someone else's count. Neither touches a target number.
  const scene = sceneForTopic(TEN_FRAME_SCENES, `${topic} ${config?.objectiveText ?? ''}`, data.gradeBand ?? '');
  data.scene = scene.id;
  stampPipTries(data.challenges as TenFrameChallenge[], data.mode === 'double' ? 20 : 10);
  // "How did you know?" after some solved items (`withHowSteps`): the learner says the way, the tutor names it.
  data.askHow = true;

  // Synthesize every instruction from the now-final numeric fields. Runs last so it
  // reflects the settled frame mode — the on-screen prompt can never contradict the frame.
  for (const ch of data.challenges as TenFrameChallenge[]) {
    ch.instruction = buildInstruction(ch, data.mode, ch.type === 'split' || ch.type === 'build_pair' || ch.type === 'decompose_teen' ? undefined : scene);
    // The tier on each item: when a model lever comes (`TEN_FRAME_LEVERS.support`); absent, the lever set reads medium.
    if (supportTier) ch.supportTier = supportTier;
  }

  return data;
};
