import { Type, Schema } from "../aiProvider/aiTypes";
import { AdditionSubtractionSceneData, AddSubChallenge } from "../../primitives/visual-primitives/math/AdditionSubtractionScene";
import { ai } from "../geminiClient";
import type { GenerationContext } from "../generation/generationContext";
import {
  resolveEvalModeConstraint,
  constrainChallengeTypeEnum,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode";
// The judged-loop build gate, IMPORTED — never re-implemented here. Both sides
// of the wire must agree on what an askable story is, and hand-synced copies
// drift: letter-spotter shipped two definitions of a sayable sentence (90 vs
// 100 chars) that disagreed live. This is the same function the component runs.
import {
  itemFromChallenge,
  SPOKEN_ANSWER_MAX,
  type AddSubBand,
} from "../../primitives/visual-primitives/math/additionSubtractionSceneScript";
import { resolveObjectiveNumberWindow } from "../objectiveNumberWindow";
import { difficultyBand, getItemSpace, resolveItemSpace, tierPick } from "../itemSpace";
import {
  applySpaceStory, givenCounts, itemAsStory, pickSpaceStories, sceneSpaceSupported,
  type SceneMode, type SceneStory, type SceneStoryType, type SpaceStory,
} from "./addSubSceneItemSpace";

// ---------------------------------------------------------------------------
// Valid object types — must match OBJECT_EMOJI in AdditionSubtractionScene.tsx
// ---------------------------------------------------------------------------

/** The story-object vocabulary, schema-enforced. EXPORTED so the judged pack's
 *  singular map can be asserted exhaustive over it: an object added here must
 *  gain a singular form, or a scene of one says "Yes! One bunnies." */
export const VALID_OBJECT_TYPES = [
  'ducks', 'frogs', 'apples', 'birds', 'fish',
  'butterflies', 'dogs', 'cats', 'stars', 'flowers',
  'cookies', 'cupcakes', 'rockets', 'bunnies',
];

/** Scene-appropriate defaults when Gemini produces an invalid objectType */
const SCENE_DEFAULT_OBJECTS: Record<string, string> = {
  pond: 'ducks',
  farm: 'dogs',
  playground: 'cats',
  space: 'rockets',
  kitchen: 'cookies',
  garden: 'flowers',
};

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  'act-out': {
    promptDoc:
      `"act-out": Student ACTS OUT the story by manipulating the scene objects — at `
      + `Kindergarten they TAP to bring more objects in (addition) or tap objects to `
      + `send them away (subtraction); the scene is judged by the resulting count. `
      + `Best for beginners — concrete manipulative interaction. `
      + `Story should clearly describe objects joining or leaving. `
      + `Use warm language that matches TAPPING ("Tap to send the 2 frogs away!", `
      + `"Tap to bring 2 more ducks in!") — never say "drag".`,
    schemaDescription: "'act-out' (tap to add/remove objects and act out the story)",
  },
  'build-equation': {
    promptDoc:
      `"build-equation": Student constructs the matching equation from number/symbol tiles after seeing the story. `
      + `Requires understanding the relationship between story action and mathematical notation. `
      + `Story shows the action, student builds e.g. "3 + 2 = 5" from tiles.`,
    schemaDescription: "'build-equation' (construct equation from tiles)",
  },
  'solve-story': {
    promptDoc:
      `"solve-story": Student reads/hears the story and provides the missing number. `
      + `The unknownPosition field controls which part is hidden (result, change, or start). `
      + `For K: mostly unknownPosition='result'. For Grade 1: vary all three positions.`,
    schemaDescription: "'solve-story' (read story, find missing number)",
  },
  'create-story': {
    promptDoc:
      `"create-story": Given an equation, student matches or creates a story that fits. `
      + `Advanced challenge — requires reverse reasoning from symbols to context. `
      + `Provide the equation; the student must produce a matching story scenario.`,
    schemaDescription: "'create-story' (write story for given equation)",
  },
};

// ---------------------------------------------------------------------------
// Within-mode difficulty (config.difficulty) — TWO axes off one enum.
//
// targetEvalMode = WHICH skill; difficulty = how hard WITHIN it. config.difficulty
// drives two dials at once:
//
//   AXIS 1 — scaffolding withdrawal ("how much help?", resolveSupportStructure):
//     act-out        → scene count-aids (grouped reveal + ordinal tap-badges)
//     build-equation → equation-tray distractors (exact → +distractors → full)
//     solve-story    → carries no scaffold of its own (its lever is structural below)
//     create-story   → open-ended; no support surface, no tier
//
//   AXIS 2 — problem STRUCTURE ("how hard a problem, structurally?",
//   resolveProblemShape): a genuinely harder problem SHAPE per tier, magnitude
//   held inside maxNumber, never crossing into another challenge type. Because
//   every problem here is a natural-language STORY, the structural fields are
//   coupled to the prose — so the lever is enforced by CONSTRAINING THE SCHEMA
//   ENUM per tier (the LLM then authors a fully self-consistent story+counts),
//   not by rewriting the narrative in post-process (brittle, desyncs the answer).
//     build-equation → storyType: join/separate → part-whole → compare
//                      (the story→equation mapping gets structurally harder)
//     solve-story    → unknownPosition: result(forward) → change → start(inverse)
//                      (inverse-reasoning depth — the answer IS the hidden slot)
//     act-out        → none: its interaction is "count the objects on screen",
//                      which has no clean in-mode structural lever (compare can't
//                      render — the scene shows one group, not a difference). It
//                      legitimately supports only AXIS 1.
//     create-story   → none.
// ---------------------------------------------------------------------------

type ChallengeType = 'act-out' | 'build-equation' | 'solve-story' | 'create-story';
type ChallengeStoryType = 'join' | 'separate' | 'compare' | 'part-whole';
type UnknownPosition = 'result' | 'change' | 'start';

/**
 * Guardrail shared by BOTH axes of config.difficulty (replaces the old
 * "numbers never change" line, which became a half-truth once AXIS 2 started
 * selecting harder story SHAPES). Structure changes (which story situation, which
 * quantity is unknown); magnitude does NOT.
 */
const TIER_GUARDRAIL =
  'This tier sets how much on-screen scaffolding the student gets AND the problem '
  + 'STRUCTURE (which story situation — join/separate vs part-whole vs compare — and '
  + 'which quantity is unknown). It must NEVER change the size of any number: keep every '
  + 'startCount / changeCount / resultCount within maxNumber exactly as you otherwise '
  + 'would. Harder means a harder SHAPE, never bigger numbers.';

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; grade-band defaults stand). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

interface SupportScaffold {
  /** act-out: tapping an object stamps its running ordinal count. */
  showCountBadges: boolean;
  /** act-out: change group animates in separately so the join is visible. */
  groupedReveal: boolean;
  /** build-equation: how many candidate number tiles the tray offers. */
  tilePalette: 'exact' | 'plus-distractors' | 'full';
  promptLines: string[];
}

/**
 * The easy→hard support gradient, per pinned mode. Returns null for create-story
 * (open-ended — no scaffold to withdraw). NEVER references number size.
 */
function resolveSupportStructure(pinnedType: ChallengeType, tier: SupportTier): SupportScaffold | null {
  if (pinnedType === 'create-story') return null;

  const lead = `SUPPORT TIER = "${tier}". ${TIER_GUARDRAIL}`;

  if (pinnedType === 'act-out') {
    const showCountBadges = tier !== 'hard';
    const groupedReveal = tier === 'easy';
    const lines = [lead];
    if (tier === 'easy') {
      lines.push('Scene aids ON (applied automatically): objects arrive in two groups so the join/separation is visible, and tapping numbers each object as it is counted. Write clear join/separate stories.');
    } else if (tier === 'medium') {
      lines.push('Scene aids PARTIAL (applied automatically): objects appear together, but tapping still numbers them as the student counts.');
    } else {
      lines.push('Scene aids WITHDRAWN (applied automatically): objects appear together with no counting numbers — the student must segment and count unaided.');
    }
    return { showCountBadges, groupedReveal, tilePalette: 'full', promptLines: lines };
  }

  if (pinnedType === 'build-equation') {
    const tilePalette: SupportScaffold['tilePalette'] =
      tier === 'easy' ? 'exact' : tier === 'medium' ? 'plus-distractors' : 'full';
    const lines = [lead];
    if (tier === 'easy') {
      lines.push('Equation tray restricted (applied automatically) to ONLY each story\'s three numbers plus operators — the student just arranges them. Keep every story a clear three-number relationship.');
    } else if (tier === 'medium') {
      lines.push('Equation tray adds a few distractor numbers (applied automatically) the student must reject.');
    } else {
      lines.push('Equation tray shows the full number range (applied automatically) — the student must pick the right numbers from many.');
    }
    return { showCountBadges: true, groupedReveal: true, tilePalette, promptLines: lines };
  }

  // solve-story has no scaffolding lever of its own — its difficulty is the
  // STRUCTURAL unknownPosition ladder (AXIS 2 / resolveProblemShape), enforced by
  // the schema enum so the LLM authors a story-consistent unknown. AXIS 1 only
  // carries the shared guardrail here.
  return { showCountBadges: true, groupedReveal: true, tilePalette: 'full', promptLines: [lead] };
}

/**
 * Build the restricted tile list for a build-equation challenge. Returns the
 * sorted number strings to offer (operators are appended by the component), or
 * undefined for the full palette. Deterministic — never changes the equation.
 */
function buildAllowedTiles(
  challenge: { startCount: number; changeCount: number; resultCount: number },
  palette: SupportScaffold['tilePalette'],
  maxNumber: number,
): string[] | undefined {
  if (palette === 'full') return undefined;
  const needed = Array.from(new Set([challenge.startCount, challenge.changeCount, challenge.resultCount]))
    .filter((n) => n >= 0 && n <= maxNumber);
  if (palette === 'exact') {
    return needed.sort((a, b) => a - b).map(String);
  }
  // plus-distractors: add up to 3 deterministic in-range numbers not already needed
  const set = new Set(needed);
  const distractors: number[] = [];
  for (let n = 0; n <= maxNumber && distractors.length < 3; n++) {
    if (!set.has(n)) distractors.push(n);
  }
  return Array.from(new Set([...needed, ...distractors])).sort((a, b) => a - b).map(String);
}

// ---------------------------------------------------------------------------
// AXIS 2 — structural problem difficulty (config.difficulty, second dial).
//
// A genuinely harder problem SHAPE per tier, magnitude held inside maxNumber and
// never crossing into another challenge type. The lever per pinned mode follows
// the CGI problem-type ladder (well-grounded in early-math research):
//   build-equation → storyType:        join/separate → part-whole → compare
//   solve-story    → unknownPosition:  result(forward) → change → start(inverse)
// act-out & create-story have no clean in-mode structural lever (AXIS-1 only).
//
// Because every problem here is a natural-language STORY, the structural fields
// are coupled to the prose. Rather than rewrite the narrative in post-process
// (brittle — it desyncs the story from the answer), we CONSTRAIN THE RESPONSE
// SCHEMA ENUM to the tier's target (see constrainStructuralEnums): the LLM then
// authors a fully self-consistent story + counts + fields for the forced shape.
// Constraints flow through the schema, not prompt prose. The component recomputes
// the answer from the (LLM-authored, now-constrained) counts/unknownPosition, so
// nothing is leaked and nothing can desync.
//
// In-mode FLOOR: easy keeps the simplest in-scope shape (result / join·separate)
// and never drops to a different challenge type. MAGNITUDE CAP: every count stays
// ≤ maxNumber (owned by the scope, untouched here).
// ---------------------------------------------------------------------------

interface ProblemShape {
  /** build-equation: storyType enum the schema is constrained to this tier. */
  allowedStoryTypes?: ChallengeStoryType[];
  /** solve-story: unknownPosition enum the schema is constrained to this tier. */
  allowedUnknownPositions?: UnknownPosition[];
  /** Prompt lines describing the structural intent (the schema enforces it). */
  promptLines: string[];
}

/**
 * Resolve the in-mode structural lever for a tier. Returns null for modes with no
 * clean structural lever (act-out, create-story) — those ride AXIS 1 only.
 */
function resolveProblemShape(pinnedType: ChallengeType, tier: SupportTier): ProblemShape | null {
  if (pinnedType === 'build-equation') {
    const allowedStoryTypes: ChallengeStoryType[] =
      tier === 'easy' ? ['join', 'separate']
      : tier === 'medium' ? ['part-whole']
      : ['compare'];
    const line =
      tier === 'easy'
        ? 'PROBLEM STRUCTURE: write JOIN or SEPARATE stories (a direct add-to / take-away action). The equation maps straight from the visible action — the easiest story→equation translation.'
        : tier === 'medium'
          ? 'PROBLEM STRUCTURE: write PART-WHOLE stories where BOTH parts are given and the student finds the WHOLE (e.g. "3 cats inside and 2 outside — how many in all/altogether?"). startCount and changeCount are the two parts; resultCount is the whole they combine to. Do NOT write MISSING-ADDEND stories (total given, one part given, "how many are LEFT / the REST / how many MORE came") — those put the whole in the wrong slot and break the equation.'
          : 'PROBLEM STRUCTURE: write COMPARE stories ("how many MORE / FEWER?", e.g. "4 red flowers and 2 blue — how many more red?"). The student must translate comparison language into a subtraction equation — the hardest mapping.';
    // build-equation is intrinsically a FORWARD task: the student builds the full
    // "start OP change = result" sentence, so the computed RESULT is always the
    // answer. Pinning unknownPosition='result' on the schema enum forces the LLM to
    // author story counts where startCount/changeCount are the givens and resultCount
    // is what's computed — which disambiguates part-whole away from missing-addend
    // (the medium-tier desync) by construction, not by post-process re-assembly.
    return { allowedStoryTypes, allowedUnknownPositions: ['result'], promptLines: [line] };
  }

  if (pinnedType === 'solve-story') {
    const allowedUnknownPositions: UnknownPosition[] =
      tier === 'easy' ? ['result']
      : tier === 'medium' ? ['change']
      : ['start'];
    const line =
      tier === 'easy'
        ? 'PROBLEM STRUCTURE: hide the RESULT (forward operation) — phrase every story to ask "how many now / how many left?". The student computes the outcome directly.'
        : tier === 'medium'
          ? 'PROBLEM STRUCTURE: hide the CHANGE — phrase every story to ask "how many came / went away?". The student works backward from the start and the result (an inverse step).'
          : 'PROBLEM STRUCTURE: hide the START — phrase every story to ask "how many were there before?". Full inverse reasoning from the change and the result — the hardest unknown position.';
    return { allowedUnknownPositions, promptLines: [line] };
  }

  // act-out (counting interaction — no clean structural lever) / create-story
  return null;
}

/**
 * Combined within-mode tier prompt block: AXIS 1 scaffolding tone
 * (resolveSupportStructure) PLUS AXIS 2 problem STRUCTURE (resolveProblemShape).
 * One section so the LLM sees both dials of config.difficulty together — though
 * the structural lever is ultimately ENFORCED on the schema enum, not left to the
 * LLM. Returns '' when neither axis applies (create-story / no tier).
 */
function buildTierPromptSection(pinnedType: ChallengeType, tier: SupportTier): string {
  const lines = [
    ...(resolveSupportStructure(pinnedType, tier)?.promptLines ?? []),
    ...(resolveProblemShape(pinnedType, tier)?.promptLines ?? []),
  ];
  if (lines.length === 0) return '';
  return `\n## WITHIN-MODE DIFFICULTY "${tier}" (scaffolding + problem STRUCTURE — NOT bigger numbers)\n${lines.map((l) => `- ${l}`).join('\n')}\n`;
}

/**
 * Constrain the response-schema enums to the tier's structural target, so the LLM
 * authors a story whose storyType / unknownPosition is guaranteed in-band — the
 * narrative, counts, and fields stay mutually consistent by construction (no
 * post-process narrative rewriting). Deep-clones the schema; never mutates input.
 * When unknownPosition is constrained it is also made REQUIRED so the LLM always
 * commits to the (story-consistent) hidden slot.
 */
function constrainStructuralEnums(schema: Schema, shape: ProblemShape): Schema {
  const cloned: Schema = JSON.parse(JSON.stringify(schema));
  const items = (cloned.properties?.challenges as Schema | undefined)?.items as Schema | undefined;
  const props = items?.properties as Record<string, Schema> | undefined;
  if (!items || !props) return cloned;

  if (shape.allowedStoryTypes && props.storyType) {
    props.storyType.enum = [...shape.allowedStoryTypes];
    props.storyType.description =
      `Story situation — CONSTRAINED to this difficulty tier: ${shape.allowedStoryTypes.join(', ')}. `
      + `The storyText, counts, and operation MUST match this situation.`;
  }
  if (shape.allowedUnknownPositions && props.unknownPosition) {
    props.unknownPosition.enum = [...shape.allowedUnknownPositions];
    props.unknownPosition.description =
      `Which quantity is unknown — CONSTRAINED to this difficulty tier: ${shape.allowedUnknownPositions.join(', ')}. `
      + `Phrase the story so its question targets exactly this hidden value.`;
    const req = (items.required ?? []) as string[];
    if (!req.includes('unknownPosition')) items.required = [...req, 'unknownPosition'];
  }
  return cloned;
}

// ---------------------------------------------------------------------------
// Base schema (all challenge types)
// ---------------------------------------------------------------------------

const additionSubtractionSceneSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Title for the activity (e.g., 'Farm Addition Stories', 'Pond Subtraction Fun')"
    },
    description: {
      type: Type.STRING,
      description: "Brief educational description of what students will learn"
    },
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Unique challenge ID (e.g., 'ch1', 'ch2')"
          },
          type: {
            type: Type.STRING,
            enum: ["act-out", "build-equation", "solve-story", "create-story"],
            description: "Challenge type: 'act-out' (tap objects in the scene to act the story out), 'build-equation' (construct the equation from tiles), 'solve-story' (read story and find the answer), 'create-story' (given equation, write a story)"
          },
          instruction: {
            type: Type.STRING,
            description: "Student-facing instruction, warm and encouraging"
          },
          storyText: {
            type: Type.STRING,
            description: "What HAPPENS in the story, and nothing else — the tutor reads this aloud and then asks its own question (e.g., '3 ducks are swimming. 2 more ducks join them.'). Do NOT include a question. Do NOT state the number the child must find. Do NOT begin a sentence with 'Yes'."
          },
          scene: {
            type: Type.STRING,
            enum: ["pond", "farm", "playground", "space", "kitchen", "garden"],
            description: "Scene theme for visual background"
          },
          objectType: {
            type: Type.STRING,
            enum: VALID_OBJECT_TYPES,
            description: "Type of objects in the story — MUST be one of the valid types"
          },
          operation: {
            type: Type.STRING,
            enum: ["addition", "subtraction"],
            description: "Whether this challenge involves addition or subtraction"
          },
          storyType: {
            type: Type.STRING,
            enum: ["join", "separate", "compare", "part-whole"],
            description: "Story situation type: 'join' (adding to), 'separate' (taking away), 'compare' (how many more/fewer), 'part-whole' (parts make a whole)"
          },
          startCount: {
            type: Type.INTEGER,
            description: "Starting number of objects"
          },
          changeCount: {
            type: Type.INTEGER,
            description: "Number of objects added or removed"
          },
          resultCount: {
            type: Type.INTEGER,
            description: "Final count after the operation"
          },
          equation: {
            type: Type.STRING,
            description: "The equation string (e.g., '3 + 2 = 5', '7 - 3 = 4')"
          },
          unknownPosition: {
            type: Type.STRING,
            enum: ["result", "change", "start"],
            description: "Which part of the equation is unknown for the student to solve. Optional — defaults to 'result'."
          }
        },
        required: [
          "id", "type", "instruction", "storyText", "scene", "objectType",
          "operation", "storyType", "startCount", "changeCount", "resultCount", "equation"
        ]
      },
      description: "Array of 6-8 progressive challenges"
    },
    maxNumber: {
      type: Type.INTEGER,
      description: "Maximum number used in any challenge (5 for K, 10 for Grade 1)"
    },
    showTenFrame: {
      type: Type.BOOLEAN,
      description: "Whether to show a ten-frame alongside the scene for counting support"
    },
    showEquationBar: {
      type: Type.BOOLEAN,
      description: "Whether to show the equation bar with draggable tiles"
    },
    gradeBand: {
      type: Type.STRING,
      enum: ["K", "1"],
      description: "Grade band: 'K' for Kindergarten, '1' for Grade 1"
    }
  },
  required: ["title", "challenges", "maxNumber", "showTenFrame", "showEquationBar", "gradeBand"]
};

// ---------------------------------------------------------------------------
// Number-window resolver — the objective's own arithmetic scope
// ---------------------------------------------------------------------------
//
// `maxNumber` used to come from the grade band alone (K 5, G1 10), so a K
// objective that says "make 10" or "add within 10" got a scene that could not
// reach 10 — the cap silently rewrote the lesson into a different one. A cap
// below what the objective asks for is a bug ([[trust-intent-over-hardcoded-caps]]).
//
// The resolver itself is SHARED (`service/objectiveNumberWindow.ts`), which is
// where the design notes live. strategy-picker carried the identical K=5 policy;
// a hand-copied second micro-LLM call would have been a second definition of the
// same rule, free to drift from this one.
//
// SPOKEN_ANSWER_MAX is the ceiling THIS scene passes, and it is a real one: the
// judged pack benched `number_word_to_20`, so a scene that could produce 24 has
// no benched response class for the child to answer in.

/** The number ceiling a grade gets by DEFAULT, when the lesson names no scope of
 *  its own. Not a ceiling on the lesson — an explicit objective scope raises it. */
function gradeMaxNumber(gradeLevel: string): number {
  return gradeLevel.toLowerCase().includes('kinder') ? 5 : 10;
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

type AdditionSubtractionSceneConfig = {
  maxNumber?: number;
  gradeBand?: string;
  challengeTypes?: string[];
  operations?: string[];
  storyTypes?: string[];
  /** Target eval mode from the IRT calibration system. Constrains which challenge types to generate. */
  targetEvalMode?: string;
  /**
   * Per-component difficulty tier from the manifest ('easy' | 'medium' | 'hard').
   * Second field of the two-field contract: targetEvalMode = which skill,
   * difficulty = how hard within it. Drives TWO axes: AXIS 1 = on-screen
   * scaffolding (how much help), AXIS 2 = problem STRUCTURE (storyType /
   * unknownPosition ladder). NEVER changes the size of any number.
   */
  difficulty?: string;
  /**
   * Per-component intent the manifest assigned to THIS scene (e.g. "Take away
   * within 5", "Make 5 by joining two groups"). `topic` is the broad lesson;
   * `intent` is the specific objective this primitive must serve. Shapes the
   * story focus + scope (the grade stays the ceiling). Never names an answer.
   */
  intent?: string;
};

/**
 * Act-out instructions are CODE-OWNED at every band, hoisted so the DI gate's
 * own fallback path gets them too. Left to the LLM this field writes
 * manipulation language for every band ("tap 2 frogs to send them away") —
 * which was TRUE at K and a lie at Grade 1, where the child tapped frogs that
 * never moved (contract R3, changelog item 12d).
 *
 * Under the judged loop it is no longer spoken (the cue is) and no longer
 * printed (the component shows the story only), so it now serves readers of the
 * generated payload — the tester, the oracle, a lesson preview. Keeping it
 * band-accurate costs one function and stops the payload describing an
 * interaction the band does not implement.
 */
const applyCodeOwnedInstructions = (challenges: AddSubChallenge[], gradeBand: string): void => {
  for (const challenge of challenges) {
    if (challenge.type !== 'act-out') continue;
    if (challenge.operation === 'subtraction') {
      challenge.instruction = gradeBand === 'K'
        ? `Tap ${challenge.changeCount} ${challenge.objectType} to send them away!`
        : `Tap ${challenge.changeCount} ${challenge.objectType} to send them away, then say how many are left.`;
    } else {
      challenge.instruction = gradeBand === 'K'
        ? `Tap to bring ${challenge.changeCount} more ${challenge.objectType} in!`
        : `Count all the ${challenge.objectType} and say how many there are now.`;
    }
  }
};

/**
 * Last-resort content, hoisted so the DI build gate can fall back to it too —
 * the gate runs LAST (after the tier axes have set `unknownPosition`, which is
 * what the leak check is relative to), and a set it empties needs the same
 * escape hatch as an empty model response.
 *
 * Every one of these passes `itemFromChallenge`, which is asserted in the
 * di-script suite: a fallback that the judged loop would drop is a fallback
 * that ships a lesson with no items.
 */
export const fallbackFor = (type: string): AddSubChallenge => {
  const fallbacks: Record<string, AddSubChallenge> = {
    'act-out': {
      id: 'ch1',
      type: 'act-out',
      instruction: 'Watch the story and bring the ducks into the pond!',
      storyText: '2 ducks are swimming in the pond. 1 more duck joins them.',
      scene: 'pond',
      objectType: 'ducks',
      operation: 'addition',
      storyType: 'join',
      startCount: 2,
      changeCount: 1,
      resultCount: 3,
      equation: '2 + 1 = 3',
    },
    'build-equation': {
      id: 'ch1',
      type: 'build-equation',
      instruction: 'Build the equation that matches the story!',
      storyText: '4 apples are on the table. 2 more apples are placed on the table.',
      scene: 'kitchen',
      objectType: 'apples',
      operation: 'addition',
      storyType: 'join',
      startCount: 4,
      changeCount: 2,
      resultCount: 6,
      equation: '4 + 2 = 6',
    },
    'solve-story': {
      id: 'ch1',
      type: 'solve-story',
      instruction: 'Listen to the story and find the missing number!',
      storyText: '5 flowers are in the garden. 2 flowers are picked.',
      scene: 'garden',
      objectType: 'flowers',
      operation: 'subtraction',
      storyType: 'separate',
      startCount: 5,
      changeCount: 2,
      resultCount: 3,
      equation: '5 - 2 = 3',
      unknownPosition: 'result',
    },
    'create-story': {
      id: 'ch1',
      type: 'create-story',
      instruction: 'Can you make the story that matches this number sentence?',
      storyText: '',
      scene: 'farm',
      // Was 'chickens' — which is not in VALID_OBJECT_TYPES, so the scene drew
      // ⭐ for it. Harmless while nobody said the word; under the judged loop
      // the tutor SPEAKS it ("make that story with the chickens") over a
      // picture of stars. Writing the spoken ask is what found it.
      objectType: 'birds',
      operation: 'addition',
      storyType: 'join',
      startCount: 3,
      changeCount: 2,
      resultCount: 5,
      equation: '3 + 2 = 5',
    },
  };
  return fallbacks[type] ?? fallbacks['act-out'];
};

/**
 * Problems picked by code from an item space (addSubSceneItemSpace.ts), or empty: no strand fits, or
 * the space cannot fill a session within this lesson's maxNumber. Solve-story, act-out and
 * build-equation pick at the tier's difficulty and need a tier; create-story has no tier and takes
 * varied equations from the whole space.
 */
async function storiesFromItemSpace(
  config: AdditionSubtractionSceneConfig | undefined,
  grade: string | undefined,
  topic: string,
  maxNumber: number,
  mode: SceneMode,
  storyTypes?: readonly SceneStoryType[],
): Promise<SpaceStory[]> {
  const band: [number, number] | null = mode === 'create-story' ? [-10, 10] : difficultyBand(config?.difficulty);
  if (!band) return [];
  // The mode fixes the task; the lesson sets its scope.
  const task = mode === 'solve-story' ? 'Solve one-step add or subtract story problems'
    : mode === 'act-out' ? 'Act out one-step add or subtract stories and say how many there are at the end'
      : mode === 'build-equation' ? 'Write the addition or subtraction equation for a one-step story'
        : 'Build a scene for an addition or subtraction equation';
  const space = await resolveItemSpace(`${task} with numbers up to ${maxNumber} (lesson: ${config?.intent || topic})`, grade, ['add-sub-20']);
  if (!space || !sceneSpaceSupported(space)) return [];
  const log = (msg: string) => console.log(`[AdditionSubtractionScene] Item space ${space}: ${msg}`);
  // The scope (mode + maxNumber, not the tier's story situation) decides whether tiers use their bands.
  const scope = (it: unknown) => itemAsStory(space, it, maxNumber, mode) !== null;
  const stories = pickSpaceStories({
    space, pick: tierPick(getItemSpace(space), log, scope), band, count: SPACE_STORY_COUNT, maxNumber, mode, storyTypes,
  });
  console.log(`[AdditionSubtractionScene] Item space ${space} ${mode} band [${band.map((b) => b.toFixed(1)).join(', ')}] within ${maxNumber}: `
    + (stories.length ? `${stories.length} stories` : 'no session fits; own path kept'));
  return stories;
}

const SPACE_STORY_COUNT = 6;

export const generateAdditionSubtractionScene = async (ctx: GenerationContext): Promise<AdditionSubtractionSceneData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const config: AdditionSubtractionSceneConfig = { ...(ctx.raw as AdditionSubtractionSceneConfig), intent: ctx.intent };
  const intent0 = config?.intent?.trim();
  // ── Resolve eval mode from the catalog (single source of truth) ──
  const evalConstraint = resolveEvalModeConstraint(
    'addition-subtraction-scene',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );

  const effectiveChallengeTypes = evalConstraint?.allowedTypes ?? config?.challengeTypes;

  // ── Resolve within-mode support tier (only when exactly ONE mode is pinned) ──
  const pinnedType = (evalConstraint && evalConstraint.allowedTypes.length === 1
    ? evalConstraint.allowedTypes[0]
    : undefined) as ChallengeType | undefined;
  const supportTier = normalizeSupportTier(config?.difficulty);
  const tierScaffold = pinnedType && supportTier
    ? resolveSupportStructure(pinnedType, supportTier)
    : null;
  // AXIS 2: the structural problem shape for this pinned mode + tier (null for
  // act-out/create-story or no tier). Enforced via the schema enum below.
  // (problemShape / tierSection are resolved below, once the item-space path is known.)

  // ── Resolve the topic/intent number window onto the maxNumber config axis ──
  // The manifest never pins an arithmetic scope (config.maxNumber is the explicit
  // override), so infer it from the lesson's OWN topic + intent. Gated on that
  // override being absent; null on failure / general practice / a scope equal to
  // the band default → the band default stands, byte-identical to before.
  const resolvedMaxNumber = config?.maxNumber === undefined
    ? await resolveObjectiveNumberWindow({
        topic,
        intent: intent0,
        gradeLevel,
        bandDefault: gradeMaxNumber(gradeLevel),
        ceiling: SPOKEN_ANSWER_MAX,
        logPrefix: 'AdditionSubtractionScene',
      })
    : null;
  if (resolvedMaxNumber !== null) {
    console.log(
      `[AdditionSubtractionScene] topic-resolved number window: maxNumber=${resolvedMaxNumber} `
      + `(band default ${gradeMaxNumber(gradeLevel)}; topic="${topic}", intent="${intent0 ?? ''}")`,
    );
  }
  /** What this lesson's numbers may reach: the explicit override, else the
   *  objective's own scope, else the grade band's default. */
  const effectiveMaxNumber = config?.maxNumber ?? resolvedMaxNumber ?? gradeMaxNumber(gradeLevel);

  // ── Item space: code picks every challenge's numbers (solve-story: and the hidden slot) ──
  // On solve-story the space owns the problem's shape at every tier, so the unknownPosition ladder
  // (resolveProblemShape) does not run. Build-equation keeps its story-situation ladder (the space does
  // not model story-to-symbol translation) and picks items whose operation fits it. Act-out keeps its
  // scaffolding tier. Create-story has no tier; it takes varied equations.
  const baseShape = pinnedType && supportTier ? resolveProblemShape(pinnedType, supportTier) : null;
  const spaceStories = pinnedType
    ? await storiesFromItemSpace(config, ctx.grade, topic, effectiveMaxNumber, pinnedType,
      pinnedType === 'build-equation' ? baseShape?.allowedStoryTypes : undefined)
    : [];
  const spaceOwnsShape = spaceStories.length > 0 && pinnedType === 'solve-story';
  const problemShape = spaceOwnsShape ? null : baseShape;
  const tierSection = pinnedType && supportTier && !spaceOwnsShape
    ? buildTierPromptSection(pinnedType, supportTier)
    : '';
  const describeStory = (st: SceneStory): string => {
    if (st.storyType === 'part-whole') return `PART-WHOLE: a group of ${st.startCount} and a group of ${st.changeCount}`;
    if (st.storyType === 'compare') return `COMPARE: a group of ${st.startCount} and a group of ${st.changeCount} (how many more)`;
    return `${st.operation === 'addition' ? 'objects JOIN' : 'objects GO AWAY'}; `
      + `startCount ${st.unknownPosition === 'start' ? '(hidden)' : st.startCount}, changeCount ${st.unknownPosition === 'change' ? '(hidden)' : st.changeCount}, `
      + `resultCount ${st.unknownPosition === 'result' ? '(hidden)' : st.resultCount}`;
  };
  const spaceSection = spaceStories.length ? `
## THE PROBLEMS (fixed by code — write exactly ${spaceStories.length} ${pinnedType} challenges, in this order)
${spaceStories.map(({ story: st }, i) => `- ch${i + 1}: ${describeStory(st)}. The story states ONLY ${givenCounts(st).join(' and ')}`
    + `${st.unknownPosition === 'result' ? '' : ' (say "some" for the hidden number)'}.`).join('\n')}
Use these counts exactly; vary the scene and objects.
` : '';

  // ── Build mode-constrained schema (eval mode → then AXIS-2 structural enum) ──
  let activeSchema = evalConstraint
    ? constrainChallengeTypeEnum(additionSubtractionSceneSchema, evalConstraint.allowedTypes, CHALLENGE_TYPE_DOCS)
    : additionSubtractionSceneSchema;
  if (problemShape) {
    activeSchema = constrainStructuralEnums(activeSchema, problemShape);
  }

  // ── Build prompt ──
  const challengeTypeSection = buildChallengeTypePromptSection(evalConstraint, CHALLENGE_TYPE_DOCS);

  const intent = intent0;

  const prompt = `
Create an educational addition and subtraction story activity for teaching "${topic}" to ${gradeLevel} students.
${intent ? `
FOCUS FOR THIS ACTIVITY: the broad lesson is "${topic}", but THIS scene was specifically assigned to target: "${intent}". Make every challenge serve that focus (its operation, story situation, and what is asked). Every count stays within maxNumber = ${effectiveMaxNumber}, which is the scope THIS topic and focus imply. Do NOT restate or reveal any answer in the story; the focus describes the OBJECTIVE, not the solution.
` : ''}
CONTEXT:
- This is an animated story scene where objects join, leave, or are compared
- Students interact with concrete objects to build understanding of addition and subtraction
- The bridge from manipulatives to equations — stories make math meaningful
- Each challenge has a themed scene (pond, farm, playground, space, kitchen, garden)

${challengeTypeSection}
${tierSection}${spaceSection}
${!evalConstraint ? `
THIS ACTIVITY'S NUMBER SCOPE: maxNumber = ${effectiveMaxNumber}. Every startCount,
changeCount and resultCount stays within it. This is the lesson's OWN scope — where
it sits above the usual range for ${gradeLevel}, the objective asked for it, so use
the full range rather than shrinking back to the grade's usual numbers.

GUIDELINES FOR GRADE LEVELS (everything EXCEPT the number range, which is fixed above):
- Kindergarten (gradeBand "K"):
  * Focus on act-out and solve-story challenge types
  * Primarily join and separate story types
  * Simple, warm language with familiar objects (ducks, apples, bunnies)
  * Ten-frame support for counting
  * unknownPosition should usually be 'result'

- Grade 1 (gradeBand "1"):
  * All four challenge types: act-out, build-equation, solve-story, create-story
  * All story types: join, separate, compare, part-whole
  * Vary unknownPosition: result, change, and occasionally start
  * More complex stories with multiple steps
  * Equation bar for building number sentences
` : ''}

STORY TYPES:
- "join": Objects are added together (e.g., "3 ducks are swimming. 2 more join them.")
- "separate": Objects are removed (e.g., "5 apples on the table. 2 are eaten.")
- "compare": Two groups compared (e.g., "4 red flowers and 2 blue flowers. How many more red?")
- "part-whole": Parts make a whole (e.g., "There are 3 cats inside and 2 outside. How many total?")

${(() => {
  const hints: string[] = [];
  hints.push(`- Max number: ${effectiveMaxNumber}`);
  if (config?.gradeBand) hints.push(`- Grade band: ${config.gradeBand}`);
  if (effectiveChallengeTypes) hints.push(`- Challenge types to include: ${effectiveChallengeTypes.join(', ')}`);
  if (config?.operations) hints.push(`- Operations to include: ${config.operations.join(', ')}`);
  if (config?.storyTypes) hints.push(`- Story types to include: ${config.storyTypes.join(', ')}`);
  return hints.length > 0 ? `CONFIGURATION HINTS:\n${hints.join('\n')}` : '';
})()}

THE STORY IS READ ALOUD BY A LIVE TUTOR TO A CHILD WHO CANNOT READ. Three rules
follow from that, and a story breaking any of them is DROPPED, not repaired:
A. storyText describes ONLY WHAT HAPPENS. Do NOT put the question in it — the
   tutor asks the question itself, worded for the exact number this challenge
   hides. A story that asks its own question can ask for the wrong thing.
   WRITE: "2 ducks are swimming in the pond. 1 more duck joins them."
   NOT:   "…How many ducks are there now?"
B. NEVER STATE THE NUMBER THE CHILD MUST FIND. Say the two numbers the story
   gives; never the one it asks for. If unknownPosition is "change" or "start",
   that hidden number must not appear in storyText at all — as a numeral or as
   a word. WRITE (start unknown): "Some frogs were on the log. 2 hopped away.
   Now there are 3." NOT: "5 frogs were on the log…"
C. NEVER begin a sentence with the word "Yes". The tutor's spoken verdicts start
   with it, so a story sentence that opens that way is read back as a judgment
   and the lesson advances on nothing.

REQUIREMENTS:
1. Generate 6-8 challenges that progress in difficulty (a few extra: stories
   that break the rules above are dropped rather than fixed, and a lesson must
   not be starved by the gate)
2. Use appropriate story contexts (join, separate, compare, part-whole)
3. Keep all numbers within maxNumber (${effectiveMaxNumber} for this activity) and return that value as maxNumber
4. Create engaging, relatable story texts that match the scene theme
5. CRITICAL: Equation strings MUST be mathematically accurate (e.g., "3 + 2 = 5", "7 - 3 = 4")
6. CRITICAL: resultCount must equal startCount + changeCount for addition, startCount - changeCount for subtraction
7. Generate unique IDs for each challenge (e.g., 'ch1', 'ch2', etc.)
8. objectType MUST be from this set: ${VALID_OBJECT_TYPES.join(', ')}. Match to scene (ducks for pond, rockets for space, cookies for kitchen, flowers for garden, etc.)
9. Progress from easier to harder
10. Use warm, child-friendly instruction text
11. Mix addition and subtraction operations across challenges
12. Set showTenFrame to true for K, false for Grade 1 unless numbers > 5 (the frame is code-corrected above 10, where it has no cells to mirror the count)
13. Set showEquationBar to true when build-equation challenges are included

Return the complete addition/subtraction scene configuration.
`;

  logEvalModeResolution('AdditionSubtractionScene', config?.targetEvalMode, evalConstraint);

  const result = await ai.models.generateContent({
    model: "gemini-flash-lite-latest",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: activeSchema,
    },
  });

  const data = result.text ? JSON.parse(result.text) : null;

  if (!data) {
    throw new Error('No valid addition/subtraction scene data returned from Gemini API');
  }

  // ── Structural validation ──

  if (data.gradeBand !== 'K' && data.gradeBand !== '1') {
    data.gradeBand = gradeLevel.toLowerCase().includes('kinder') ? 'K' : '1';
  }

  // maxNumber is the CONFIG AXIS, not a band constant: explicit override → the
  // objective's own resolved scope → the band default. The LLM's own value is only
  // honoured when it sits inside that ceiling; a stray above it is clamped, and the
  // per-challenge count clamps below run off this same number.
  if (!data.maxNumber || data.maxNumber < 1 || data.maxNumber > effectiveMaxNumber) {
    data.maxNumber = effectiveMaxNumber;
  }

  if (typeof data.showTenFrame !== 'boolean') {
    data.showTenFrame = data.gradeBand === 'K';
  }
  // The ten frame MIRRORS THE ON-SCREEN COUNT (R8) and it has ten cells. Above a
  // ceiling of 10 it cannot do that — a scene of 14 in a ten-cell frame is a wrong
  // picture, not a partial one — so the aid is withdrawn rather than shown lying.
  if (data.maxNumber > 10) {
    data.showTenFrame = false;
  }
  if (typeof data.showEquationBar !== 'boolean') {
    data.showEquationBar = true;
  }
  // Support-tier scene levers default to full scaffolding (current behavior);
  // a pinned-mode tier may withdraw them at the end of the generator.
  if (typeof data.showCountBadges !== 'boolean') {
    data.showCountBadges = true;
  }
  if (typeof data.groupedReveal !== 'boolean') {
    data.groupedReveal = true;
  }

  // Valid enums
  const validChallengeTypes = ['act-out', 'build-equation', 'solve-story', 'create-story'];
  const validScenes = ['pond', 'farm', 'playground', 'space', 'kitchen', 'garden'];
  const validOperations = ['addition', 'subtraction'];
  const validStoryTypes = ['join', 'separate', 'compare', 'part-whole'];
  const validUnknownPositions = ['result', 'change', 'start'];

  // Filter to valid challenge types (safety net — schema enum handles the eval mode case)
  data.challenges = (data.challenges || []).filter(
    (c: { type: string }) => validChallengeTypes.includes(c.type)
  );

  // Per-challenge validation
  for (const challenge of data.challenges) {
    if (!validScenes.includes(challenge.scene)) {
      challenge.scene = 'farm';
    }

    if (!validOperations.includes(challenge.operation)) {
      challenge.operation = 'addition';
    }

    if (!validStoryTypes.includes(challenge.storyType)) {
      challenge.storyType = challenge.operation === 'addition' ? 'join' : 'separate';
    }

    // AS-2: Derive operation from storyType — join→addition, separate→subtraction
    // compare & part-whole can be either, so leave as-is
    if (challenge.storyType === 'join') {
      challenge.operation = 'addition';
    } else if (challenge.storyType === 'separate') {
      challenge.operation = 'subtraction';
    }

    // AS-1: Clamp objectType to valid emoji set
    if (!VALID_OBJECT_TYPES.includes(challenge.objectType)) {
      challenge.objectType = SCENE_DEFAULT_OBJECTS[challenge.scene] || 'stars';
    }

    if (challenge.unknownPosition && !validUnknownPositions.includes(challenge.unknownPosition)) {
      challenge.unknownPosition = 'result';
    }

    // Ensure counts are non-negative integers
    challenge.startCount = Math.max(0, Math.round(challenge.startCount || 0));
    challenge.changeCount = Math.max(0, Math.round(challenge.changeCount || 0));
    challenge.resultCount = Math.max(0, Math.round(challenge.resultCount || 0));

    // Clamp to maxNumber
    if (challenge.startCount > data.maxNumber) challenge.startCount = data.maxNumber;
    if (challenge.changeCount > data.maxNumber) challenge.changeCount = data.maxNumber;
    if (challenge.resultCount > data.maxNumber) challenge.resultCount = data.maxNumber;

    // Fix resultCount to match operation
    if (challenge.operation === 'addition') {
      challenge.resultCount = challenge.startCount + challenge.changeCount;
    } else {
      if (challenge.startCount < challenge.changeCount) {
        const tmp = challenge.startCount;
        challenge.startCount = challenge.changeCount;
        challenge.changeCount = tmp;
      }
      challenge.resultCount = challenge.startCount - challenge.changeCount;
    }

    // Rebuild equation string to ensure accuracy
    if (challenge.operation === 'addition') {
      challenge.equation = `${challenge.startCount} + ${challenge.changeCount} = ${challenge.resultCount}`;
    } else {
      challenge.equation = `${challenge.startCount} - ${challenge.changeCount} = ${challenge.resultCount}`;
    }

    // Ensure id exists
    if (!challenge.id) {
      challenge.id = `ch${data.challenges.indexOf(challenge) + 1}`;
    }
  }

  // ── Fallback if empty ──
  if (data.challenges.length === 0) {
    const fallbackType = evalConstraint?.allowedTypes[0] ?? 'act-out';
    console.log(`[AdditionSubtractionScene] No valid challenges — using ${fallbackType} fallback`);
    data.challenges = [fallbackFor(fallbackType)];
  }

  // Final summary log
  const typeBreakdown = (data.challenges as Array<{ type: string }>).map((c: { type: string }) => c.type).join(', ');
  console.log(`[AdditionSubtractionScene] Final: ${data.challenges.length} challenge(s) → [${typeBreakdown}]`);

  // Apply explicit config overrides
  if (config) {
    if (config.gradeBand === 'K' || config.gradeBand === '1') {
      data.gradeBand = config.gradeBand;
    }
    if (config.maxNumber !== undefined) {
      data.maxNumber = config.maxNumber;
      if (data.maxNumber > 10) data.showTenFrame = false;
    }
  }

  // ── Act-out instructions are CODE-OWNED at every band ──
  // {{instruction}} is load-bearing for the tutor's spoken DISAMBIGUATE beat (the
  // catalog READ-THE-STORY aiDirective), and it must name the action the band
  // actually implements. Left to the LLM it writes manipulation language for every
  // band ("tap 2 frogs to send them away") — which was TRUE at K and a lie at
  // Grade 1, where the child tapped frogs that never moved.
  //  • Subtraction (K and Grade 1) → direct manipulation: a static scene cannot show
  //    a departure, so the child taps the objects away. Grade 1 then counts + types.
  //  • Addition at K → tap to bring the change group in.
  //  • Addition at Grade 1 → count-the-scene (the join arrives via groupedReveal),
  //    so the instruction names the COUNT, never a tap that does nothing.
  // Names only changeCount (already public in the story), never resultCount — the
  // result is what the child discovers by enacting and counting.
  applyCodeOwnedInstructions(data.challenges as AddSubChallenge[], data.gradeBand);

  // ── Item-space path: each challenge takes its item's numbers; a story off its item is replaced ──
  if (spaceStories.length) {
    const written = data.challenges as AddSubChallenge[];
    data.challenges = spaceStories.map((s, i) => applySpaceStory(
      { ...(written[i] ?? fallbackFor(pinnedType!)), id: `ch${i + 1}` }, s, pinnedType as SceneMode,
    ));
    // Act-out instructions name the change count, so they are rebuilt from the item's numbers.
    applyCodeOwnedInstructions(data.challenges as AddSubChallenge[], data.gradeBand);
    const templated = (data.challenges as AddSubChallenge[]).filter((c, i) => c.storyText !== written[i]?.storyText).length;
    console.log(
      `[AdditionSubtractionScene] Item space: ${spaceStories.map((s) => `${s.itemSpace.structure}@${s.itemSpace.beta}`).join(' ')}`
      + ` (${templated} stor${templated === 1 ? 'y' : 'ies'} from the code template)`,
    );
  }

  // ── Apply the within-mode difficulty deterministically (both axes) ──
  // Runs LAST, after all structural fixups. AXIS 1 (scaffolding) is code-owned;
  // AXIS 2 (problem structure) was enforced upstream by the schema enum, so here
  // we only VALIDATE it (clamp the rare stray to the tier floor) and keep the
  // answer-bearing fields mutually consistent. Gated on supportTier → the no-tier
  // path is byte-identical to before this skill ran.
  if (tierScaffold && pinnedType) {
    if (pinnedType === 'act-out') {
      data.showCountBadges = tierScaffold.showCountBadges;
      data.groupedReveal = tierScaffold.groupedReveal;
      console.log(
        `[AdditionSubtractionScene] Tier "${supportTier}" on mode "act-out" (scaffolding-only) → `
        + `countBadges=${data.showCountBadges}, groupedReveal=${data.groupedReveal}`,
      );
    } else if (pinnedType === 'build-equation') {
      // AXIS 2 is enforced by the SCHEMA enum (storyType + unknownPosition='result'),
      // so the LLM already authored a self-consistent storyText + operation + counts.
      // We must NOT re-derive operation from the forced storyType LABEL here: a story
      // the LLM wrote as take-away ("…how many are LEFT?") but the enum tagged
      // 'part-whole' is still a SUBTRACTION. The old code forced part-whole→addition and
      // recomputed result = start + change, desyncing the equation from the story (e.g.
      // "9 baked, ate 4, how many left?" → 9 + 4 = 13). TRUST the LLM's operation; only
      // clamp a stray storyType and keep the arithmetic consistent for THAT operation.
      const allowed = problemShape?.allowedStoryTypes;
      if (allowed) {
        for (const ch of data.challenges as AddSubChallenge[]) {
          if (!allowed.includes(ch.storyType)) ch.storyType = allowed[0];
          if (ch.operation === 'subtraction' && ch.startCount < ch.changeCount) {
            const t = ch.startCount; ch.startCount = ch.changeCount; ch.changeCount = t;
          }
          ch.resultCount = ch.operation === 'addition'
            ? ch.startCount + ch.changeCount
            : ch.startCount - ch.changeCount;
          ch.equation = `${ch.startCount} ${ch.operation === 'addition' ? '+' : '-'} ${ch.changeCount} = ${ch.resultCount}`;
        }
      }
      for (const ch of data.challenges as AddSubChallenge[]) {
        const tiles = buildAllowedTiles(ch, tierScaffold.tilePalette, data.maxNumber);
        if (tiles) ch.allowedTiles = tiles;
        else delete ch.allowedTiles;
      }
      console.log(
        `[AdditionSubtractionScene] Tier "${supportTier}" on mode "build-equation" → `
        + `tilePalette=${tierScaffold.tilePalette}, storyTypes=[${allowed?.join(', ') ?? 'n/a'}] `
        + `(schema-enforced) → ${(data.challenges as AddSubChallenge[]).map((c) => `${c.storyType}:${c.equation}`).join(' | ')}`,
      );
    } else if (pinnedType === 'solve-story' && !spaceStories.length) {
      // AXIS 2: unknownPosition is the structural lever, enforced by the schema enum
      // so the LLM-authored story already targets the right hidden slot. Validate &
      // clamp the rare stray to the tier floor; the component recomputes the answer
      // from unknownPosition, so nothing is leaked.
      const allowed = problemShape?.allowedUnknownPositions;
      if (allowed) {
        for (const ch of data.challenges as AddSubChallenge[]) {
          if (!ch.unknownPosition || !allowed.includes(ch.unknownPosition)) {
            ch.unknownPosition = allowed[0];
          }
        }
        console.log(
          `[AdditionSubtractionScene] Tier "${supportTier}" on mode "solve-story" → `
          + `unknownPosition constrained to [${allowed.join(', ')}] (schema-enforced) → `
          + `${(data.challenges as AddSubChallenge[]).map((c) => c.unknownPosition).join(', ')}`,
        );
      }
    }
  }

  // ── THE JUDGED-LOOP BUILD GATE — KEEP OR DROP, NEVER BACKFILL ─────────────
  // Runs LAST, because two of its checks are relative to fields the tier axes
  // above can still change (`unknownPosition` decides which value is the answer,
  // and therefore which numbers the story is allowed to say out loud).
  //
  // Same function the component runs — imported, not copied. It drops a
  // challenge whose story is empty once its own question is stripped, opens a
  // sentence with a verdict sentinel (the engine would read the tutor's reading
  // of it as a judgment), states the value the child must produce, computes a
  // spoken answer of zero or above the benched ceiling, or whose arithmetic
  // does not model its own operation.
  //
  // A generator that BACKFILLED here would be worse than one that ships fewer
  // items: a repaired placeholder in a judged loop becomes a spoken ask the
  // tutor has to judge, and a fabricated answer key is stated to a child as
  // fact (decodable-reader's finding).
  const diBand: AddSubBand = data.gradeBand === 'K' ? 'K' : '1';
  const beforeGate = (data.challenges as AddSubChallenge[]).length;
  const kept = (data.challenges as AddSubChallenge[]).filter(
    (ch) => itemFromChallenge(ch, { band: diBand }) !== null,
  );
  if (kept.length !== beforeGate) {
    console.log(
      `[AdditionSubtractionScene] Judged-loop gate dropped ${beforeGate - kept.length} of ${beforeGate} `
      + `challenge(s) as unaskable (empty situation / sentinel opener / answer stated in the story / `
      + `spoken answer outside 1-${20})`,
    );
  }
  data.challenges = kept;

  if (data.challenges.length === 0) {
    const fallbackType = evalConstraint?.allowedTypes[0] ?? 'act-out';
    console.log(
      `[AdditionSubtractionScene] Judged-loop gate emptied the set — using ${fallbackType} fallback`,
    );
    data.challenges = [fallbackFor(fallbackType)];
    applyCodeOwnedInstructions(data.challenges as AddSubChallenge[], data.gradeBand);
  }

  return data;
};
