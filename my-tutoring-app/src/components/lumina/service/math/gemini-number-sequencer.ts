import { NUMBER_SEQUENCER_TYPE_DOCS } from '../../primitives/visual-primitives/math/numberSequencerModes';
import { sequencerChallengeValid } from '../../primitives/visual-primitives/math/numberSequencerDomain';
import { Type, Schema } from "../aiProvider/aiTypes";
import type {
  NumberSequencerChallenge,
  NumberSequencerData,
} from "../../primitives/visual-primitives/math/NumberSequencer";
import { ai } from "../geminiClient";
import type { GenerationContext } from "../generation/generationContext";
import {
  resolveEvalModes,
  constrainChallengeTypeEnum,
  buildModeConstraintSection,
} from "../evalMode";
import { resolvePedagogicalScope, buildScopePromptSection } from "../scopeContext";
import { resolveObjectiveRange } from "../objectiveNumberWindow";

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS = NUMBER_SEQUENCER_TYPE_DOCS;

type ChallengeType =
  | 'count-from'
  | 'spot-error'
  | 'before-after'
  | 'order-cards'
  | 'fill-missing'
  | 'decade-fill';

// ---------------------------------------------------------------------------
// Within-mode difficulty = structural SUPPORT tier (config.difficulty)
// ---------------------------------------------------------------------------
// The two-field contract (same as counting-board / ten-frame): config.targetEvalMode
// says WHICH skill (task identity, matched to the objective by the manifest);
// config.difficulty says how much on-workspace SUPPORT the student gets while doing
// it ('easy' = max scaffolding, 'hard' = min). The tier is per-component. It NEVER
// changes the numbers or the range: rangeMin/rangeMax and the pedagogical scope own
// magnitude. A harder tier withdraws the CPA dot model + number-line reference and
// adds STRUCTURAL load (more blanks / more cards / a cross-hundred decade boundary),
// never a bigger number. See memory: structural-difficulty-not-numeric.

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
  /** CPA dot model under each number — the concrete representation lever (#3). */
  showDotArrays: boolean;
  /** Number-line tick reference — the perception/tracking lever (#1). */
  showNumberLine: boolean;
  /** Target structural load: how many blanks/slots/cards/missing-decades.
   *  Code enforces this via correctAnswers.length / sequence.length, NEVER by
   *  changing the magnitude of any number. null = leave the LLM's choice. */
  structuralCount: number | null;
  /** Prompt guidance describing the scaffolding level at this tier. */
  promptLines: string[];
}

/**
 * Resolve the on-workspace support structure for a tier on a pinned challenge type.
 * Support is withdrawn as the tier hardens (CPA dots → number line → bare), and the
 * structural load grows (more blanks/cards) — the SAME task, never a bigger number,
 * never a different mode.
 */
function resolveSupportStructure(pinnedType: ChallengeType, tier: SupportTier): SupportScaffold {
  // Default CPA/perception levers: easy = both on, medium = number line only,
  // hard = both off. (decade-fill keeps a thinner number-line ladder — see below.)
  let showDotArrays = tier === 'easy';
  let showNumberLine = tier !== 'hard';
  let structuralCount: number | null = null;

  const promptLines: string[] = [
    `Support tier: ${tier.toUpperCase()} — this sets on-workspace SCAFFOLDING + STRUCTURAL load only (${tier === 'easy' ? 'maximum support: the dot model and number line help the student see and track the sequence' : tier === 'medium' ? 'moderate support: only the number line remains; the student tracks the values themselves' : 'minimum support: no dot model, no number line; the student reasons from the numbers alone'}). Keep every number within the pedagogical scope and the per-mode range; a harder tier NEVER means bigger numbers — only less on-screen help and more structural load (more blanks/cards, a harder boundary).`,
  ];

  switch (pinnedType) {
    case 'count-from':
      structuralCount = tier === 'easy' ? 3 : tier === 'medium' ? 4 : 5;
      promptLines.push(
        tier === 'easy'
          ? `Give EXACTLY ${structuralCount} continuation values in correctAnswers. The instruction NAMES the strategy and models ONE step — the first continuation value and nothing after it (e.g. starting at 3: "Start at 3. The next number is 4. Keep counting."). NEVER write the remaining continuation values in the instruction; those are what the student has to produce. Forward counting only.`
          : tier === 'medium'
            ? `Give EXACTLY ${structuralCount} continuation values in correctAnswers. The instruction states the task only ("Keep counting forward from N") without modelling the steps.`
            : `Give EXACTLY ${structuralCount} continuation values in correctAnswers. Bare instruction ("Continue the count"); for Grade 1 you may count backward to add structural load. Never enlarge the numbers beyond scope.`,
      );
      break;
    case 'spot-error':
      structuralCount = tier === 'easy' ? 5 : tier === 'medium' ? 6 : 7;
      promptLines.push(
        `Provide a correct forward count with EXACTLY ${structuralCount} consecutive numbers. `
        + `Code will replace one interior value; do not choose, reveal, or style the wrong position yourself.`,
      );
      break;
    case 'before-after':
      // Structural axis is thin here (always a 2-cell sequence, 1 blank), so lean
      // on CPA + instruction. structuralCount stays 1 (the single adjacent blank).
      structuralCount = 1;
      promptLines.push(
        tier === 'easy'
          ? `Keep the single blank. The instruction should cue the DIRECTION explicitly ("What number comes right BEFORE 8? Count back one.").`
          : tier === 'medium'
            ? `Keep the single blank. Neutral instruction ("What number is missing?") — no direction-counting cue.`
            : `Keep the single blank. Bare prompt only; the student infers the adjacency relationship unaided.`,
      );
      break;
    case 'order-cards':
      structuralCount = tier === 'easy' ? 3 : tier === 'medium' ? 4 : 6;
      promptLines.push(
        `Provide EXACTLY ${structuralCount} cards (sequence has ${structuralCount} numbers, correctAnswers is the same ${structuralCount} sorted ascending). `
        + (tier === 'easy'
          ? 'Smaller, easy-to-order set.'
          : tier === 'hard'
            ? 'A larger set to order; no dot model or number line to lean on.'
            : 'A moderate set.'),
      );
      break;
    case 'fill-missing':
      structuralCount = tier === 'easy' ? 1 : tier === 'medium' ? 2 : 3;
      promptLines.push(
        tier === 'easy'
          ? `Use EXACTLY 1 blank (one null; correctAnswers has 1 value).`
          : tier === 'medium'
            ? `Use EXACTLY 2 blanks (two nulls; correctAnswers has 2 values). Keep the two blanks NON-ADJACENT so each is solved from its own neighbours.`
            : `Use EXACTLY 3 blanks (three nulls; correctAnswers has 3 values). Spread the blanks out (non-adjacent) so the student reconstructs more of the pattern unaided.`,
      );
      break;
    case 'decade-fill':
      // decade-fill is symbolic; keep a thinner CPA ladder (no dots — too many),
      // number line only as the easy/medium aid, withdrawn at hard.
      showDotArrays = false;
      showNumberLine = tier !== 'hard';
      structuralCount = tier === 'easy' ? 1 : tier === 'medium' ? 2 : 3;
      promptLines.push(
        tier === 'easy'
          ? `Use EXACTLY 1 missing decade (one null; correctAnswers has 1 value). Keep the chart visible so the surrounding decades support the answer.`
          : tier === 'medium'
            ? `Use EXACTLY 2 missing decades (two nulls; correctAnswers has 2 values), NON-ADJACENT so the visible decades around each still support it.`
            : `Use EXACTLY 3 missing decades (three nulls; correctAnswers has 3 values), non-adjacent, and spread across the visible range (≤ 100 — never beyond the grade ceiling). Keep at least one non-adjacent visible decade between gaps so visible decades never trivially reveal the missing ones.`,
      );
      break;
  }

  return { showDotArrays, showNumberLine, structuralCount, promptLines };
}

// ---------------------------------------------------------------------------
// Base schema (all challenge types)
// ---------------------------------------------------------------------------

const numberSequencerSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Title for the sequencing activity (e.g., 'What Comes Next?', 'Fill in the Missing Numbers!')"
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
            description: "Unique challenge ID (e.g., 'seq1', 'seq2')"
          },
          type: {
            type: Type.STRING,
            description: "Challenge type: 'fill-missing' (complete pattern gaps), 'before-after' (identify adjacent numbers), 'order-cards' (sequence a set of numbers), 'count-from' (continue counting from value), 'spot-error' (identify one wrong number), 'decade-fill' (cross decade boundaries)"
          },
          instruction: {
            type: Type.STRING,
            description: "Student-facing instruction, warm and encouraging (e.g., 'Can you fill in the missing number?')"
          },
          sequence: {
            type: Type.ARRAY,
            items: {
              type: Type.NUMBER,
              nullable: true,
              description: "A number in the sequence, or null for a blank the student must fill"
            },
            description: "The number sequence with nulls representing blanks. For order-cards: all numbers present but shuffled."
          },
          correctAnswers: {
            type: Type.ARRAY,
            items: {
              type: Type.NUMBER
            },
            description: "The correct answers. For fill-missing/before-after/decade-fill: the numbers that go in the blanks. For order-cards: the correctly sorted sequence. For count-from: the expected continuation numbers. For spot-error: code replaces this with the value that repairs the wrong position."
          },
          startNumber: {
            type: Type.NUMBER,
            description: "For count-from challenges: the number to start counting from"
          },
          direction: {
            type: Type.STRING,
            description: "For count-from challenges: 'forward' or 'backward'"
          },
          rangeMin: {
            type: Type.NUMBER,
            description: "Minimum number in the range for this challenge"
          },
          rangeMax: {
            type: Type.NUMBER,
            description: "Maximum number in the range for this challenge"
          }
        },
        required: ["id", "type", "instruction", "sequence", "correctAnswers", "rangeMin", "rangeMax"]
      },
      description: "Array of 4-6 progressive challenges"
    },
    gradeBand: {
      type: Type.STRING,
      description: "Grade band: 'K' for Kindergarten, '1' for Grade 1"
    },
    showNumberLine: {
      type: Type.BOOLEAN,
      description: "Whether to show a number line visual aid alongside the sequence"
    },
    showDotArrays: {
      type: Type.BOOLEAN,
      description: "Whether to show dot array representations for each number"
    }
  },
  required: ["title", "description", "challenges", "gradeBand", "showNumberLine", "showDotArrays"]
};

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

type NumberSequencerConfig = {
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * Second axis of the two-field contract: targetEvalMode = which skill,
   * difficulty = how much on-screen scaffolding + structural load within it.
   * NEVER changes the numbers or the range.
   */
  difficulty?: string;
  challengeCount?: number;
  gradeBand?: 'K' | '1';
  /** Optional explicit numeric scope; skips topic/intent range resolution. */
  numberRange?: { min: number; max: number };
  /** Target eval mode from the IRT calibration system. Constrains which challenge types to generate. */
  targetEvalMode?: string;
  /** Intent or title from the manifest item. */
  intent?: string;
  /** Learning objective this component serves (injected by flattenManifestToLayout). */
  objectiveText?: string;
  /** Bloom's verb for the objective. */
  objectiveVerb?: string;
};

// ---------------------------------------------------------------------------
// Topic/intent numeric scope resolver (Tier 2 topic-fidelity fix)
// ---------------------------------------------------------------------------

const numberSequencerRangeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    hasExplicitRange: {
      type: Type.BOOLEAN,
      description: 'True only when topic/objective/intent explicitly names or clearly implies the numeric values this activity should use',
    },
    min: {
      type: Type.NUMBER,
      description: 'Smallest student-facing value requested by the lesson scope',
    },
    max: {
      type: Type.NUMBER,
      description: 'Largest student-facing value requested by the lesson scope; never above 120',
    },
  },
  required: ['hasExplicitRange', 'min', 'max'],
};

async function resolveNumberSequencerRange(
  topic: string,
  objectiveText: string | undefined,
  intent: string | undefined,
): Promise<{ min: number; max: number } | null> {
  try {
    const result = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: `Resolve the numeric scope for one Grade-1 NUMBER SEQUENCER activity.

TOPIC: "${topic}"
${objectiveText ? `LEARNING OBJECTIVE: "${objectiveText}"\n` : ''}${intent ? `COMPONENT INTENT: "${intent}"\n` : ''}
Return hasExplicitRange=true ONLY when the lesson content itself names or clearly implies a numeric bound/window (examples: "within 20" -> 1..20; "count to 120" -> 1..120; "use 101 through 120" -> 101..120).
- Do NOT treat the words "Grade 1", challenge counts, dates, IDs, or generic "number practice" as numeric scope.
- Number-sequencer values are positive whole numbers. Clamp min to at least 1 and max to at most 120.
- If there is no explicit lesson range, return hasExplicitRange=false, min=1, max=100.`,
      config: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: numberSequencerRangeSchema,
      },
    });
    if (!result.text) return null;
    const parsed = JSON.parse(result.text) as {
      hasExplicitRange?: unknown;
      min?: unknown;
      max?: unknown;
    };
    if (parsed.hasExplicitRange !== true) return null;
    const min = Math.max(1, Math.round(Number(parsed.min)));
    const max = Math.min(120, Math.round(Number(parsed.max)));
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return null;
    return { min, max };
  } catch (error) {
    console.warn('[NumberSequencer] topic range resolution failed:', error);
    return null;
  }
}

/** Kindergarten normally stays within 20, except when this objective explicitly names 100. */
function kindergartenObjectiveNames100(...signals: Array<string | undefined>): boolean {
  return signals.some((signal) => /\b(?:100|one[ -]hundred)\b/i.test(signal ?? ''));
}

/**
 * The lesson names counting BACK ("count backwards from 10 to 0", "count forward and backward within 5",
 * "count down"). At K the generator used to count forward only, so these objectives (COUNT001-02-H, OPS001-03-A)
 * got a different skill. Exported for the window tests.
 */
export function lessonNamesCountingBack(...signals: Array<string | undefined>): boolean {
  return signals.some((signal) =>
    /\bcount(?:s|ing)?\s+(?:back|backwards?|down)\b|\bbackwards?\b|\bcount\s*down\b|\bcountdown\b/i.test(signal ?? ''));
}

/** Most continuation values one count-from challenge may ask for (the domain's key gate allows 6). */
const MAX_COUNT_RUN = 6;

/**
 * A count-back run that ends exactly on `end`: start at `end + length`, say each number down to `end`.
 * A run that ends on the window's floor is how "count back to 0" reaches 0.
 */
export function countBackRun(
  end: number,
  length: number,
  id: string,
): NumberSequencerChallenge {
  const n = Math.max(1, Math.min(MAX_COUNT_RUN, length));
  const start = end + n;
  const answers = Array.from({ length: n }, (_, i) => start - 1 - i);
  return {
    id, type: 'count-from', instruction: `Count back from ${start}!`, sequence: [start], correctAnswers: answers,
    rangeMin: end, rangeMax: start, startNumber: start, direction: 'backward',
  };
}

// ---------------------------------------------------------------------------
// order-cards presentation: the pool must actually be OUT of order
// ---------------------------------------------------------------------------
// For order-cards the presented pool IS the whole task. If it arrives sorted —
// or as a ROTATION of sorted, where every card is already beside its neighbour
// except at one seam — the student solves it from layout instead of number
// sense, and the render reads as a bug ("the first number is stuck at the end").
// Neither the LLM's own shuffle nor a fixed rotation can be trusted, so code
// owns the presentation deterministically.

/** FNV-1a over the card values plus a salt — same cards always shuffle the same way. */
function hashPool(values: number[], salt: number): number {
  let h = (0x811c9dc5 ^ salt) >>> 0;
  for (const v of values) {
    h = (h ^ (v + 0x9e3779b9)) >>> 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t = (t ^ (t + Math.imul(t ^ (t >>> 7), t | 61))) >>> 0;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * How solved does this presentation already look?
 * `fixed`      — cards already sitting in their answer position (0 = derangement).
 * `longestRun` — longest stretch of cards that are already consecutive AND adjacent,
 *                in EITHER direction (a rotation of a sorted set scores n-1 here;
 *                sorted or fully reversed scores n — reversed reads just as easily).
 */
function presentationDisorder(pool: number[], sorted: number[]): { fixed: number; longestRun: number } {
  const rank = new Map<number, number>();
  sorted.forEach((v, i) => { if (!rank.has(v)) rank.set(v, i); });

  let fixed = 0;
  for (let i = 0; i < pool.length; i++) if (pool[i] === sorted[i]) fixed++;

  let longestRun = pool.length > 0 ? 1 : 0;
  let run = 1;
  for (let i = 1; i < pool.length; i++) {
    const prev = rank.get(pool[i - 1]);
    const cur = rank.get(pool[i]);
    if (prev !== undefined && cur !== undefined && Math.abs(cur - prev) === 1) {
      run += 1;
      if (run > longestRun) longestRun = run;
    } else {
      run = 1;
    }
  }
  return { fixed, longestRun };
}

/** A presentation is acceptable only if nothing is pre-placed and no 3+ cards are already in a row. */
function isWellShuffled(pool: number[], sorted: number[]): boolean {
  if (pool.length < 3) return pool.join(',') !== sorted.join(',');
  const { fixed, longestRun } = presentationDisorder(pool, sorted);
  return fixed === 0 && longestRun <= 2;
}

/**
 * Deterministic shuffle of an ascending card set into a presentable pool.
 * Searches salted Fisher-Yates candidates for a derangement with no 3-card run;
 * falls back to the least-solved candidate seen if the bar is unreachable.
 */
function shuffleOrderCards(sorted: number[]): number[] {
  if (sorted.length < 2) return [...sorted];
  if (sorted.length === 2) return [sorted[1], sorted[0]];

  let best: number[] = [...sorted];
  let bestScore = Number.POSITIVE_INFINITY;

  for (let salt = 0; salt < 48; salt++) {
    const rnd = mulberry32(hashPool(sorted, salt));
    const candidate = [...sorted];
    for (let i = candidate.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [candidate[i], candidate[j]] = [candidate[j], candidate[i]];
    }
    if (isWellShuffled(candidate, sorted)) return candidate;
    const { fixed, longestRun } = presentationDisorder(candidate, sorted);
    const score = fixed * 10 + longestRun;
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// Blank placement: code owns WHICH slot is missing
// ---------------------------------------------------------------------------
// The K atlas found the blank in the SECOND slot on 10/10 fill-missing items
// (COUNT001-01-H) and "1, _, 3, 4" served two or three times in one session. Two
// independent causes, both a free choice nobody owned: flash-lite converges on
// blanking the slot right after the anchor, and the support-tier reshape re-blanked
// from a hardcoded `pos = 1` stride. A slot index is an enumerable field the model
// picks convergently, so code takes the choice - the /add-number-pool-service
// pattern applied to a position instead of a value.
//
// Derivability (contract R6) is what bounds the choice, not taste: with one blank
// the visible terms still fix the step from ANY slot, edges included, so every
// position is a legal problem. Two or three blanks stay non-adjacent so each is
// read from its own neighbours. decade-fill keeps its blanks ON the decade
// boundary (R5) - a blank moved off it leaves the student filling an ordinary
// successor and never crossing.

/** Slots whose value sits on a decade seam (...9 or ...0) - the decade-fill task. */
function decadeBoundaryIndices(full: number[]): number[] {
  return full
    .map((value, index) => ({ value, index }))
    .filter(({ value }) => value % 10 === 0 || value % 10 === 9)
    .map(({ index }) => index);
}

/**
 * `n` non-adjacent slots out of `length`, drawn uniformly.
 *
 * Picking n from the n-shorter list [0 .. length-n] and shifting the k-th pick by
 * k maps every combination of that list onto exactly one non-adjacent placement,
 * so consecutive blanks are impossible by construction rather than by rejection.
 */
function pickNonAdjacent(length: number, n: number): number[] {
  const highestStart = length - n;
  const picks = new Set<number>();
  while (picks.size < n) picks.add(Math.floor(Math.random() * (highestStart + 1)));
  return Array.from(picks).sort((a, b) => a - b).map((start, k) => start + k);
}

/** Pick at random from the candidates this session has blanked least often. */
function leastUsed(candidates: number[], usage: number[]): number {
  let fewest = Infinity;
  for (const index of candidates) fewest = Math.min(fewest, usage[index] ?? 0);
  const rarest = candidates.filter((index) => (usage[index] ?? 0) === fewest);
  return rarest[Math.floor(Math.random() * rarest.length)];
}

/**
 * Choose `want` blank slots, reduced to what the sequence can hold non-adjacently.
 * `preferred` (decade-fill) narrows the draw when it can be satisfied whole.
 *
 * `usage` counts how often each slot has already been blanked in THIS session. A
 * single blank goes to a least-used slot, which spreads the session across positions
 * instead of leaving it to five independent draws (five uniform draws over four slots
 * land on three positions only about half the time — the atlas asks for three).
 */
function chooseBlankIndices(
  length: number,
  want: number,
  preferred?: number[],
  usage: number[] = [],
): number[] {
  if (length <= 0 || want <= 0) return [];
  const n = Math.max(1, Math.min(want, Math.floor((length + 1) / 2)));
  const legal = (preferred ?? []).filter((index) => index >= 0 && index < length);
  if (legal.length > 0) {
    if (n === 1) return [leastUsed(legal, usage)];
    // Multi-blank on a seam: keep drawing until every blank lands on one, then
    // settle for a plain non-adjacent placement rather than loop forever.
    const wanted = new Set(legal);
    let candidate = pickNonAdjacent(length, n);
    for (let attempt = 0; attempt < 8 && !candidate.every((i) => wanted.has(i)); attempt++) {
      candidate = pickNonAdjacent(length, n);
    }
    return candidate;
  }
  if (n === 1) return [leastUsed(Array.from({ length }, (_, index) => index), usage)];
  return pickNonAdjacent(length, n);
}

/** Rebuild the complete value list a null-fill challenge is cut from. */
function reconstructFull(
  challenge: Pick<NumberSequencerChallenge, 'sequence' | 'correctAnswers'>,
): number[] | null {
  const answers = challenge.correctAnswers.filter((n): n is number => typeof n === 'number');
  const full: number[] = [];
  let next = 0;
  for (const value of challenge.sequence) {
    if (value === null) {
      if (next >= answers.length) return null;
      full.push(answers[next++]);
    } else if (typeof value === 'number') {
      full.push(value);
    }
  }
  return next === answers.length && full.length > 0 ? full : null;
}

/**
 * Re-cut a null-fill challenge's blanks at code-chosen slots. Every value is one
 * the challenge already carried, so no magnitude moves and the scope filters above
 * stay valid. The instruction was written before the slot was known, so an
 * instruction that names a value we just blanked is replaced rather than shipped:
 * the same leak channel as count-from, opened from the other end.
 */
function placeBlanks(
  challenge: NumberSequencerChallenge,
  want: number,
  usage: number[] = [],
): boolean {
  const full = reconstructFull(challenge);
  if (!full || full.length < 2) return false;
  const preferred = challenge.type === 'decade-fill' ? decadeBoundaryIndices(full) : undefined;
  const blanks = chooseBlankIndices(full.length, Math.max(1, want), preferred, usage);
  if (blanks.length === 0) return false;
  for (const index of blanks) usage[index] = (usage[index] ?? 0) + 1;

  const blanked = new Set(blanks);
  challenge.sequence = full.map((value, index) => (blanked.has(index) ? null : value));
  challenge.correctAnswers = blanks.map((index) => full[index]);

  const stated = statedNumbers(challenge.instruction ?? '');
  if (challenge.correctAnswers.some((answer) => stated.has(answer))) {
    challenge.instruction = challenge.correctAnswers.length > 1
      ? 'Can you find the missing numbers?'
      : 'Can you find the missing number?';
  }
  return true;
}

/**
 * Turn a correct model-authored count into an error-spotting item. Code owns the
 * wrong position and replacement, so neither can converge in the generation call.
 * Replacing one interior term with a value outside the correct run leaves exactly
 * one defensible tap: restoring correctAnswers[0] at wrongIndex makes the whole
 * line consecutive again.
 */
function placeSequenceError(
  challenge: NumberSequencerChallenge,
  range: { min: number; max: number },
  wantedLength: number | null,
  usage: number[],
): boolean {
  const availableWidth = Math.floor(range.max - range.min + 1);
  const length = Math.min(
    availableWidth,
    Math.max(5, Math.min(7, wantedLength ?? (challenge.sequence.length || 5))),
  );
  if (length < 5) return false;

  const authoredStart = challenge.sequence.find((value): value is number => Number.isInteger(value));
  const maxStart = Math.floor(range.max) - length + 1;
  const start = Math.max(Math.ceil(range.min), Math.min(maxStart, Math.round(authoredStart ?? range.min)));
  const correctLine = Array.from({ length }, (_, index) => start + index);
  const candidates = Array.from({ length: length - 2 }, (_, index) => index + 1);
  const wrongIndex = leastUsed(candidates, usage);
  usage[wrongIndex] = (usage[wrongIndex] ?? 0) + 1;

  const correctValue = correctLine[wrongIndex];
  const offset = length;
  const replacements = [correctValue + offset, correctValue - offset, range.max, range.min]
    .map((value) => Math.round(value))
    .filter((value) => value >= range.min && value <= range.max && !correctLine.includes(value));
  const wrongValue = replacements[0];
  if (wrongValue === undefined) return false;

  challenge.sequence = [...correctLine];
  challenge.sequence[wrongIndex] = wrongValue;
  challenge.correctAnswers = [correctValue];
  challenge.wrongIndex = wrongIndex;
  challenge.startNumber = start;
  challenge.direction = 'forward';
  challenge.instruction = 'Which printed number does not belong? Say that number.';
  return true;
}

function buildFallbackChallenge(
  type: ChallengeType,
  range: { min: number; max: number },
  ordinal = 0,
  direction: 'forward' | 'backward' = 'forward',
): NumberSequencerChallenge {
  // Zero is a legal floor: a K count-back lesson ends on 0 (COUNT001-02-H).
  const rangeLo = Math.max(0, Math.round(range.min));
  const hi = Math.max(rangeLo + 1, Math.round(range.max));
  const maxWindowStart = Math.max(rangeLo, hi - 4);
  // Walk the range in 5s and WRAP: saturating at maxWindowStart made every ordinal
  // past the top the same window, so a backfill could only ever offer 4 distinct
  // problems on a 1-20 range no matter how many duplicates it was replacing.
  const distinctStarts = Math.max(1, maxWindowStart - rangeLo + 1);
  const lo = rangeLo + ((ordinal * 5) % distinctStarts);
  const values = Array.from(
    { length: Math.min(5, hi - lo + 1) },
    (_, index) => lo + index,
  );
  const last = values[values.length - 1];
  const id = `fallback${ordinal + 1}`;

  switch (type) {
    case 'count-from':
      if (direction === 'backward') return countBackRun(lo, values.length - 1, id);
      return { id, type, instruction: `Count forward from ${lo}!`, sequence: [lo], correctAnswers: values.slice(1), rangeMin: lo, rangeMax: last, startNumber: lo, direction: 'forward' };
    case 'spot-error':
      return { id, type, instruction: 'Which printed number does not belong? Say that number.', sequence: values, correctAnswers: [], rangeMin: lo, rangeMax: last, startNumber: lo, direction: 'forward' };
    case 'before-after':
      return { id, type, instruction: `What number comes after ${lo}?`, sequence: [lo, null], correctAnswers: [lo + 1], rangeMin: lo, rangeMax: lo + 1 };
    case 'order-cards': {
      const sorted = values.slice(0, Math.max(2, Math.min(4, values.length)));
      const shuffled = shuffleOrderCards(sorted);
      return { id, type, instruction: 'Put these numbers in order!', sequence: shuffled, correctAnswers: sorted, rangeMin: sorted[0], rangeMax: sorted[sorted.length - 1] };
    }
    case 'decade-fill':
    case 'fill-missing': {
      const blankIndex = ordinal % values.length;
      const sequence: (number | null)[] = [...values];
      const answer = values[blankIndex];
      sequence[blankIndex] = null;
      return { id, type, instruction: 'Can you find the missing number?', sequence, correctAnswers: [answer], rangeMin: values[0], rangeMax: last };
    }
  }
}

function challengeValues(challenge: Pick<NumberSequencerChallenge, 'sequence' | 'correctAnswers' | 'startNumber'>): number[] {
  return [
    ...challenge.sequence.filter((n): n is number => typeof n === 'number'),
    ...challenge.correctAnswers.filter((n): n is number => typeof n === 'number'),
    ...(typeof challenge.startNumber === 'number' ? [challenge.startNumber] : []),
  ];
}

/**
 * The problem a challenge IS, independent of how it is presented: the mode, the
 * numbers involved, and (for count-from) which way the child counts. Two
 * fill-missing items on 1,2,3,4 that differ only in which slot is blank are one
 * problem to the student, and the same four order-cards in two shuffles are one
 * problem too.
 */
function windowSignature(
  challenge: Pick<
    NumberSequencerChallenge,
    'type' | 'sequence' | 'correctAnswers' | 'startNumber' | 'direction'
  >,
): string {
  const values = Array.from(new Set(challengeValues(challenge))).sort((a, b) => a - b);
  const backward = challenge.type === 'count-from' && challenge.direction === 'backward';
  return `${challenge.type}|${values.join(',')}${backward ? '|back' : ''}`;
}

// ---------------------------------------------------------------------------
// count-from instruction leak guard
// ---------------------------------------------------------------------------
// For count-from the visible terms ARE the stimulus (startNumber is stated by
// design), so the leak lives in the INSTRUCTION: an easy-tier prompt that models
// the whole run ("Start at 3, then say 4, 5, 6") ships the answer key in prose and
// leaves nothing for the student to produce. One modelled step is scaffolding; the
// complete continuation is not.

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
  nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30,
  forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
};

/**
 * Integer values an instruction states in the clear: digit runs plus standalone
 * number words. Hyphenated compounds are skipped rather than decomposed, so the
 * "one" in "twenty-one" never reads as a bare 1 and trips the guard falsely.
 */
function statedNumbers(instruction: string): Set<number> {
  const stated = new Set<number>();
  const digits = /\d+/g;
  let digitMatch: RegExpExecArray | null;
  while ((digitMatch = digits.exec(instruction)) !== null) {
    const value = Number(digitMatch[0]);
    if (Number.isInteger(value)) stated.add(value);
  }
  const lower = instruction.toLowerCase();
  const words = /[a-z]+/g;
  let wordMatch: RegExpExecArray | null;
  while ((wordMatch = words.exec(lower)) !== null) {
    const value = NUMBER_WORDS[wordMatch[0]];
    if (value === undefined) continue;
    const index = wordMatch.index;
    if (lower[index - 1] === '-' || lower[index + wordMatch[0].length] === '-') continue;
    stated.add(value);
  }
  return stated;
}

/** True when a count-from instruction already names EVERY continuation value. */
function instructionLeaksAnswers(
  challenge: Pick<NumberSequencerChallenge, 'type' | 'instruction' | 'correctAnswers'>,
): boolean {
  if (challenge.type !== 'count-from') return false;
  const answers = (challenge.correctAnswers ?? []).filter((n): n is number => typeof n === 'number');
  if (answers.length === 0) return false;
  const stated = statedNumbers(challenge.instruction ?? '');
  return answers.every((answer) => stated.has(answer));
}

function challengeFitsRange(
  challenge: Pick<NumberSequencerChallenge, 'sequence' | 'correctAnswers' | 'startNumber'>,
  range: { min: number; max: number },
): boolean {
  const values = challengeValues(challenge);
  return values.length > 0
    && values.every((value) => Number.isInteger(value) && value >= range.min && value <= range.max);
}

export const generateNumberSequencer = async (ctx: GenerationContext): Promise<NumberSequencerData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const config: NumberSequencerConfig = { ...(ctx.raw as NumberSequencerConfig), intent: ctx.intent };
  // ── Resolve an explicit single mode / curated blend from the catalog. ──
  // Explicit pins short-circuit; otherwise intent/objective routes this primitive
  // to one skill, a curated blend, or a genuinely mixed session.
  const evalResolution = await resolveEvalModes(
    'number-sequencer',
    {
      targetEvalMode: config?.targetEvalMode,
      intent: config?.intent,
      objectiveText: config?.objectiveText ?? ctx.objective.text,
    },
    CHALLENGE_TYPE_DOCS,
  );

  // ── Build mode-constrained schema ──
  const activeSchema = evalResolution
    ? constrainChallengeTypeEnum(numberSequencerSchema, evalResolution.allowedTypes, CHALLENGE_TYPE_DOCS)
    : numberSequencerSchema;

  // ── Build prompt ──
  const challengeTypeSection = buildModeConstraintSection(evalResolution, CHALLENGE_TYPE_DOCS);

  const canonicalGradeBand = ctx.grade
    ? (ctx.grade.toUpperCase() === 'K' ? 'K' : '1')
    : undefined;
  const gradeBand = config?.gradeBand
    ?? canonicalGradeBand
    ?? (gradeLevel.toLowerCase().includes('kinder') ? 'K' : '1');
  const challengeCount = config?.challengeCount || 5;
  const kObjectiveTo100 = gradeBand === 'K' && kindergartenObjectiveNames100(
    ctx.objective.text,
    config?.objectiveText,
    topic,
    config?.intent,
  );

  // Structured numeric scope. Grade 1 pays for one tiny resolver call only when
  // the manifest did not already provide a range. Generic/no-bound lessons retain
  // the legacy 1-100 default; an explicit lesson bound may extend through 120.
  // A K lesson that names counting back ("from 10 to 0", "forward and backward within 5") gets backward
  // count-from runs, and its window floor drops to 0 so a countdown can end on zero (COUNT001-02-H, OPS001-03-A).
  const kCountsBack = gradeBand === 'K' && lessonNamesCountingBack(
    ctx.objective.text,
    config?.objectiveText,
    topic,
    config?.intent,
  );
  // "Count forward AND backward" (OPS001-03-A) keeps both directions; a count-back-only lesson counts back.
  const kCountsBothWays = kCountsBack && [ctx.objective.text, config?.objectiveText, topic, config?.intent]
    .some((signal) => /\bforwards?\b|\bcount(?:s|ing)?\s+(?:on|up)\b/i.test(signal ?? ''));
  const defaultNumberRange = gradeBand === 'K'
    ? { min: kCountsBack ? 0 : 1, max: kObjectiveTo100 ? 100 : 20 }
    : { min: 1, max: 100 };
  const gradeCapabilityMax = gradeBand === 'K' ? (kObjectiveTo100 ? 100 : 20) : 120;
  let resolvedNumberRange = defaultNumberRange;
  let rangeSource = 'grade-default';
  if (config?.numberRange) {
    const min = Math.max(0, Math.round(config.numberRange.min));
    const max = Math.min(gradeCapabilityMax, Math.round(config.numberRange.max));
    if (Number.isFinite(min) && Number.isFinite(max) && max > min) {
      resolvedNumberRange = { min, max };
      rangeSource = 'config';
    }
  } else if (gradeBand === '1') {
    const inferred = await resolveNumberSequencerRange(topic, ctx.objective.text, config?.intent);
    if (inferred) { resolvedNumberRange = inferred; rangeSource = 'topic-intent'; }
  } else {
    // K reads the objective's OWN window ("count back from 10 to 0" -> 0..10, "within 5" -> 0..5); the band
    // default stands when the lesson names none. Capacity is what the train can draw and the key gate accepts
    // (0-120), not the grade band.
    const inferred = await resolveObjectiveRange({
      topic,
      intent: config?.intent,
      objectiveText: config?.objectiveText ?? ctx.objective.text,
      gradeLevel,
      quantity: 'the numbers the child counts, orders or fills in',
      bandDefault: defaultNumberRange,
      capacity: { min: 0, max: 120 },
      logPrefix: 'NumberSequencer',
    });
    if (inferred) { resolvedNumberRange = inferred; rangeSource = 'objective'; }
  }
  console.log(
    `[NumberSequencer] numeric window: ${resolvedNumberRange.min}-${resolvedNumberRange.max} `
    + `(source=${rangeSource}${kCountsBack ? ', counts back' : ''})`,
  );

  // ── Within-mode support tier (config.difficulty) ──
  // The student's tier DRIVES the deterministic application below (per challenge).
  // pinnedType (exactly one mode) is used ONLY for the prompt tierSection tone.
  const supportTier = normalizeSupportTier(config?.difficulty);
  const pinnedType =
    evalResolution?.allowedTypes.length === 1
      ? (evalResolution.allowedTypes[0] as ChallengeType)
      : undefined;
  const tierScaffold =
    evalResolution?.modes.length === 1 && pinnedType && supportTier
      ? resolveSupportStructure(pinnedType, supportTier)
      : null;
  const tierSection = tierScaffold
    ? `\n## WITHIN-MODE SUPPORT TIER (scaffolding + structural level — NOT number size)\n${tierScaffold.promptLines.map((l) => `- ${l}`).join('\n')}\n`
    : '';

  // ── Pedagogical scope — binds output to the lesson objective (topic wins over grade band) ──
  const scope = resolvePedagogicalScope(topic, config, config?.intent);
  const scopeSection = buildScopePromptSection(scope);
  const countBackSection = kCountsBack
    ? `\n## COUNTING BACK (this lesson names it — overrides any forward-only line in this prompt)\n`
      + (kCountsBothWays
        ? `- The lesson counts BOTH ways: mix count-from challenges with direction "forward" and "backward". A backward `
          + `run's correctAnswers go DOWN by one (start 7 -> 6, 5, 4).\n`
        : `- Every count-from challenge uses direction "backward": startNumber is where the count starts and `
          + `correctAnswers go DOWN by one (start 7 -> 6, 5, 4).\n`)
      + `- At least one count-back run ends on ${resolvedNumberRange.min}.\n`
      + `- The instruction names only the start ("Count back from 7!"), never the numbers the child says.\n`
    : '';

  const prompt = `
Create an educational number sequencing activity for teaching "${topic}" to ${gradeLevel} students.
${scopeSection}
RESOLVED NUMERIC WINDOW — AUTHORITATIVE FOR THIS RENDER: ${resolvedNumberRange.min} through ${resolvedNumberRange.max}.
Every value in sequence, correctAnswers, startNumber, rangeMin, and rangeMax MUST stay inside this window.
CONTEXT:
- A number sequencer helps students build sequential number understanding
- Students practice recognizing number order, finding missing numbers, and counting forward/backward
- Key skills: number sequence, before/after, counting on/back, number ordering, decade patterns

${challengeTypeSection}
${tierSection}${countBackSection}
${!evalResolution ? `
GUIDELINES FOR GRADE LEVELS:
- Kindergarten (gradeBand "K"):
  * Numbers range from ${resolvedNumberRange.min}-${resolvedNumberRange.max}${kObjectiveTo100 ? ' because the objective explicitly names 100; include starts above 20' : ''}
  * Simple sequences with 1 blank to fill
  * Before/after with small numbers (1-10 early, up to 20 later)
  * Order 3-4 cards with small numbers
  * ${kCountsBack ? 'Count BACKWARD — this lesson names counting back' : 'Count forward only (no backward for early K)'}
  * Warm, playful language ("What number is hiding?")
  * showDotArrays: true (helps with number recognition)
  * showNumberLine: true (visual support)

- Grade 1 (gradeBand "1"):
  * Default broad practice uses numbers from 1-100
  * When the AUTHORITATIVE topic/objective/intent explicitly requires counting within 120, values may extend through 120; never exceed 120
  * Sequences with 2-3 blanks
  * Before/after with larger numbers
  * Order 4-6 cards
  * Count forward AND backward
  * Decade-fill challenges (10, 20, 30...)
  * Can handle skip counting by 2s, 5s, 10s
  * showDotArrays: false for numbers > 20 (too many dots)
  * showNumberLine: true
` : ''}

REQUIREMENTS:
1. Generate ${challengeCount} challenges
2. Progress from easier to harder challenges
3. Each challenge needs a unique id field (e.g., 'seq1', 'seq2', etc.)
4. CRITICAL: For fill-missing, before-after, and decade-fill, correctAnswers must contain ONLY the values that fill in the null positions, in order
4b. For fill-missing and decade-fill the instruction must be POSITION-NEUTRAL ("What number is missing?" / "Which numbers are hiding?") - code chooses which slot is blank, so an instruction naming the blank's neighbours or its value is wrong and gets replaced. Give every challenge a DIFFERENT stretch of numbers; a repeated window is rejected
5. CRITICAL: For order-cards, sequence must contain ONLY numbers (no nulls), and correctAnswers must be the sorted version
6. CRITICAL: For count-from, set startNumber and direction fields
7. rangeMin and rangeMax should reflect the actual number range used in that challenge
8. Use warm, encouraging instruction text appropriate for young children
9. For gradeBand "K": do NOT include decade-fill challenges; ${kObjectiveTo100 ? 'the objective explicitly names 100, so use the 1-100 window and include starts above 20' : `keep numbers ${resolvedNumberRange.min}-${resolvedNumberRange.max}`}
10. For gradeBand "1": This render's resolved numeric window is ${resolvedNumberRange.min}-${resolvedNumberRange.max}. Default broad practice stays at or below 100; use 101-120 only when the AUTHORITATIVE scope explicitly requires it; never exceed 120. ${evalResolution?.allowedTypes.includes('decade-fill') ? 'Include decade-fill because the active eval-mode set allows it.' : evalResolution ? 'Do NOT introduce decade-fill or any other challenge type outside the active eval-mode set.' : 'In a genuinely mixed session, include at least one decade-fill challenge.'}
11. Set gradeBand to "${gradeBand}"
12. Set showNumberLine based on grade level guidance above
13. Set showDotArrays based on grade level guidance above

Return the complete number sequencer configuration.
`;

  if (evalResolution) {
    console.log(
      `[NumberSequencer] evalMode: "${config?.targetEvalMode}" → schema enum: `
      + `[${evalResolution.allowedTypes.join(', ')}]`,
    );
  } else {
    console.log('[NumberSequencer] No targetEvalMode — full schema, mixed difficulty');
  }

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
    throw new Error('No valid number sequencer data returned from Gemini API');
  }

  // The resolved manifest/curriculum band is authoritative; never trust Gemini to
  // restamp it (especially when the canonical objective grade is available).
  data.gradeBand = gradeBand;

  // Validation: ensure booleans have defaults
  if (typeof data.showNumberLine !== 'boolean') {
    data.showNumberLine = true;
  }
  if (typeof data.showDotArrays !== 'boolean') {
    data.showDotArrays = data.gradeBand === 'K';
  }

  // Validate challenge types (safety net — schema enum handles the eval mode case)
  const validTypes = ['fill-missing', 'before-after', 'order-cards', 'count-from', 'spot-error', 'decade-fill'];

  data.challenges = (data.challenges || []).filter((c: { type: string }) =>
    validTypes.includes(c.type)
      && (!evalResolution || evalResolution.allowedTypes.includes(c.type))
  );

  // Per-challenge validation
  for (const challenge of data.challenges) {
    // Ensure sequence is an array
    if (!Array.isArray(challenge.sequence)) {
      challenge.sequence = [];
    }

    // Ensure correctAnswers is an array
    if (!Array.isArray(challenge.correctAnswers)) {
      challenge.correctAnswers = [];
    }

    // Validate range bounds
    const maxForGrade = resolvedNumberRange.max;
    if (typeof challenge.rangeMin !== 'number' || challenge.rangeMin < 0) {
      challenge.rangeMin = resolvedNumberRange.min;
    }
    if (!challenge.rangeMax || challenge.rangeMax > maxForGrade) {
      challenge.rangeMax = maxForGrade;
    }
    if (challenge.rangeMin > challenge.rangeMax) {
      challenge.rangeMin = resolvedNumberRange.min;
    }

    // Validate Kindergarten constraints
    if (data.gradeBand === 'K') {
      // No decade-fill for K
      if (challenge.type === 'decade-fill') {
        challenge.type = 'fill-missing';
      }
      // Clamp into the resolved window: the band default (1-20, or 1-100 when the objective names 100) or the
      // objective's own window, whose floor is 0 for a count-back lesson. A value clamped here breaks its
      // run, and the key gate below drops it rather than ship a corrupted count.
      const lo = resolvedNumberRange.min, hi = resolvedNumberRange.max;
      challenge.sequence = challenge.sequence.map((n: number | null) =>
        n !== null ? Math.min(hi, Math.max(lo, n)) : null
      );
      challenge.correctAnswers = challenge.correctAnswers.map((n: number) =>
        Math.min(hi, Math.max(lo, n))
      );
    }

    // Validate count-from has required fields
    if (challenge.type === 'count-from') {
      if (typeof challenge.startNumber !== 'number') {
        challenge.startNumber = 1;
      }
      if (challenge.direction !== 'forward' && challenge.direction !== 'backward') {
        challenge.direction = 'forward';
      }
    }

    // For fill-missing / before-after: ensure null count in sequence matches correctAnswers length
    if (challenge.type === 'fill-missing' || challenge.type === 'before-after') {
      const nullCount = challenge.sequence.filter((v: number | null) => v === null).length;
      const answerCount = challenge.correctAnswers.length;
      if (nullCount !== answerCount && answerCount > 0) {
        // Rebuild sequence: place nulls at positions corresponding to correctAnswers
        const fullSeq = challenge.sequence.filter((v: number | null) => v !== null) as number[];
        const rebuilt: (number | null)[] = [];
        let ansIdx = 0;
        for (const num of fullSeq) {
          // Insert null before this number if it matches the next expected answer
          while (ansIdx < answerCount && challenge.correctAnswers[ansIdx] <= num) {
            rebuilt.push(null);
            ansIdx++;
          }
          rebuilt.push(num);
        }
        // Append remaining nulls
        while (ansIdx < answerCount) {
          rebuilt.push(null);
          ansIdx++;
        }
        challenge.sequence = rebuilt;
      }
    }

    // Validate order-cards has no nulls in sequence
    if (challenge.type === 'order-cards') {
      challenge.sequence = challenge.sequence.filter((n: number | null) => n !== null);
      if (challenge.sequence.length === 0) {
        // Fallback: convert to fill-missing
        challenge.type = 'fill-missing';
        challenge.sequence = [1, 2, null, 4, 5];
        challenge.correctAnswers = [3];
      }
    }
  }

  const beforeScopeFilter = data.challenges.length;
  data.challenges = (data.challenges as NumberSequencerChallenge[])
    .filter((challenge) => challengeFitsRange(challenge, resolvedNumberRange));
  if (data.challenges.length < beforeScopeFilter) {
    console.warn(
      `[NumberSequencer] Rejected ${beforeScopeFilter - data.challenges.length} challenge(s) outside `
      + `resolved range ${resolvedNumberRange.min}-${resolvedNumberRange.max}`,
    );
  }

  // ── Fallback if empty ──
  if (data.challenges.length === 0) {
    const fallbackType = (evalResolution?.allowedTypes[0] ?? 'fill-missing') as ChallengeType;
    console.log(`[NumberSequencer] No valid challenges — using ${fallbackType} fallback`);
    data.challenges = [buildFallbackChallenge(fallbackType, resolvedNumberRange)];
  }

  // ── Apply the support-tier structure deterministically (code owns the SUPPORT
  // structure; the LLM only chose the numbers). Withdraws the CPA dot model +
  // number-line reference and tunes structural load (blank/slot/card counts) per
  // challenge as the tier hardens — NEVER alters any number's magnitude or the
  // range. Runs AFTER all structural fixups so a 'hard' tier can withdraw them.
  // Gated ONLY on a tier being present (blends get difficulty too). ──
  if (supportTier) {
    type Ch = {
      type: ChallengeType;
      sequence: (number | null)[];
      correctAnswers: number[];
      direction?: string;
    };

    for (const ch of data.challenges as Ch[]) {
      const sc = resolveSupportStructure(ch.type, supportTier);
      if (sc.structuralCount == null) continue;
      const target = sc.structuralCount;

      // Re-shape structural load WITHOUT changing magnitudes. We only add/remove
      // blanks/cards from the values the LLM already chose, keeping the
      // correctAnswers ↔ null-count / sequence-length contract the check logic needs.
      if (ch.type === 'count-from') {
        // correctAnswers = the continuation values (the # of slots). Grow/shrink the
        // run by extending the arithmetic step the LLM established, never by scaling.
        const ans = ch.correctAnswers.filter((n) => typeof n === 'number');
        if (ans.length >= 2) {
          const step = ans[1] - ans[0];
          const start = ans[0];
          ch.correctAnswers = Array.from({ length: target }, (_, i) => start + step * i);
        } else if (ans.length === 1) {
          const dir = ch.direction === 'backward' ? -1 : 1;
          ch.correctAnswers = Array.from({ length: target }, (_, i) => ans[0] + dir * i);
        }
        // sequence stays [] or [startNumber] for count-from; canCheck reads countInputs
        // sized off correctAnswers.length, so the contract holds.
      } else if (ch.type === 'order-cards') {
        // sequence = the shuffled cards (no nulls); correctAnswers = sorted same set.
        // Resize the set by trimming the largest cards or extending by the established
        // step from the existing sorted values — magnitudes already in scope.
        const sorted = [...ch.correctAnswers].filter((n) => typeof n === 'number').sort((a, b) => a - b);
        if (sorted.length >= 1) {
          let set = sorted;
          if (set.length > target) {
            set = set.slice(0, target);
          } else if (set.length < target) {
            const step = set.length >= 2 ? Math.max(1, set[1] - set[0]) : 1;
            while (set.length < target) set.push(set[set.length - 1] + step);
          }
          ch.correctAnswers = [...set];
          // Re-shuffle the same values for the card pool. Deterministic, but a real
          // shuffle — a rotation would leave every card but one already in place.
          ch.sequence = shuffleOrderCards(set);
        }
      }
      // fill-missing / decade-fill: the tier owns the blank COUNT (structuralCount)
      // and the blank-placement pass below owns the POSITIONS, on every path. The
      // branch that used to sit here re-blanked from a fixed `pos = 1` stride, which
      // is half of why every K item blanked its second slot. before-after is
      // untouched by definition: one adjacent blank IS the mode.
    }

    // CPA / perception levers are component-global booleans (one per render), so they
    // can only be resolved for a single pinned mode. For a blend, leave the LLM/grade
    // defaults (the per-challenge structural load above still applies).
    if (tierScaffold) {
      data.showDotArrays = tierScaffold.showDotArrays;
      data.showNumberLine = tierScaffold.showNumberLine;
      // Honor the existing K>20 dot-suppression contract — never re-enable noisy dots.
      const maxNum = Math.max(
        0,
        ...(data.challenges as Array<{ sequence: (number | null)[]; correctAnswers: number[] }>).flatMap((c) =>
          [...c.sequence.filter((n): n is number => typeof n === 'number'), ...c.correctAnswers],
        ),
      );
      if (maxNum > 20) data.showDotArrays = false;
    }

    // Persist the tier so the live tutor matches what's on screen (per-challenge blends included).
    data.supportTier = supportTier;

    console.log(
      `[NumberSequencer] Support tier "${supportTier}" applied per-challenge `
      + `(${pinnedType ? `single-mode ${pinnedType}` : 'blended'}) `
      + `→ dotArrays=${data.showDotArrays}, numberLine=${data.showNumberLine}`,
    );
  }

  // Support reshaping can extend an established arithmetic run. Re-apply the
  // structured ceiling afterward so harder never means larger/out-of-scope.
  const beforeFinalScopeFilter = data.challenges.length;
  data.challenges = (data.challenges as NumberSequencerChallenge[])
    .filter((challenge) => challengeFitsRange(challenge, resolvedNumberRange));
  if (data.challenges.length < beforeFinalScopeFilter) {
    console.warn(
      `[NumberSequencer] Rejected ${beforeFinalScopeFilter - data.challenges.length} post-tier challenge(s) `
      + `outside resolved range ${resolvedNumberRange.min}-${resolvedNumberRange.max}`,
    );
  }

  // ── count-from instruction leak guard ──
  // Runs after the support-tier reshape, which can rewrite correctAnswers, so the
  // check is against the run the student is actually asked to produce. Rejected
  // challenges are replaced by the deterministic backfill below, which never
  // states more than the start value.
  data.challenges = (data.challenges as NumberSequencerChallenge[]).filter((challenge) => {
    if (!instructionLeaksAnswers(challenge)) return true;
    console.warn(
      `[NumberSequencer] Rejected count-from "${challenge.id}" — instruction `
      + `"${challenge.instruction}" states every continuation value `
      + `[${challenge.correctAnswers.join(', ')}], leaving nothing to produce`,
    );
    return false;
  });

  if (data.challenges.length === 0) {
    const fallbackType = (evalResolution?.allowedTypes[0] ?? 'fill-missing') as ChallengeType;
    data.challenges = [buildFallbackChallenge(fallbackType, resolvedNumberRange)];
  }

  // COUNT001-01-G: a K objective that explicitly says 100 must exercise the
  // widened window, not merely make 21-100 legal in the prompt. Preserve the
  // model's other draws and replace one count-from item only when every start
  // stayed in the old 1-20 band.
  if (kObjectiveTo100 && resolvedNumberRange.max > 20) {
    const countFromChallenges = (data.challenges as NumberSequencerChallenge[])
      .filter((challenge) => challenge.type === 'count-from');
    const hasStartAbove20 = countFromChallenges.some((challenge) =>
      typeof challenge.startNumber === 'number' && challenge.startNumber > 20,
    );
    if (!hasStartAbove20 && countFromChallenges.length > 0) {
      const replaceId = countFromChallenges[countFromChallenges.length - 1].id;
      const replaceIndex = (data.challenges as NumberSequencerChallenge[])
        .findIndex((challenge) => challenge.id === replaceId);
      data.challenges[replaceIndex] = buildFallbackChallenge(
        'count-from',
        { min: 21, max: resolvedNumberRange.max },
        replaceIndex,
      );
    }
  }

  // A count-from run longer than the key gate allows (6) is split, not dropped: the model writes "10 to 0" as one
  // ten-number run, which the gate at the end would silently remove. Consecutive pieces keep every number: 10 -> 5,
  // then 5 -> 0. A run that does not step by one stays as it is and the gate decides.
  {
    const split: NumberSequencerChallenge[] = [];
    for (const c of data.challenges as NumberSequencerChallenge[]) {
      const sign = c.direction === 'backward' ? -1 : 1;
      const steps = c.type === 'count-from' && typeof c.startNumber === 'number' && c.correctAnswers.length > MAX_COUNT_RUN
        && c.correctAnswers.every((n, i) => n === c.startNumber! + sign * (i + 1));
      if (!steps) { split.push(c); continue; }
      const pieceLength = Math.min(MAX_COUNT_RUN, Math.ceil(c.correctAnswers.length / Math.ceil(c.correctAnswers.length / MAX_COUNT_RUN)));
      for (let from = 0, part = 1; from < c.correctAnswers.length; from += pieceLength, part++) {
        const start = from === 0 ? c.startNumber! : c.correctAnswers[from - 1];
        const answers = c.correctAnswers.slice(from, from + pieceLength);
        split.push({ ...c, id: `${c.id}-${part}`, startNumber: start, sequence: [start], correctAnswers: answers,
          instruction: `Count ${sign < 0 ? 'back' : 'on'} from ${start}!` });
      }
    }
    data.challenges = split;
  }

  // COUNT001-02-H / OPS001-03-A: a K lesson that names counting back must count back, and down to the window's
  // floor ("from 10 to 0" ends on 0). Code guarantees two runs whatever the model drew: one that ENDS on the
  // floor and one that STARTS at the top. Each replaces a forward count-from from the end of the session, or is
  // added when the session has none to replace. Only where count-from is allowed at all.
  if (kCountsBack && (!evalResolution || evalResolution.allowedTypes.includes('count-from'))) {
    const tierRun = supportTier ? resolveSupportStructure('count-from', supportTier).structuralCount : null;
    const lo = resolvedNumberRange.min, hi = resolvedNumberRange.max;
    const len = Math.min(MAX_COUNT_RUN, tierRun ?? 5, hi - lo);
    const list = data.challenges as NumberSequencerChallenge[];
    const isBack = (c: NumberSequencerChallenge) => c.type === 'count-from' && c.direction === 'backward';
    const needed: NumberSequencerChallenge[] = [];
    if (len >= 1 && !list.some((c) => isBack(c) && c.correctAnswers[c.correctAnswers.length - 1] === lo)) {
      needed.push(countBackRun(lo, len, 'count-back-floor'));
    }
    if (len >= 1 && hi - len > lo && !list.some((c) => isBack(c) && c.startNumber === hi)) {
      needed.push(countBackRun(hi - len, len, 'count-back-top'));
    }
    for (const run of needed) {
      const forwardIndex = list.map((c, i) => ({ c, i }))
        .filter(({ c }) => c.type === 'count-from' && c.direction !== 'backward')
        .map(({ i }) => i)
        .pop();
      if (forwardIndex !== undefined) list[forwardIndex] = run;
      else list.push(run);
    }
    // Both ways: if no forward run is left, one backward run that is not one of the two guaranteed ones is turned
    // round over the same numbers (7 -> 4 becomes 4 -> 7); with none to turn, a short forward run is added.
    if (kCountsBothWays && !list.some((c) => c.type === 'count-from' && c.direction !== 'backward')) {
      const keep = new Set(needed.map((r) => r.id));
      const at = list.findIndex((c) => isBack(c) && !keep.has(c.id)
        && c.correctAnswers[c.correctAnswers.length - 1] !== lo && c.startNumber !== hi);
      if (at >= 0) {
        const c = list[at];
        const from = c.correctAnswers[c.correctAnswers.length - 1];
        const answers = Array.from({ length: c.correctAnswers.length }, (_, i) => from + i + 1);
        list[at] = { ...c, id: `${c.id}-fwd`, direction: 'forward', startNumber: from, sequence: [from], correctAnswers: answers,
          instruction: `Count on from ${from}!` };
      } else if (hi - lo >= 2) {
        const n = Math.min(MAX_COUNT_RUN, tierRun ?? 3, hi - lo);
        const start = lo + Math.max(0, Math.floor((hi - lo - n) / 2));
        list.push({ id: 'count-on-mid', type: 'count-from', instruction: `Count on from ${start}!`, sequence: [start],
          correctAnswers: Array.from({ length: n }, (_, i) => start + i + 1), rangeMin: start, rangeMax: start + n,
          startNumber: start, direction: 'forward' });
      }
    }
    if (needed.length) {
      console.log(`[NumberSequencer] count-back lesson → ensured runs ${needed.map((r) => `${r.startNumber}..${r.correctAnswers[r.correctAnswers.length - 1]}`).join(', ')}`);
    }
  }

  // ── Distinct-problem gate ──
  // One number window is one problem. K COUNT001-01-H served "1, _, 3, 4" two or
  // three times in a single session: flash-lite converges on a window as hard as it
  // converges on a value, and nothing rejected the repeat.
  const fallbackType = (evalResolution?.allowedTypes[0] ?? 'fill-missing') as ChallengeType;
  const signatures = new Set<string>();
  const beforeDedupe = data.challenges.length;
  data.challenges = (data.challenges as NumberSequencerChallenge[]).filter((challenge) => {
    const signature = windowSignature(challenge);
    if (signatures.has(signature)) {
      console.warn(
        `[NumberSequencer] Rejected duplicate window [${signature}] — that problem is `
        + `already in this session`,
      );
      return false;
    }
    signatures.add(signature);
    return true;
  });

  // Rejection must not turn a mastery session into a one-card demo. Add distinct,
  // deterministic, in-range windows: back to the count the lesson asked for when
  // duplicates cost us slots the model DID try to fill, and never below the oracle's
  // three-challenge floor otherwise.
  const masteryFloor = Math.min(3, challengeCount);
  const topUpTarget = data.challenges.length < beforeDedupe ? challengeCount : masteryFloor;
  for (let ordinal = 0; data.challenges.length < topUpTarget && ordinal < 40; ordinal++) {
    const candidate = buildFallbackChallenge(fallbackType, resolvedNumberRange, ordinal, kCountsBack ? 'backward' : 'forward');
    const signature = windowSignature(candidate);
    if (signatures.has(signature)) continue;
    signatures.add(signature);
    data.challenges.push(candidate);
  }

  // ── order-cards presentation guard (runs on EVERY path: LLM, tiered, fallback) ──
  // The key is always the ascending sort of the pool the student can tap, and the
  // pool must arrive genuinely out of order. An already-sorted or rotated pool is
  // solvable from layout alone, which fails the no-trivial-solve rule.
  for (const challenge of data.challenges as NumberSequencerChallenge[]) {
    if (challenge.type !== 'order-cards') continue;
    const pool = challenge.sequence.filter((n): n is number => typeof n === 'number');
    if (pool.length < 2) continue;
    const sorted = [...pool].sort((a, b) => a - b);
    challenge.correctAnswers = sorted;
    if (!isWellShuffled(pool, sorted)) {
      const reshuffled = shuffleOrderCards(sorted);
      console.log(
        `[NumberSequencer] order-cards "${challenge.id}" arrived near-solved `
        + `([${pool.join(', ')}]) → reshuffled to [${reshuffled.join(', ')}]`,
      );
      challenge.sequence = reshuffled;
    }
  }

  // ── Blank placement (code-owned, EVERY path: model, tiered reshape, backfill) ──
  // Runs last so it sees the final value list of every shipped challenge. Positions
  // only — the values are untouched, so the scope filters above stay valid.
  const slotUsage: number[] = [];
  for (const challenge of data.challenges as NumberSequencerChallenge[]) {
    if (challenge.type !== 'fill-missing' && challenge.type !== 'decade-fill') continue;
    const tierCount = supportTier
      ? resolveSupportStructure(challenge.type, supportTier).structuralCount
      : null;
    const want = tierCount ?? challenge.sequence.filter((value) => value === null).length;
    placeBlanks(challenge, want, slotUsage);
  }

  // Error position is a code-owned draw on every path (model, tier, fallback).
  // All cards share the same neutral presentation until the student taps one.
  const errorIndexUsage: number[] = [];
  for (const challenge of data.challenges as NumberSequencerChallenge[]) {
    if (challenge.type !== 'spot-error') continue;
    const wantedLength = supportTier
      ? resolveSupportStructure('spot-error', supportTier).structuralCount
      : null;
    placeSequenceError(challenge, resolvedNumberRange, wantedLength, errorIndexUsage);
  }

  // Derive the render/input window from the values the child actually sees or
  // produces. This keeps 101-120 work local and reachable instead of masking it
  // behind the old rangeMax=100 clamp. It also synchronizes the optional number
  // line and numeric input bounds with the challenge's answer source (G4).
  for (const challenge of data.challenges as Array<{
    sequence: (number | null)[];
    correctAnswers: number[];
    startNumber?: number;
    rangeMin: number;
    rangeMax: number;
  }>) {
    const values = challengeValues(challenge);
    if (values.length > 0) {
      challenge.rangeMin = Math.min(...values);
      challenge.rangeMax = Math.max(...values);
    }
  }

  // The same independent key gate protects generated and cached DI content.
  data.challenges = data.challenges.filter(sequencerChallengeValid);

  // Final summary log
  const typeBreakdown = (data.challenges as Array<{ type: string }>).map((c: { type: string }) => c.type).join(', ');
  console.log(`[NumberSequencer] Final: ${data.challenges.length} challenge(s) → [${typeBreakdown}]`);

  return data;
};
