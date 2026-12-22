import { Type, Schema } from "../aiProvider/aiTypes";
import { CountingBoardData } from "../../primitives/visual-primitives/math/CountingBoard";
import { buildPlaceFor, numberWordFor } from "../../primitives/visual-primitives/math/countingBoardDomain";
import { ai } from "../geminiClient";
import type { GenerationContext } from "../generation/generationContext";
import { adaptationTaskFor, planAdaptation, plannedMode, stampAdaptation } from '../generation/adaptationStep';
import {
  MAX_CHANGE,
  countingBoardTeachingFor,
  eligibleCountingBoardTeaching,
  selectOneMoreCountOn,
  selectSameStartContrast,
  type CountingBoardChangeMove,
  type CountingBoardCountOnMove,
} from "./countingBoardRemediation";
import {
  resolveEvalModeConstraint,
  constrainChallengeTypeEnum,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode";
import { resolveObjectiveRange } from "../objectiveNumberWindow";

// ---------------------------------------------------------------------------
// Per-mode instance counts — see PRD_WITHIN_MODE_INSTANCE_DENSITY.md §5a
// ---------------------------------------------------------------------------

type ChallengeType =
  | 'count_all'
  | 'subitize'
  | 'subitize_perceptual'
  | 'count_on'
  | 'group_count'
  | 'compare'
  // K counting-out family (K.CC.B.4b/4c, K.CC.B.5)
  | 'give_me_n'
  | 'recount_moved'
  | 'take_away'
  | 'add_more'
  // Open build (/add-eval-modes references/build-mode.md): make the set on an empty scene
  | 'build_n'
  // Count a set of 0-10 and tap its numeral, an empty board included (COUNT001-01-A)
  | 'name_numeral';

const DEFAULT_INSTANCE_COUNT = 7; // tier fallback (T1 — fast-tap K-1 counting)
const MAX_INSTANCE_COUNT = 8;

const COUNT_BY_MODE: Record<ChallengeType, number> = {
  give_me_n: 5,
  // Each build is longer than a tap-count: fewer boards.
  build_n: 4,
  recount_moved: 5,
  name_numeral: 6,
  take_away: 5,
  add_more: 5,
  count_all: 7,
  subitize: 7,
  subitize_perceptual: 7,
  count_on: 5,
  group_count: 5,
  compare: 5,
};

function resolveCount(allowedTypes?: readonly string[]): number {
  // Single-mode session: look up the per-mode count.
  if (allowedTypes && allowedTypes.length === 1) {
    const mode = allowedTypes[0] as ChallengeType;
    const fromTable = COUNT_BY_MODE[mode];
    if (fromTable != null) {
      return Math.max(1, Math.min(MAX_INSTANCE_COUNT, fromTable));
    }
  }
  // Mixed-mode (no eval mode) — fall back to the tier default.
  return Math.max(1, Math.min(MAX_INSTANCE_COUNT, DEFAULT_INSTANCE_COUNT));
}

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------
// Each entry provides:
//   promptDoc     — injected into the Gemini prompt (only for allowed types)
//   schemaDescription — concise label for the schema enum description
//
// When an eval mode is active, only the relevant entries are included.
// When no eval mode, all entries are included for mixed-difficulty generation.

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  count_all: {
    promptDoc:
      `"count_all": Tap each object one by one. targetAnswer = count. `
      + `Use warm language ("Can you count all the bears? Touch each one!"). `
      + `K: counts 1-20, Grade 1: counts 1-30. Full scaffolding — concrete 1:1 correspondence.`,
    schemaDescription: "'count_all' (tap each to count)",
  },
  subitize: {
    promptDoc:
      `"subitize": Student recognizes how many at a glance, without counting one by one, and SAYS the number out loud. `
      + `At K (gradeBand "K") the app flashes the objects briefly and then hides them before the child answers; `
      + `at Grade 1 the objects stay visible, but the board cannot be tapped. `
      + `The instruction must ask the child to look and say how many ("Quick look! How many? Say it!"); `
      + `never tell the child to type, tap, touch, point at or count the objects one by one. `
      + `Best for small counts (1-5 for K, up to 10 for Grade 1).`,
    schemaDescription: "'subitize' (quick visual recognition)",
  },
  subitize_perceptual: {
    promptDoc:
      `"subitize_perceptual": Flash 1-3 objects briefly. Student picks the matching finger-count hand image from 3 options. `
      + `count MUST be 1, 2, or 3. arrangement MUST be 'scattered' or 'groups'. `
      + `Instructions must AVOID numerals — say "How many do you see?" not "Is it 2 or 3?". `
      + `Hints and narration must also AVOID digit characters (0-9). `
      + `Pre-K only. Use very warm language: "Wow! How many?"`,
    schemaDescription: "'subitize_perceptual' (pre-K hand-image answer)",
  },
  count_on: {
    promptDoc:
      `"count_on": Some objects are pre-counted. Student counts the rest and gives total. `
      + `Set startFrom (the known starting count). `
      + `Example: startFrom=5, count=8 means student counts on 3 more from 5. `
      + `targetAnswer = count. Grade 1 only.`,
    schemaDescription: "'count_on' (start from known group)",
  },
  group_count: {
    promptDoc:
      `"group_count": Objects in groups. Use arrangement 'groups' with groupSize of 2, 3, 4, or 5. `
      + `Use only 2-3 groups total (so count = groupSize × numGroups, e.g. 3 groups of 4 = 12). `
      + `targetAnswer = count. Grade 1; at K when the lesson names counting by 2s, 5s or 10s (code sets the groups).`,
    schemaDescription: "'group_count' (count by groups)",
  },
  give_me_n: {
    promptDoc:
      `"give_me_n": A PILE of objects is on the board and the child hands back a smaller set. `
      + `Set count to the size of the PILE (6-12 at K, bigger when the lesson counts out teens, or the topic bound if it is smaller). `
      + `The app decides how many are asked for AFTER you answer, so never state a quantity in the instruction. `
      + `K.CC.B.5 — counting out a named number from many.`,
    schemaDescription: "'give_me_n' (count out a set from a pile)",
  },
  build_n: {
    promptDoc:
      `"build_n": The board starts EMPTY (a scene: a tree, a pond, the night sky) and the child MAKES a set by `
      + `tapping to put objects in, then says done. Set count to any number in the lesson's range; the app decides `
      + `how many are asked for AFTER you answer, so never state a quantity in the instruction. `
      + `K.CC.B.5 — make a set of a named size (open build: the child produces the set, nothing is drawn to count).`,
    schemaDescription: "'build_n' (make a set of N on an empty scene)",
  },
  name_numeral: {
    promptDoc:
      `"name_numeral": The child counts the objects on the board and taps the written numeral that tells how many. `
      + `The app sets every count (0-10, one board EMPTY so its numeral is 0) and the numeral cards after you answer, `
      + `so never state a quantity in the instruction. K.CC.A.3 / K.CC.B.4a — match a counted set to its numeral.`,
    schemaDescription: "'name_numeral' (count, then tap the numeral)",
  },
  recount_moved: {
    promptDoc:
      `"recount_moved": The child counts a group, the objects then MOVE, and the child says how many `
      + `without recounting. count = how many objects (3-10 at K). targetAnswer = count. `
      + `K.CC.B.4b conservation — moving a set does not change how many.`,
    schemaDescription: "'recount_moved' (same number after they move)",
  },
  take_away: {
    promptDoc:
      `"take_away": The child takes some objects off the board and says how many are LEFT. `
      + `Set count to how many start on the board (3-10 at K). The app chooses how many are removed `
      + `after you answer, so never state a quantity in the instruction.`,
    schemaDescription: "'take_away' (count what is left)",
  },
  add_more: {
    promptDoc:
      `"add_more": The child puts more objects on the board and says how many there are ALTOGETHER. `
      + `Set count to the FINAL total (3-10 at K, or the topic bound). The app splits it into a starting `
      + `group and the ones to add, so never state a quantity in the instruction.`,
    schemaDescription: "'add_more' (count on after adding)",
  },
  compare: {
    promptDoc:
      `"compare": Two groups visible side by side. "Which has more?" `
      + `MUST use arrangement='groups'. groupSize = the larger group's count. `
      + `count = total of both groups. targetAnswer = the larger group's count. `
      + `The two groups should differ by at least 2 so the difference is visible. Grade 1 only.`,
    schemaDescription: "'compare' (which has more)",
  },
};

// ---------------------------------------------------------------------------
// Within-mode difficulty = structural SUPPORT tier (config.difficulty)
// ---------------------------------------------------------------------------
// The two-field contract (same as ten-frame): config.targetEvalMode says WHICH
// skill (task identity, matched to the objective by the manifest); config.difficulty
// says how much on-workspace SUPPORT the student gets while doing it ('easy' = max
// scaffolding, 'hard' = min). The tier is per-component — the manifest withdraws
// support across Introduce → Visualize → Apply, and personalization routes through
// this field. It NEVER changes the counts: the per-mode count table + grade band
// own those. A harder tier means LESS help tracking the count, never a bigger count.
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
  /** Live "Counted: N / total" tally — the strongest self-check scaffold. */
  showRunningCount: boolean;
  /** Per-object cardinality number tags (which objects are already counted). */
  showLastNumber: boolean;
  /** Pre-segmentation rings for group_count/compare — visually does the grouping. */
  showGroupCircles: boolean;
  /** Forced arrangement for count/subitize ('line' easiest to track/perceive,
   *  'scattered' hardest). null = let the LLM vary it (medium). group_count and
   *  compare own 'groups' structurally, so this never applies to them. */
  arrangement: 'line' | 'scattered' | null;
  /** Prompt guidance describing the scaffolding level at this tier. */
  promptLines: string[];
}

/**
 * Resolve the on-workspace support structure for a tier on a pinned challenge type.
 * Support is withdrawn as the tier hardens; the per-mode lines reframe the SAME
 * task with less scaffolding — never a different task, never bigger counts.
 */
function resolveSupportStructure(pinnedType: ChallengeType, tier: SupportTier): SupportScaffold {
  const showRunningCount = tier === 'easy';
  const showLastNumber = tier !== 'hard';
  const showGroupCircles = tier !== 'hard';
  const arrangement: 'line' | 'scattered' | null =
    tier === 'easy' ? 'line' : tier === 'hard' ? 'scattered' : null;

  const promptLines: string[] = [
    `Support tier: ${tier.toUpperCase()} — this sets on-workspace SCAFFOLDING only (${tier === 'easy' ? 'maximum support: the workspace helps the student keep track and self-check' : tier === 'medium' ? 'moderate support: the student tracks the count themselves' : 'minimum support: the student works unaided and explains how they kept track'}). Keep every count within the pedagogical scope and per-mode range; a harder tier NEVER means bigger counts, only less help tracking them.`,
  ];
  switch (pinnedType) {
    case 'count_all':
    case 'count_on':
    case 'name_numeral':
      promptLines.push(
        tier === 'easy'
          ? 'Arrange the objects in a neat line and keep the running tally and per-object number tags visible so the student can self-check one-to-one as they tap.'
          : tier === 'hard'
            ? 'Scatter the objects and hide the running tally; hints should ask the student to organize their own counting path and explain how they avoided missing or double-counting.'
            : 'Use varied arrangements; the student tracks the count themselves while per-object tags confirm which were already counted.',
      );
      break;
    case 'subitize':
    case 'subitize_perceptual':
      promptLines.push(
        tier === 'easy'
          ? 'Arrange the objects in a clear line or small even cluster so the quantity is easy to perceive at a glance; hints may name the quantity.'
          : tier === 'hard'
            ? 'Scatter the objects in irregular positions; hints should prompt the student to break the set into parts (e.g. "a group of 3 and 2 more") rather than naming the total.'
            : 'Use varied arrangements; hints should point to a recognizable sub-group rather than naming the count.',
      );
      break;
    case 'give_me_n':
      promptLines.push(
        tier === 'easy'
          ? 'Keep the pile small and tidy so the child can see what they have taken.'
          : tier === 'hard'
            ? 'Scatter a bigger pile so the child must keep track of which ones they have already handed over.'
            : 'Use a moderate pile; the child keeps track of what they have taken.',
      );
      break;
    case 'build_n':
      promptLines.push('The scene starts empty; the child keeps track of what they put in themselves.');
      break;
    case 'recount_moved':
    case 'take_away':
    case 'add_more':
      promptLines.push(
        tier === 'easy'
          ? 'Arrange the objects in a neat line and keep the per-object number tags visible while the child counts.'
          : tier === 'hard'
            ? 'Scatter the objects and hide the tracking aids; the child holds the number themselves.'
            : 'Use varied arrangements; per-object tags confirm what has already been counted.',
      );
      break;
    case 'group_count':
    case 'compare':
      promptLines.push(
        tier === 'easy'
          ? 'Show the grouping rings so each group is visually pre-segmented; the student counts the groups with full visual support.'
          : tier === 'hard'
            ? 'Hide the grouping rings; the student must mentally segment the set and justify how they grouped to reach the total.'
            : 'Show the grouping rings, but the student should find the total before leaning on them.',
      );
      break;
  }
  return { showRunningCount, showLastNumber, showGroupCircles, arrangement, promptLines };
}

// ---------------------------------------------------------------------------
// Base schema (all challenge types)
// ---------------------------------------------------------------------------

function buildCountingBoardSchema(count: number): Schema {
  return {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Title for the counting activity (e.g., 'Count the Bears!', 'How Many Stars?')"
    },
    description: {
      type: Type.STRING,
      description: "Brief educational description of what students will learn"
    },
    objects: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          description: "Object type (theme for all challenges): 'bears', 'apples', 'stars', 'blocks', 'fish', 'butterflies' — or 'custom' when the lesson intent names a theme these six cannot show"
        },
        emoji: {
          type: Type.STRING,
          description: "REQUIRED when type is 'custom': ONE emoji that shows the themed object (e.g. a lorry for dump trucks). Exactly one character-cluster, no text."
        },
        word: {
          type: Type.STRING,
          description: "REQUIRED when type is 'custom': the PLURAL noun for the object, lowercase, 1-2 words (e.g. 'dump trucks'). The tutor says this out loud."
        },
        wordSingular: {
          type: Type.STRING,
          description: "REQUIRED when type is 'custom': the SINGULAR of `word`, lowercase (e.g. 'dump truck'). Not derived — English cannot be singularised by rule."
        }
      },
      required: ["type"]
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
            description: "Challenge type: 'count_all' (tap each to count), 'subitize' (quick visual recognition), 'count_on' (start from known group), 'group_count' (count by groups), 'compare' (which has more)"
          },
          instruction: {
            type: Type.STRING,
            description: "Student-facing instruction, warm and encouraging (e.g., 'Can you count all the bears?')"
          },
          targetAnswer: {
            type: Type.NUMBER,
            description: "The correct answer — must equal count for this challenge"
          },
          count: {
            type: Type.NUMBER,
            description: "Number of objects for this challenge (1-30). Vary across challenges for progression. K: 1-20, Grade 1: 1-30."
          },
          arrangement: {
            type: Type.STRING,
            description: "How objects are arranged for this challenge: 'scattered' (random, harder), 'line' (in a row, easier), 'groups' (clustered), 'circle' (ring pattern). Vary across challenges."
          },
          groupSize: {
            type: Type.NUMBER,
            description: "For 'groups' arrangement: objects per group (e.g., 5 for counting by 5s). Required when arrangement is 'groups'."
          },
          startFrom: {
            type: Type.NUMBER,
            description: "For count_on challenges: the known starting count. Student counts on from here."
          },
          hint: {
            type: Type.STRING,
            description: "Hint text shown after 2+ incorrect attempts"
          },
          narration: {
            type: Type.STRING,
            description: "AI narration for this challenge (used by the tutor to introduce it)"
          }
        },
        required: ["id", "type", "instruction", "targetAnswer", "count", "arrangement", "hint", "narration"]
      },
      description: `Array of exactly ${count} progressive challenges, each with its own count and arrangement`
    },
    showOptions: {
      type: Type.OBJECT,
      properties: {
        showRunningCount: {
          type: Type.BOOLEAN,
          description: "Show the running count as student taps objects"
        },
        showGroupCircles: {
          type: Type.BOOLEAN,
          description: "Show visual grouping circles (for group counting)"
        },
        highlightOnTap: {
          type: Type.BOOLEAN,
          description: "Highlight objects when tapped/counted"
        },
        showLastNumber: {
          type: Type.BOOLEAN,
          description: "Show the count number on each counted object (cardinality emphasis)"
        }
      },
      required: ["showRunningCount", "showGroupCircles", "highlightOnTap", "showLastNumber"]
    },
    gradeBand: {
      type: Type.STRING,
      description: "Grade band: 'K' for Kindergarten, '1' for Grade 1"
    }
  },
  required: ["title", "description", "objects", "challenges", "showOptions", "gradeBand"]
  };
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

/**
 * Generate counting board data for interactive counting activities
 *
 * Grade-aware content:
 * - Early K: count 1-5, scattered/line, count_all only
 * - Mid K: subitize 1-5 (quick visual recognition), count 1-10
 * - Late K: count to 20, cardinality emphasis
 * - Grade 1: count on, group count by 2s/5s/10s, counts to 30
 *
 * Each challenge has its own count and arrangement for progressive difficulty.
 */
type CountingBoardConfig = {
  objectType?: string;
  /** Manifest-stamped "number of problems" — NOT an object count. Unused here;
   *  the per-mode table owns the instance count (see the override block). */
  count?: number;
  arrangement?: string;
  groupSize?: number;
  gradeBand?: 'K' | '1';
  challengeTypes?: string[];
  /** Target eval mode from the IRT calibration system. */
  targetEvalMode?: string;
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * The second axis of the two-field contract: targetEvalMode = which skill,
   * difficulty = how much on-workspace scaffolding within it. NEVER changes counts.
   */
  difficulty?: string;
  /**
   * Per-component intent the manifest stamps (e.g. "Count groups up to five").
   * Combined with `topic` to bound the counts: a tighter scope in either string
   * caps every challenge's count. Absent → grade-band defaults stand.
   */
  intent?: string;
};

export const generateCountingBoard = async (ctx: GenerationContext): Promise<CountingBoardData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const config: CountingBoardConfig = { ...(ctx.raw as CountingBoardConfig), intent: ctx.intent };
  // ── Resolve eval mode from the catalog (single source of truth) ──
  const evalConstraint = resolveEvalModeConstraint(
    'counting-board',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );

  // For config.challengeTypes without an eval mode, use them as a hint
  const effectiveChallengeTypes = evalConstraint?.allowedTypes ?? config?.challengeTypes;

  // ── Within-mode support tier (only meaningful within ONE pinned mode) ──
  // The eval mode owns WHAT skill; config.difficulty owns how much on-workspace
  // scaffolding within it. A mixed-mode session (no single pinned type) has no
  // single tier surface, so the tier scaffold applies only when exactly one mode
  // is selected.
  const pinnedType =
    evalConstraint?.allowedTypes.length === 1
      ? (evalConstraint.allowedTypes[0] as ChallengeType)
      : undefined;
  const supportTier = normalizeSupportTier(config?.difficulty);
  const tierScaffold =
    pinnedType && supportTier ? resolveSupportStructure(pinnedType, supportTier) : null;
  const tierSection = tierScaffold
    ? `\n## WITHIN-MODE SUPPORT TIER (scaffolding level — NOT count size)\n${tierScaffold.promptLines.map((l) => `- ${l}`).join('\n')}\n`
    : '';

  // ── Resolve per-mode instance count (§5a tier table) ──
  const targetCount = resolveCount(evalConstraint?.allowedTypes);

  // ── Build mode-constrained schema ──
  const baseSchema = buildCountingBoardSchema(targetCount);
  const activeSchema = evalConstraint
    ? constrainChallengeTypeEnum(baseSchema, evalConstraint.allowedTypes, CHALLENGE_TYPE_DOCS)
    : baseSchema;

  // ── Build prompt ──
  const challengeTypeSection = buildChallengeTypePromptSection(evalConstraint, CHALLENGE_TYPE_DOCS);

  // Randomize starting parameters so Gemini doesn't always pick the same counts
  const startCounts = [3, 4, 5, 6, 7, 8];
  const randomStartCount = startCounts[Math.floor(Math.random() * startCounts.length)];
  const arrangements = ['scattered', 'line', 'circle'];
  const randomArrangement = arrangements[Math.floor(Math.random() * arrangements.length)];
  const objectTypes = ['bears', 'apples', 'stars', 'blocks', 'fish', 'butterflies'];
  const randomObject = objectTypes[Math.floor(Math.random() * objectTypes.length)];
  // Count-on parameters, ONE PAIR PER CHALLENGE.
  //
  // This used to pin a single `startFrom`/`count` for the whole session, which
  // made every count_on challenge THE SAME PROBLEM — against the standing "N
  // challenges = N problems" ruling, and against this prompt's own line four
  // paragraphs down ("Each challenge gets its OWN count and arrangement"). The
  // DI port is what made it visible: the scripted ask speaks `startFrom` aloud
  // ("This group already has five. Count on. Your turn. How many bears
  // altogether?"), so one pinned pair meant the child heard a byte-identical
  // 13-word ask on every item of the run — the recitation defect
  // `findRepeatedConsecutiveAsks` exists to catch, third sighting.
  //
  // Distinct starts are drawn without replacement so consecutive items differ
  // in the number the tutor SAYS, not only in the total.
  // THE BOUND THE OBJECTIVE NAMES, read in CODE — not only stated in the prompt.
  // count_on's pairs are code-owned (see the block below), so a prompt-only
  // bound never reached them: a "within 10" objective drew startFrom 7 + 4 more
  // and put eleven objects on a K board (found on the 2026-09-08 K family probe).
  const bandCeiling = gradeLevel.toLowerCase().includes('kinder') ? 20 : 30;
  const boundIn = (text?: string): number | undefined => {
    const m = (text ?? '').match(/\b(?:to|within|up to)\s+(\d{1,3})\b/i);
    return m ? parseInt(m[1], 10) : undefined;
  };
  const scopeCeiling = Math.min(
    bandCeiling,
    ...[boundIn(topic), boundIn(config?.intent)].filter((n): n is number => typeof n === 'number'),
  );

  const countOnStarts = [3, 4, 5, 6, 7]
    .map((n) => ({ n, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .map(({ n }) => n);
  const countOnPairs = Array.from({ length: targetCount }, (_, i) => {
    // Both halves live under the ceiling: a start that leaves no room to count
    // on is not a count-on, and a total above the bound is out of scope.
    const maxStart = Math.max(1, Math.min(7, scopeCeiling - 2));
    const raw = countOnStarts[i % countOnStarts.length];
    const startFrom = raw <= maxStart ? raw : (i % maxStart) + 1;
    const maxExtra = Math.max(1, Math.min(5, scopeCeiling - startFrom));
    const minExtra = Math.min(2, maxExtra);
    const extra = minExtra + Math.floor(Math.random() * (maxExtra - minExtra + 1));
    return { startFrom, total: startFrom + extra, extra };
  });

  // recount_moved asks the SAME question of every board, so two boards of the
  // same size are the same problem twice — and, with an identical ask, the
  // family's repeated-ask gate fires. Code hands out distinct sizes.
  const movedCounts = Array.from({ length: Math.max(3, Math.min(8, scopeCeiling - 2)) }, (_, i) => i + 3)
    .filter((n) => n <= scopeCeiling)
    .map((n) => ({ n, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .map(({ n }) => n);
  let movedIndex = 0;

  // give_me_n asks for a NUMBER, and drawing it per challenge repeated it three
  // times in five on a live atlas draw (CNB-1: 2, 2, 5, 2, 5). Code hands out
  // distinct requests, and the pile stays countable — a child cannot count out
  // five from a heap of twenty at a glance, whatever the model picked.
  let givePileCap = Math.max(4, Math.min(scopeCeiling, 12));
  let giveRequests = [2, 3, 4, 5, 6]
    .filter((n) => n + 2 <= givePileCap)
    .map((n) => ({ n, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .map(({ n }) => n);
  let giveIndex = 0;
  // build_n asks for a NUMBER too: distinct requests from code, within the lesson's ceiling, 3..10.
  const buildRequests = [3, 4, 5, 6, 7, 8, 9, 10]
    .filter((n) => n <= Math.max(3, scopeCeiling))
    .map((n) => ({ n, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .map(({ n }) => n);
  let buildIndex = 0;

  // THE OBJECTIVE'S OWN WINDOW for the modes whose numbers code picks (math-k audit 2026-11-10): give_me_n
  // asked for 2-6 from a pile of 12 whatever the lesson said, so "count out teens" (COUNT001-02-D) never reached
  // a teen; group_count at K never counted by 2s to 20 (COUNT001-02-F); name_numeral reads a "0-5" lesson as 0-5.
  // The window is read off the lesson, bounded by what the board can draw (capacity), and null keeps each mode's
  // default. It runs beside the main call: these numbers are assigned after the model answers.
  const RANGE_DEFAULTS: Partial<Record<ChallengeType, { min: number; max: number; quantity: string }>> = {
    give_me_n: { min: 2, max: 6, quantity: 'how many objects the child counts out of a pile' },
    group_count: { min: 4, max: 15, quantity: 'how many objects the child counts in groups' },
    name_numeral: { min: 0, max: 10, quantity: 'how many objects the child counts and names with a numeral' },
  };
  const rangeModes = ((evalConstraint?.allowedTypes ?? Object.keys(RANGE_DEFAULTS)) as ChallengeType[])
    .filter((t) => RANGE_DEFAULTS[t]);
  const rangeLead = rangeModes[0] ? RANGE_DEFAULTS[rangeModes[0]]! : null;
  const objectiveRangePromise: Promise<{ min: number; max: number } | null> = rangeLead
    ? resolveObjectiveRange({
        topic,
        intent: config?.intent,
        objectiveText: ctx.objective?.text,
        gradeLevel,
        quantity: rangeLead.quantity,
        bandDefault: { min: rangeLead.min, max: rangeLead.max },
        capacity: { min: 0, max: bandCeiling },
        logPrefix: 'CountingBoard',
      })
    : Promise.resolve(null);

  // The skip-count step a lesson names ("count by 2s", "groups of 5"). Explicit config.groupSize wins.
  const skipStepIn = (text?: string): number | undefined => {
    const m = (text ?? '').match(/\b(?:by|groups? of)\s+(2|5|10|twos|fives|tens)(?:'?s)?\b/i);
    if (!m) return undefined;
    const word = m[1].toLowerCase();
    return word === 'twos' ? 2 : word === 'fives' ? 5 : word === 'tens' ? 10 : parseInt(word, 10);
  };
  const namedStep = [topic, config?.intent, ctx.objective?.text].map(skipStepIn).find((n) => n !== undefined);

  /** Distinct values from a window, the upper half first (shuffled within each half), so a wide window such as
   *  1-20 reaches its top rather than drawing small numbers again. */
  const spreadDraw = (lo: number, hi: number): number[] => {
    const values = Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
    const mid = lo + Math.floor((hi - lo) / 2);
    const shuffle = (xs: number[]) => xs.map((n) => ({ n, k: Math.random() })).sort((a, b) => a.k - b.k).map(({ n }) => n);
    const upper = shuffle(values.filter((n) => n > mid));
    const lower = shuffle(values.filter((n) => n <= mid));
    const out: number[] = [];
    while (upper.length || lower.length) {
      if (upper.length) out.push(upper.shift()!);
      if (lower.length) out.push(lower.shift()!);
    }
    return out;
  };

  const countOnLines = countOnPairs
    .map((p, i) => `  - Challenge ${i + 1}: startFrom=${p.startFrom}, count=${p.total} (counts on ${p.extra} more)`)
    .join('\n');

  const intentLine = config?.intent ? `\n- Lesson intent: "${config.intent}"` : '';

  const prompt = `
Create an educational counting board activity for teaching "${topic}" to ${gradeLevel} students.${intentLine}

## TOPIC SCOPE (highest priority — overrides the grade range and any starting-count suggestion below)
The topic is "${topic}"${config?.intent ? ` and the intent is "${config.intent}"` : ''}. If the topic or intent names an upper count bound (e.g. "Counting to 5" → 5, "Numbers within 10" → 10, "Count to twenty" → 20), then EVERY challenge's count MUST be at or below that bound — no exceptions, including the first challenge. The grade level is only the CEILING; a tighter topic bound always wins. When the bound is small, hold the counts at or just below it across the ${targetCount} challenges (repeat/vary near the bound) rather than progressing past it. If the topic implies no specific bound, use the grade-appropriate range below. Do NOT name the bound number inside any student-facing instruction, hint, or narration — it must not reveal the answer.

CONTEXT:
- A counting board is a workspace with countable objects (bears, apples, stars, etc.)
- Students tap/click objects to count them one by one (one-to-one correspondence)
- Key skills: counting, subitizing, cardinality, counting on, grouping
- Each challenge gets its OWN count and arrangement, so the board changes between challenges

${challengeTypeSection}
${tierSection}
${!evalConstraint ? `
GUIDELINES FOR GRADE LEVELS:
- Kindergarten (gradeBand "K"):
  * Early K: count 1-5 objects, line arrangement, count_all only
  * Mid K: subitize 1-5 (quick visual recognition), count 1-10
  * Late K: count to 20, scattered arrangement (harder), emphasize cardinality
  * Use concrete, fun objects kids love (bears, apples, fish, butterflies)
  * Simple, warm language ("Can you count all the bears? Touch each one!")

- Grade 1 (gradeBand "1"):
  * Count on from a known group (e.g., "There are 5 bears. Count on to find all of them")
  * Group counting by 2s, 5s, 10s (arrangement: groups)
  * Counts up to 30
  * Subitize larger groups (up to 10)
  * Connect counting to addition concepts
` : ''}

COUNT-ON PARAMETERS (if generating count_on challenges):
- Use a DIFFERENT startFrom for each challenge, exactly as listed — the tutor says the starting number out loud, so a repeated pair asks the child the same question twice:
${countOnLines}

GROUP-COUNT GUIDELINES (if generating group_count challenges):
- Set arrangement to 'groups' and provide groupSize (2, 3, 4, or 5)
- Use only 2-3 groups total (so count = groupSize × numGroups, e.g. 3 groups of 4 = 12)

${(() => {
  const hints: string[] = [];
  if (config?.objectType) hints.push(`- Object type: ${config.objectType}`);
  if (config?.arrangement) hints.push(`- Suggested starting arrangement: ${config.arrangement}`);
  if (config?.groupSize) hints.push(`- Group size: ${config.groupSize}`);
  if (config?.gradeBand) hints.push(`- Grade band: ${config.gradeBand}`);
  if (effectiveChallengeTypes) hints.push(`- Challenge types to include: ${effectiveChallengeTypes.join(', ')}`);
  return hints.length > 0 ? `CONFIGURATION HINTS:\n${hints.join('\n')}` : '';
})()}

REQUIREMENTS:
1. Generate exactly ${targetCount} challenges that progress in difficulty
2. IMPORTANT: Each challenge has its own count and arrangement — vary them!
3. Use ${randomObject} as the object theme (UNLESS the OBJECT THEME rule below applies) and a ${randomArrangement} arrangement for the first challenge. For variety, vary the counts across challenges — you may start near ${randomStartCount} and build upward ONLY when the TOPIC SCOPE allows; if the topic's bound is small, keep every count at or below that bound instead of progressing past it
4. Use warm, encouraging instruction text for young children
5. For each challenge, targetAnswer MUST equal that challenge's count
6. Include meaningful hints that guide without giving the answer
7. Include narration text the AI tutor can use
8. Set showOptions:
   - showRunningCount: true for count_all, false for subitize
   - showGroupCircles: true for group_count
   - highlightOnTap: always true
   - showLastNumber: true (emphasizes cardinality)
9. Choose kid-friendly objects that match the topic context
10. objects.type defines the emoji theme for ALL challenges (e.g., 'stars')

OBJECT THEME — when the lesson intent names something to count:
If the lesson intent above names a concrete thing the child is counting (e.g. "count the dump trucks",
"how many excavators"), set objects.type to 'custom' and fill ALL THREE of:
  - objects.emoji: one emoji that shows it. Pick the closest real emoji — there is no emoji for
    every object, and the nearest recognisable vehicle/animal/thing is better than a generic shape.
  - objects.word: the plural noun, lowercase, 1-2 words ("dump trucks").
  - objects.wordSingular: its singular, lowercase ("dump truck").
The tutor SPEAKS these two words on every turn, so they must be the ordinary words a five-year-old
uses, never a brand or a long phrase. If the intent names nothing to count, or you cannot find an
emoji that actually shows it, use one of the six enum types instead and omit all three fields —
a board of stars is better than a board of circles.

Return the complete counting board configuration.
`;

  logEvalModeResolution('CountingBoard', config?.targetEvalMode, evalConstraint);

  // Saved observations reach only the shared applicability planner, never the generation prompt.
  // No observations or an ineligible task → no planner call.
  // The planned mode is the resolved catalog eval mode; the adaptive modes (take_away, add_more, count_on)
  // share their names with their challenge types, so the capability keys match.
  const adaptationMode = plannedMode(evalConstraint);
  const adaptationTask = adaptationTaskFor(ctx, topic, { mode: adaptationMode, tier: supportTier ?? undefined });
  const [result, move, objectiveRange] = await Promise.all([
    ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: activeSchema,
      },
    }),
    planAdaptation<string>(ctx, { task: adaptationTask, capability: countingBoardTeachingFor(adaptationMode), eligible: eligibleCountingBoardTeaching }),
    objectiveRangePromise,
  ]);

  // give_me_n: with a named window the requests come from it and the pile grows to hold them (within the
  // lesson's scope ceiling and the board's capacity); without one, the 2-6 / pile-of-12 default stands.
  if (objectiveRange) {
    givePileCap = Math.max(4, Math.min(scopeCeiling, Math.max(12, objectiveRange.max + 2)));
    giveRequests = spreadDraw(Math.max(1, objectiveRange.min), Math.min(objectiveRange.max, givePileCap - 2));
    if (giveRequests.length === 0) giveRequests = [2, 3, 4].filter((n) => n + 2 <= givePileCap);
  }

  // group_count: a named step (or config.groupSize) sets the group size, and the number of groups is drawn so the
  // totals reach the window's top ("by 2s to 20" -> up to ten groups of two). Otherwise the 2-3 groups of 2-5 stand.
  const groupStep = config?.groupSize ?? namedStep;
  const groupTop = Math.min(scopeCeiling, objectiveRange?.max ?? scopeCeiling);
  const groupCounts = groupStep && [2, 5, 10].includes(groupStep)
    ? spreadDraw(2, Math.max(2, Math.min(10, Math.floor(groupTop / groupStep))))
    : [];
  let groupIndex = 0;

  // name_numeral: distinct counts 0-10 (or the named window inside it), one of them an empty board when 0 is in
  // range, in a shuffled order so the empty board is not always first or last.
  const numeralLo = Math.max(0, objectiveRange?.min ?? 0);
  const numeralHi = Math.min(10, Math.max(numeralLo + 2, objectiveRange?.max ?? 10));
  const numeralCounts = (() => {
    const pool = spreadDraw(numeralLo, numeralHi);
    const picked = pool.slice(0, targetCount);
    if (numeralLo === 0 && !picked.includes(0)) picked[picked.length - 1] = 0;
    return picked.map((n) => ({ n, k: Math.random() })).sort((a, b) => a.k - b.k).map(({ n }) => n);
  })();
  let numeralIndex = 0;

  // recount_moved (COUNT001-02-C): every board is drawn bigger or smaller after its move, half each way in a
  // shuffled order, so the child cannot learn which way it goes and the size is never tied to the count.
  const movedSizes: Array<'bigger' | 'smaller'> = Array.from({ length: targetCount }, (_, i) => (i % 2 === 0 ? 'bigger' as const : 'smaller' as const))
    .map((v) => ({ v, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .map(({ v }) => v);

  const data = result.text ? JSON.parse(result.text) : null;

  if (!data) {
    throw new Error('No valid counting board data returned from Gemini API');
  }

  // ── Structural validation ──

  // Validation: ensure gradeBand is valid
  if (data.gradeBand !== 'K' && data.gradeBand !== '1') {
    data.gradeBand = gradeLevel.toLowerCase().includes('kinder') ? 'K' : '1';
  }

  // Validation: ensure object type is valid
  const validTypes = ['bears', 'apples', 'stars', 'blocks', 'fish', 'butterflies', 'custom'];
  if (!validTypes.includes(data.objects?.type)) {
    data.objects = { type: 'stars' };
  }

  // ── The themed object triple (emoji + plural + singular) ──
  //
  // The six enum types are the FLOOR, not the ceiling: a lesson themed on dump
  // trucks reaches this generator as an intent string and used to die here,
  // because anything outside the enum was forced to stars. A themed board is
  // allowed, but only as a complete triple — the emoji is what the board draws
  // and the two words are what the TUTOR SAYS on every ask, so a partial one
  // ships a board of trucks that asks about "objects". Code decides, not the
  // prompt: `emoji` must be exactly one grapheme cluster (a two-emoji string or
  // a word would render as garbage in a 40px object), and both nouns must be
  // short lowercase words a five-year-old hears as a thing.
  //
  // Anything short of all three drops the whole triple and falls back to a
  // random enum type — never `custom` alone, which renders ⬤ and says
  // "objects", the exact board this change exists to stop shipping.
  const graphemeCount = (value: string): number => {
    try {
      const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      return Array.from(seg.segment(value)).length;
    } catch {
      return Array.from(value).length; // no Segmenter → code points; conservative, rejects ZWJ pairs
    }
  };
  const themedNoun = (value: unknown): string | null => {
    if (typeof value !== 'string') return null;
    const word = value.trim().toLowerCase();
    // 1-2 words, letters/hyphens only. Rejects digits (a count must never ride
    // in on the noun), punctuation, and the long descriptive phrases flash-lite
    // reaches for when the intent is wordy.
    return /^[a-z]+(?:[- ][a-z]+)?$/.test(word) && word.length <= 24 ? word : null;
  };

  if (data.objects?.type === 'custom') {
    const emoji = typeof data.objects.emoji === 'string' ? data.objects.emoji.trim() : '';
    const word = themedNoun(data.objects.word);
    const wordSingular = themedNoun(data.objects.wordSingular);
    const emojiOk = emoji.length > 0 && graphemeCount(emoji) === 1 && !/[A-Za-z0-9]/.test(emoji);

    if (emojiOk && word && wordSingular) {
      data.objects = { type: 'custom', emoji, word, wordSingular };
      console.log(`[CountingBoard] Themed objects: ${emoji} "${word}" / "${wordSingular}"`);
    } else {
      const enumTypes = validTypes.filter((t) => t !== 'custom');
      const fallback = enumTypes[Math.floor(Math.random() * enumTypes.length)];
      console.log(
        `[CountingBoard] Themed objects rejected (emoji=${emoji || 'none'} ok=${emojiOk}, ` +
        `word=${data.objects.word ?? 'none'}, singular=${data.objects.wordSingular ?? 'none'}) → ${fallback}`
      );
      data.objects = { type: fallback };
    }
  } else if (data.objects) {
    // An enum board never carries the themed fields, even if the model sent them.
    data.objects = { type: data.objects.type };
  }

  // Filter to valid challenge types (safety net — schema enum handles the eval mode case)
  const validChallengeTypes = [
    'count_all', 'subitize', 'subitize_perceptual', 'count_on', 'group_count', 'compare',
    'give_me_n', 'recount_moved', 'take_away', 'add_more', 'build_n', 'name_numeral',
  ];
  const validArrangements = ['scattered', 'line', 'groups', 'circle'];

  data.challenges = (data.challenges || []).filter(
    (c: { type: string }) => validChallengeTypes.includes(c.type)
  );

  // Clamp to the per-mode target count (§5a) — Gemini may overshoot or undershoot.
  if (Array.isArray(data.challenges) && data.challenges.length > targetCount) {
    data.challenges = data.challenges.slice(0, targetCount);
  }

  // ── Per-challenge validation ──

  // count_on is the one mode whose parameters CODE owns end to end, because
  // the tutor speaks `startFrom` aloud and the script module DROPS an item
  // whose startFrom is missing or at/above the total (an unaskable item is
  // never backfilled, so a non-compliant draw silently shortens the run).
  // Assigning the pairs here rather than trusting the prompt is the standing
  // "code builds the structure, the LLM fills the window" rule; the prompt
  // above still states them so the model's counts and narration agree.
  let countOnIndex = 0;

  /** The board's noun as the code-authored instructions say it — the same
   *  decision `objectWordFor` makes on the spoken side. */
  const objectWordForBoard =
    data.objects?.type === 'custom' ? 'objects' : (data.objects?.type ?? 'objects');
  const changeInstruction = (type: string, delta: number) => type === 'take_away'
    ? `Take away ${numberWordFor(delta)} ${objectWordForBoard}. How many are left?`
    : `Put ${numberWordFor(delta)} more ${objectWordForBoard} on the board. How many altogether?`;

  // ── DI answer-leak guard (spoken-answer port). The instruction is on
  // screen while the child works, and the COUNT is now the graded SPOKEN
  // answer — an instruction naming the target ("Count all 7 bears!") prints
  // the answer. Only the TARGET is guarded: count_on's startFrom is
  // legitimate stimulus. Runs after the target is forced, so it guards the
  // value the judge will actually accept.
  const guardInstructionLeak = (challenge: { type: string; targetAnswer: number; instruction?: string }) => {
    const target = challenge.targetAnswer;
    const leak = new RegExp(`(^|\\D)${target}(\\D|$)|\\b${numberWordFor(target)}\\b`, 'i');
    // give_me_n is the one mode whose ask STATES the target — "give me five
    // bears" is the task, not a leak (publicValuesFor says the same on the
    // spoken side).
    // A subitize board cannot be tapped and its answer is spoken: an instruction that sends the
    // child to type, tap or count one by one names an answer channel the board does not have.
    const wrongChannel = challenge.type === 'subitize'
      && /\b(type|typing|tap|tapping|touch|point|count (each|them|one)|one by one)\b/i.test(challenge.instruction ?? '');
    if (wrongChannel
      || (challenge.type !== 'give_me_n' && challenge.type !== 'build_n' && leak.test(challenge.instruction ?? ''))) {
      const fallbackAsk: Record<string, string> = {
        recount_moved: `Count the ${objectWordForBoard}. Then watch them move!`,
        take_away: 'Take some away. How many are left?',
        add_more: 'Put more on the board. How many altogether?',
        name_numeral: `Count the ${objectWordForBoard}. Tap the number that tells how many.`,
        count_all: `Can you count all the ${objectWordForBoard}?`,
        subitize: 'How many do you see right away?',
        subitize_perceptual: 'How many do you see?',
        count_on: 'Count on to find how many altogether!',
        group_count: 'Count the groups — how many altogether?',
        compare: 'Which group has more? Count it!',
      };
      challenge.instruction = fallbackAsk[challenge.type] ?? `Can you count the ${objectWordForBoard}?`;
    }
  };

  // Which side the bigger compare group is drawn on: half the boards each way, shuffled. When it was
  // always drawn first, "how many in the group with more" was answered by the left group (CNB-2).
  const compareTotal = (data.challenges as Array<{ type: string }>).filter((c) => c.type === 'compare').length;
  const firstSideCount = Math.random() < 0.5 ? Math.ceil(compareTotal / 2) : Math.floor(compareTotal / 2);
  const largerFirst = Array.from({ length: Math.max(1, compareTotal) }, (_, i) => i < firstSideCount)
    .map((v) => ({ v, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .map(({ v }) => v);
  // The two group sizes: larger 4-8, smaller 2-4 fewer. Handed out without repeats — drawn per board, about
  // half of five-board sessions asked the same comparison twice.
  const comparePairs = [4, 5, 6, 7, 8]
    .flatMap((larger) => [2, 3, 4].filter((gap) => larger - gap >= 1).map((gap) => ({ larger, smaller: larger - gap })))
    .map((pair) => ({ pair, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .map(({ pair }) => pair);
  let compareIndex = 0;

  let previousAddStart: number | null = null;
  for (const challenge of data.challenges) {
    // Validate arrangement
    if (!validArrangements.includes(challenge.arrangement)) {
      challenge.arrangement = 'scattered';
    }

    if (challenge.type === 'count_on') {
      const pair = countOnPairs[countOnIndex % countOnPairs.length];
      countOnIndex += 1;
      challenge.startFrom = pair.startFrom;
      challenge.count = pair.total;
    }

    // group_count: force 2-3 groups of 2-5 objects for reasonable layout
    if (challenge.type === 'group_count') {
      challenge.arrangement = 'groups';
      const validGroupSizes = [2, 3, 4, 5];
      const gs = validGroupSizes.includes(challenge.groupSize)
        ? challenge.groupSize
        : validGroupSizes[Math.floor(Math.random() * validGroupSizes.length)];
      const numGroups = Math.random() < 0.5 ? 2 : 3;
      challenge.groupSize = gs;
      challenge.count = gs * numGroups;
      // The lesson named a step: count by it, as far as its window reaches.
      if (groupCounts.length > 0 && groupStep) {
        challenge.groupSize = groupStep;
        challenge.count = groupStep * groupCounts[groupIndex % groupCounts.length];
        groupIndex += 1;
      }
    }

    // name_numeral: code owns the count, the answer and the ask. Zero is a real board here.
    if (challenge.type === 'name_numeral') {
      challenge.count = numeralCounts[numeralIndex % numeralCounts.length] ?? 0;
      numeralIndex += 1;
      challenge.targetAnswer = challenge.count;
      challenge.instruction = `Count the ${objectWordForBoard}. Tap the number that tells how many.`;
      // The model wrote these for a count code has since replaced ("count all ten" on a board of one, "this empty
      // tank" on a board of seven), so code writes them: no number, no word for an empty board.
      challenge.hint = 'Touch them as you count. If there are none, find the number for none.';
      challenge.narration = `Count the ${objectWordForBoard}, then find the number that tells how many.`;
    }

    // compare: force 2 groups with different sizes so one is visibly "more"
    if (challenge.type === 'compare') {
      challenge.arrangement = 'groups';
      const { larger, smaller } = comparePairs[compareIndex % comparePairs.length];
      challenge.groupSize = larger;
      challenge.count = larger + smaller;
      challenge.targetAnswer = larger;
      challenge.compareGroups = largerFirst[compareIndex % largerFirst.length] ? [larger, smaller] : [smaller, larger];
      compareIndex += 1;
    }

    // Validate count (name_numeral's empty board is a count of 0 by design)
    if (challenge.type !== 'name_numeral' && (!challenge.count || challenge.count < 1)) {
      challenge.count = 5;
    }
    if (data.gradeBand === 'K' && challenge.count > 20) {
      challenge.count = 20;
    }
    if (challenge.count > 30) {
      challenge.count = 30;
    }

    // Pre-K perceptual subitize: clamp count to [1, 3] and constrain arrangement.
    // Also sanitize any digit characters from student-facing strings — the UI
    // contract for this mode is that NO numerals appear anywhere.
    if (challenge.type === 'subitize_perceptual') {
      if (challenge.count < 1) challenge.count = 1;
      if (challenge.count > 3) challenge.count = 3;
      if (challenge.arrangement !== 'scattered' && challenge.arrangement !== 'groups') {
        challenge.arrangement = 'scattered';
      }
      const stripDigits = (s: string) =>
        (s ?? '').replace(/[0-9]/g, '').replace(/\s{2,}/g, ' ').trim() || 'How many do you see?';
      challenge.instruction = stripDigits(challenge.instruction);
      challenge.hint = stripDigits(challenge.hint);
      challenge.narration = stripDigits(challenge.narration);
    }

    // ── The K counting-out family: CODE owns the relationship between what is
    // on the board, what changes, and the answer — the model owns only the
    // board's SIZE, which is where the topic scope lives. That split keeps a
    // "counting to five" lesson honest while making a leak structurally
    // impossible: the model is never told the number it would recite.
    // The ask speaks `changeBy` aloud, so the draw refuses a change equal to
    // the answer ("take away three… three left" recites it).
    if (challenge.type === 'give_me_n') {
      const request = giveRequests.length > 0
        ? giveRequests[giveIndex % giveRequests.length]
        : 1;
      giveIndex += 1;
      // Ask for fewer than the pile holds — handing over the whole board is not
      // producing a set (the script's build gate drops that item).
      const pile = Math.min(givePileCap, Math.max(request + 2, challenge.count));
      challenge.count = Math.max(request + 2, pile);
      challenge.targetAnswer = request;
      challenge.instruction = `Give me ${numberWordFor(request)} ${objectWordForBoard}.`;
    }
    if (challenge.type === 'build_n') {
      const request = buildRequests.length > 0 ? buildRequests[buildIndex % buildRequests.length] : 3;
      buildIndex += 1;
      // Nothing is drawn: the scene starts empty and the child makes the set.
      challenge.count = request;
      challenge.targetAnswer = request;
      challenge.arrangement = 'scattered';
      challenge.instruction = `Put ${numberWordFor(request)} ${objectWordForBoard} ${buildPlaceFor(objectWordForBoard).place}.`;
    }
    if (challenge.type === 'recount_moved') {
      if (movedCounts.length > 0) {
        challenge.count = movedCounts[movedIndex % movedCounts.length];
        movedIndex += 1;
      }
      challenge.targetAnswer = challenge.count;
      challenge.sizeChange = movedSizes[(movedIndex - 1 + movedSizes.length) % movedSizes.length];
      // A tidy start makes the move visible; the component scatters them after.
      challenge.arrangement = 'line';
      challenge.instruction = `Count the ${objectWordForBoard}. Then watch them move!`;
    }
    if (challenge.type === 'take_away') {
      const start = Math.max(3, challenge.count);
      let delta = 1 + Math.floor(Math.random() * Math.min(MAX_CHANGE, start - 1));
      // Step off a change that equals the answer without leaving 1..MAX_CHANGE (6 take away 3 became 4).
      if (start - delta === delta) delta = delta + 1 <= Math.min(MAX_CHANGE, start - 1) ? delta + 1 : Math.max(1, delta - 1);
      challenge.count = start;
      challenge.changeBy = delta;
      challenge.targetAnswer = start - delta;
      challenge.instruction = changeInstruction('take_away', delta);
    }
    if (challenge.type === 'add_more') {
      // The model's count is the FINAL total (that is what the topic bound
      // caps); code splits it into what starts on the board and what is added.
      const total = Math.max(3, challenge.count);
      // Prefer a start unlike the previous board's: the model's totals usually climb by one, and a
      // random change then gave neighbours the same start in most sessions — the saved-observation
      // contrast, present by chance and so unavailable as a deliberate one.
      const changes = Array.from({ length: Math.min(MAX_CHANGE, total - 1) }, (_, k) => k + 1);
      const freshStart = changes.filter((d) => total - d !== previousAddStart);
      const pool = freshStart.length ? freshStart : changes;
      const delta = pool[Math.floor(Math.random() * pool.length)];
      previousAddStart = total - delta;
      challenge.count = total - delta;
      challenge.changeBy = delta;
      challenge.targetAnswer = total;
      challenge.instruction = changeInstruction('add_more', delta);
    }

    // Force targetAnswer = count (except compare, where targetAnswer = larger group)
    if (['count_all', 'group_count', 'count_on', 'subitize', 'subitize_perceptual', 'name_numeral'].includes(challenge.type)) {
      challenge.targetAnswer = challenge.count;
    }

    guardInstructionLeak(challenge);

    // Ensure groupSize exists when arrangement is 'groups'
    if (challenge.arrangement === 'groups' && !challenge.groupSize) {
      challenge.groupSize = Math.min(5, challenge.count);
    }
  }

  // ── Fallback if empty ──
  if (data.challenges.length === 0) {
    const fallbackType = evalConstraint?.allowedTypes[0] ?? 'count_all';
    const fallbacks: Record<string, { type: string; count: number; arrangement: string; instruction: string; targetAnswer: number; hint: string; narration: string; groupSize?: number; compareGroups?: number[]; startFrom?: number; changeBy?: number; sizeChange?: 'bigger' | 'smaller' }> = {
      count_all: { type: 'count_all', count: 5, arrangement: 'scattered', instruction: `Can you count all the ${data.objects?.type || 'stars'}?`, targetAnswer: 5, hint: 'Touch each one as you count!', narration: "Let's count together! Touch each one as you count." },
      subitize: { type: 'subitize', count: 4, arrangement: 'scattered', instruction: 'How many do you see right away?', targetAnswer: 4, hint: 'Look at the whole group — how many?', narration: "Look carefully — how many do you see without counting?" },
      subitize_perceptual: { type: 'subitize_perceptual', count: 2, arrangement: 'scattered', instruction: 'How many do you see?', targetAnswer: 2, hint: 'Look quickly — how many?', narration: 'Look carefully. How many do you see?' },
      count_on: { type: 'count_on', count: 8, arrangement: 'scattered', instruction: 'There are 5 already. Count on to find the total!', targetAnswer: 8, hint: 'Start from 5 and keep counting: 6, 7, 8...', narration: "Some are already counted. Count on from there!", startFrom: 5 },
      group_count: { type: 'group_count', count: 8, arrangement: 'groups', instruction: 'Count the groups! How many altogether?', targetAnswer: 8, hint: 'Count each group, then add them up!', narration: "Let's count by groups!", groupSize: 4 },
      give_me_n: { type: 'give_me_n', count: 8, arrangement: 'scattered', instruction: `Give me four ${data.objects?.type || 'stars'}.`, targetAnswer: 4, hint: 'Count out loud as you touch each one.', narration: 'Count them out one at a time.' },
      build_n: { type: 'build_n', count: 4, arrangement: 'scattered', instruction: `Put four ${data.objects?.type || 'stars'} ${buildPlaceFor(data.objects?.type || 'stars').place}.`, targetAnswer: 4, hint: 'Count each one as you put it in.', narration: 'Make a set of your own.' },
      recount_moved: { type: 'recount_moved', count: 5, arrangement: 'line', instruction: `Count the ${data.objects?.type || 'stars'}. Then watch them move!`, targetAnswer: 5, hint: 'Moving them does not change how many.', narration: 'They moved — but how many are there now?', sizeChange: 'bigger' },
      name_numeral: { type: 'name_numeral', count: 4, arrangement: 'scattered', instruction: `Count the ${data.objects?.type || 'stars'}. Tap the number that tells how many.`, targetAnswer: 4, hint: 'Touch each one as you count.', narration: 'Count them, then find the number.' },
      take_away: { type: 'take_away', count: 6, changeBy: 2, arrangement: 'scattered', instruction: `Take away two ${data.objects?.type || 'stars'}. How many are left?`, targetAnswer: 4, hint: 'Count only the ones still on the board.', narration: 'Take some away, then count what is left.' },
      add_more: { type: 'add_more', count: 4, changeBy: 2, arrangement: 'scattered', instruction: `Put two more ${data.objects?.type || 'stars'} on the board. How many altogether?`, targetAnswer: 6, hint: 'Count on from the ones already there.', narration: 'Put more on, then count them all.' },
      compare: { type: 'compare', count: 11, arrangement: 'groups', instruction: 'Which group has more?', targetAnswer: 7, hint: 'Count each group and compare!', narration: "Which side has more? Let's find out!", groupSize: 7, compareGroups: [4, 7] },
    };
    console.log(`[CountingBoard] No valid challenges — using ${fallbackType} fallback`);
    data.challenges = [{ id: 'c1', ...fallbacks[fallbackType] ?? fallbacks.count_all }];
  }

  // ── Validated teaching move: code rewrites one board; the key is recomputed from what it renders.
  // Applied only when every board is the mode the move was planned for.
  let learningAdaptation: CountingBoardData['learningAdaptation'];
  const boards = data.challenges as CountingBoardData['challenges'];
  if (move && pinnedType && boards.every((c) => c.type === pinnedType)) {
    const selected = move === 'contrast_same_start_different_change'
      ? (pinnedType === 'take_away' || pinnedType === 'add_more'
        ? selectSameStartContrast(boards, move as CountingBoardChangeMove, scopeCeiling) : null)
      : move === 'count_on_exactly_one_more' && pinnedType === 'count_on'
        ? selectOneMoreCountOn(boards, move as CountingBoardCountOnMove) : null;
    if (selected) {
      data.challenges = selected.challenges.map((c, i) => {
        if (c === boards[i]) return c;
        const next = { ...c };
        if (next.type === 'take_away' || next.type === 'add_more') next.instruction = changeInstruction(next.type, next.changeBy as number);
        guardInstructionLeak(next);
        return next;
      });
      learningAdaptation = stampAdaptation(move as CountingBoardChangeMove | CountingBoardCountOnMove, selected);
    }
  }
  if (learningAdaptation) data.learningAdaptation = learningAdaptation;

  // Enable group circles if any challenge uses groups (compare or group_count)
  const hasGroupChallenges = data.challenges.some(
    (c: { type: string }) => c.type === 'compare' || c.type === 'group_count'
  );
  if (hasGroupChallenges && data.showOptions) {
    data.showOptions.showGroupCircles = true;
  }

  // ── Pedagogical defaults for the untiered / mixed-mode path ──
  // When a support tier is active (single pinned mode) the block below owns
  // showOptions. Otherwise the values come straight from flash-lite, which is
  // unreliable here: showOptions is ONE global object but the prompt gives
  // per-type guidance, so a mixed board (count_all + subitize + ...) gets
  // contradictory instructions for a single field and can silently drop the
  // per-object cardinality tags — the student taps to count but no number
  // appears on each object. Code owns these core counting scaffolds instead.
  if (!tierScaffold) {
    if (!data.showOptions) {
      data.showOptions = {
        showRunningCount: true,
        showGroupCircles: hasGroupChallenges,
        highlightOnTap: true,
        showLastNumber: true,
      };
    }
    // The per-object counter is the count_all cardinality scaffold; the tap ring
    // is always on. Both are inert in subitize modes (no tapping), so forcing
    // them on here is safe across a mixed board. showRunningCount is left as-is
    // (its "N / total" tally exposes the target, so we don't force it on).
    data.showOptions.showLastNumber = true;
    data.showOptions.highlightOnTap = true;
  }

  // ── Apply the support-tier structure deterministically (code owns the SUPPORT
  // structure; the LLM only chose counts/arrangements). Withdraws scaffolds as the
  // tier hardens — never alters the counts. Runs AFTER the group-circle enable so
  // a 'hard' tier can withdraw the rings. ──
  if (tierScaffold && pinnedType) {
    if (!data.showOptions) {
      data.showOptions = { showRunningCount: true, showGroupCircles: false, highlightOnTap: true, showLastNumber: true };
    }
    data.showOptions.showRunningCount = tierScaffold.showRunningCount;
    data.showOptions.showLastNumber = tierScaffold.showLastNumber;
    // Grouping rings are the support lever for group_count/compare only.
    if (pinnedType === 'group_count' || pinnedType === 'compare') {
      data.showOptions.showGroupCircles = tierScaffold.showGroupCircles;
    }
    // Arrangement is the tracking/perception lever for count + subitize. group_count
    // and compare own 'groups' structurally, so the tier never overrides them.
    if (
      tierScaffold.arrangement &&
      (pinnedType === 'count_all' || pinnedType === 'count_on' || pinnedType === 'name_numeral' ||
        pinnedType === 'subitize' || pinnedType === 'subitize_perceptual')
    ) {
      // subitize_perceptual is clamped to scattered/groups upstream — only relax it
      // toward 'scattered', never to 'line' (its hand-image UI assumes 1-3 scattered).
      const arr = tierScaffold.arrangement;
      for (const ch of data.challenges as Array<{ type: string; arrangement: string }>) {
        if (ch.type !== pinnedType) continue;
        if (pinnedType === 'subitize_perceptual' && arr !== 'scattered') continue;
        ch.arrangement = arr;
      }
    }
    console.log(`[CountingBoard] Support tier "${supportTier}" on mode "${pinnedType}" → runningCount=${data.showOptions.showRunningCount}, lastNumber=${data.showOptions.showLastNumber}, groupCircles=${data.showOptions.showGroupCircles}, arrangement=${tierScaffold.arrangement ?? 'varied'}`);
  }

  // Final summary log
  const typeBreakdown = (data.challenges as Array<{ type: string }>).map((c: { type: string }) => c.type).join(', ');
  console.log(`[CountingBoard] Final: ${data.challenges.length} challenge(s) → [${typeBreakdown}]`);

  // Apply explicit config overrides
  if (config) {
    // An explicit objectType replaces the whole objects block: carrying a
    // themed emoji/word over onto a different type would draw trucks and say
    // "bears". `custom` from config has no triple to validate, so it is refused
    // rather than rendered as ⬤ / "objects".
    if (config.objectType !== undefined && config.objectType !== 'custom') {
      data.objects = { type: config.objectType };
    }
    if (config.gradeBand !== undefined) data.gradeBand = config.gradeBand;
    // arrangement/groupSize overrides apply per-challenge as defaults.
    //
    // `config.count` is deliberately NOT one of them. The manifest stamps
    // `config.count` on every block as "number of problems to generate"
    // (gemini-manifest.ts, same field ten-frame receives), and until
    // 2026-09-03 this loop read it as the per-challenge OBJECT count: a K
    // "Counting objects to 10" lesson shipped seven challenges of exactly
    // five bears (lesson-bench package …122953-hxav, found in the rail). The
    // instance count is owned by the per-mode table (resolveCount) and the
    // object counts by the topic scope + grade band above — the manifest's
    // number is neither, so it is ignored here.
    if (config.arrangement !== undefined || config.groupSize !== undefined) {
      for (const challenge of data.challenges) {
        // A compare board's two groups and their sizes are its task and its answer key.
        if (challenge.type === 'compare') continue;
        if (config.arrangement !== undefined) challenge.arrangement = config.arrangement;
        if (config.groupSize !== undefined) challenge.groupSize = config.groupSize;
      }
    }
  }

  return data;
};
