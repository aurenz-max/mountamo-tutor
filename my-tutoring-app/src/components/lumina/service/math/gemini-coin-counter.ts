import { Type, Schema } from "../aiProvider/aiTypes";
import { CoinCounterData, CoinCounterChallenge, CoinDef, CoinType } from "../../primitives/visual-primitives/math/CoinCounter";
import { ai } from "../geminiClient";
import type { GenerationContext } from "../generation/generationContext";
import {
  resolveEvalModeConstraint,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode";
import { buildScopePromptSection, type PedagogicalScope } from "../scopeContext";
import { showAmountAsk } from "../../primitives/visual-primitives/math/coinCounterLevers";
import { difficultyBand, getItemSpace, resolveItemSpace, tierPick } from "../itemSpace";
import {
  amountChallenges, changeChallenges, coinSetScope, compareChallenges, countChallenges, type CoinSpaceMode,
} from "./coinCounterItemSpace";
import { paidWithOrNull } from "../itemSpace/money";

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  identify: {
    promptDoc:
      `"identify": Identify a coin by its appearance. Student sees coins without values and picks the named one. `
      + `Show 3-4 different coins, ask "Which coin is the [nickel]?" Options are coin type names.`,
    schemaDescription: "'identify' (pick the named coin)",
  },
  count: {
    promptDoc:
      `"count": Count the total value of displayed coins in cents. `
      + `Show 2-5 mixed coins, student enters the total value. `
      + `correctTotal MUST equal the sum of all displayed coin values.`,
    schemaDescription: "'count' (total value in cents)",
  },
  "make-amount": {
    promptDoc:
      `"make-amount": Build a target amount by selecting coins. `
      + `Give a target amount in cents and a set of available coin types. `
      + `Student picks coins to reach the exact target. K: amounts under 25¢. Grade 1+: up to 100¢.`,
    schemaDescription: "'make-amount' (build target from coins)",
  },
  compare: {
    promptDoc:
      `"compare": Compare two groups of coins to determine which has more value. `
      + `Show groupA and groupB, each with 2-3 coins. correctGroup is 'A', 'B', or 'equal'. `
      + `Groups should differ by at least 5¢ so the comparison is meaningful.`,
    schemaDescription: "'compare' (which group is worth more)",
  },
  "make-change": {
    promptDoc:
      `"make-change": Calculate change from a purchase. `
      + `paidAmount > itemCost. correctChange = paidAmount - itemCost. `
      + `Use round amounts for K-1 (e.g., pay 50¢ for 35¢ item). Grade 2+ can use $1.00 payments.`,
    schemaDescription: "'make-change' (calculate change)",
  },
  // Open build (/add-eval-modes references/build-mode.md): code owns the amount, the bins and the ask.
  "show-amount": {
    promptDoc:
      `"show-amount": Open build. The tray starts EMPTY and the student makes a stated amount from coin bins, `
      + `any coins they like; every mix that adds up to the amount passes. The app writes the amount and the instruction.`,
    schemaDescription: "'show-amount' (make an amount any way on an empty tray)",
  },
};

// ---------------------------------------------------------------------------
// Within-mode support tiers (config.difficulty)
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
  'This tier sets the SCAFFOLDING level and problem STRUCTURE only. Keep every coin value and '
  + 'amount within the grade-appropriate scope — change which supports are visible and the structural '
  + 'shape (comparison gap, decomposition depth, regrouping), NOT raw magnitude.';

interface SupportScaffold {
  /** per-coin ¢ readout (recognition aid). identify always hides it in the component (that IS the task). */
  showCoinValues: boolean;
  /** "display the accumulation" lever — the make-amount running placed-total tracker,
   *  AND (same easy-only fade) whether the G1 enacted count-like tap-count shows the
   *  climbing skip-count readout/badges or plain ✓ tags (reader-fit 14b). */
  showRunningTotal: boolean;
  promptLines: string[];
}

/**
 * easy = workspace helps the student self-check; hard = student works unaided.
 * Scaffolding is visual (showCoinValues / showRunningTotal) + instructional (promptLines);
 * the structural levers (compare gap, decomposition depth, regrouping) are prompt-shaped
 * because coin totals are discrete and cannot be code-snapped to an exact gap.
 */
function resolveSupportStructure(type: string, tier: SupportTier): SupportScaffold {
  const lines: string[] = [TIER_GUARDRAIL];
  let showCoinValues = true;
  let showRunningTotal = false;

  switch (type) {
    case 'identify':
      // value labels are ALWAYS hidden for identify (revealing the value reveals the coin).
      showCoinValues = false;
      if (tier === 'easy') lines.push('EASY: the instruction may hint at the coin\'s size/color (e.g. "the small silver coin").');
      else if (tier === 'medium') lines.push('MEDIUM: name the target coin plainly; no size/color giveaway.');
      else lines.push('HARD: terse "Which coin is the X?" with no descriptive cue.');
      break;
    case 'count':
      showCoinValues = tier !== 'hard';
      // G1 enacted count-like consumes this as "show the climbing skip-count while
      // tapping". Identical mapping to make-amount's (easy only), so the single
      // data-level value below serves both consumers.
      showRunningTotal = tier === 'easy';
      if (tier === 'easy') lines.push('EASY: the instruction NAMES the skip-counting strategy (e.g. "count by 10s for the dimes, then add the pennies").');
      else if (tier === 'medium') lines.push('MEDIUM: neutral "How much money is shown?"; no strategy named.');
      else lines.push('HARD: terse prompt, no strategy named — on-screen coin ¢ labels are HIDDEN, so the student must recall each coin\'s value before skip-counting.');
      break;
    case 'compare':
      showCoinValues = tier !== 'hard';
      if (tier === 'easy') lines.push('EASY: make the two group totals differ by a LARGE, obvious margin (≥20¢).');
      else if (tier === 'medium') lines.push('MEDIUM: a moderate margin (~10¢) between the groups.');
      else lines.push('HARD: a SMALL, subtle margin (≤5¢) between groups so the student must total both precisely — coin ¢ labels are HIDDEN on screen.');
      break;
    case 'make-amount':
      showCoinValues = tier !== 'hard';
      showRunningTotal = tier === 'easy';
      if (tier === 'easy') lines.push('EASY: target reachable with an obvious coin set; the running total is shown so the student can self-check.');
      else if (tier === 'medium') lines.push('MEDIUM: target needs a small mix of coins; running total is hidden.');
      else lines.push('HARD: target requires combining 3+ coins (no single-coin or trivial-pair shortcut); running total AND coin ¢ labels are HIDDEN — the student tracks the build mentally.');
      break;
    case 'show-amount':
      // The running total and value tags are levers that come on a miss, never from the tier.
      showCoinValues = tier !== 'hard';
      if (tier === 'hard') lines.push('HARD: coin ¢ labels are HIDDEN on the bins and the tray; the student recalls each value.');
      break;
    case 'make-change':
      // no visual coin levers (numeric paid/cost layout); instruction + structure only.
      if (tier === 'easy') lines.push('EASY: the instruction sets up the subtraction explicitly ("subtract the cost from what you paid"); choose amounts whose change needs NO regrouping across 10s.');
      else if (tier === 'medium') lines.push('MEDIUM: neutral wording; change may cross one 10s boundary.');
      else lines.push('HARD: terse "What is the change?" with no strategy named; choose amounts whose difference requires regrouping across 10s.');
      break;
  }
  return { showCoinValues, showRunningTotal, promptLines: lines };
}

/** Per-mode prompt block (scaffolding tone + structural shape). Empty when no tier is set. */
function buildTierSection(type: string, tier: SupportTier | null): string {
  if (!tier) return '';
  const { promptLines } = resolveSupportStructure(type, tier);
  return `\n## SUPPORT TIER "${tier}" (scaffolding + structure — NOT magnitude)\n${promptLines.map((l) => `- ${l}`).join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// Coin value lookup & helpers
// ---------------------------------------------------------------------------

const COIN_VALUES: Record<string, number> = {
  penny: 1,
  nickel: 5,
  dime: 10,
  quarter: 25,
  "half-dollar": 50,
  dollar: 100,
};

const VALID_COIN_TYPES = Object.keys(COIN_VALUES);

function isValidCoin(c: unknown): c is string {
  return typeof c === "string" && VALID_COIN_TYPES.includes(c);
}

function coinDefTotal(defs: { type: string; count: number }[]): number {
  return defs.reduce((sum, d) => sum + (COIN_VALUES[d.type] ?? 0) * d.count, 0);
}

/**
 * Canonical, order-insensitive signature of a challenge — mirrors the oracle's
 * duplicate-card key. The LLM occasionally emits the same coin set / amount
 * twice (worse when it drops coins it named in the instruction, collapsing two
 * intended-distinct cards into one); dedup on this so a byte-identical card
 * never ships.
 */
function challengeSignature(c: CoinCounterChallenge): string {
  const sig = (defs?: { type: string; count: number }[]) =>
    (defs ?? []).map((d) => `${d.type}:${d.count}`).sort().join("+");
  switch (c.type) {
    case "count": return `count|${sig(c.displayedCoins)}`;
    case "compare": return `compare|A=${sig(c.groupA)}|B=${sig(c.groupB)}`;
    case "make-amount": return `make-amount|${c.targetAmount}|${[...(c.availableCoins ?? [])].sort().join("+")}`;
    case "make-change": return `make-change|${c.paidAmount}-${c.itemCost}`;
    case "identify": return `identify|${c.targetCoin}|${[...(c.options ?? [])].sort().join("+")}`;
    case "show-amount": return `show-amount|${c.targetAmount}`;
    default: return JSON.stringify(c);
  }
}

function gradeCoinPool(gradeBand: string): CoinType[] {
  if (gradeBand === "K") return ["penny", "nickel", "dime"];
  if (gradeBand === "1") return ["penny", "nickel", "dime", "quarter"];
  return ["penny", "nickel", "dime", "quarter", "half-dollar", "dollar"];
}

function resolveGradeBand(gradeLevel: string): string {
  const gl = gradeLevel.toLowerCase();
  if (gl.includes("kinder") || gl.includes("k")) return "K";
  if (gl.includes("3")) return "3";
  if (gl.includes("2")) return "2";
  return "1";
}

/**
 * Canonical-grade → band mapper (contract gap G2 / systemic 14m).
 * resolveGradeBand() above only ever saw `gradeContext` PROSE: the elementary
 * sentence ("grades 1-5") matches no digit test so every G1-5 lesson landed
 * '1' — the three authored G2 consumers (`MEAS002-05-a/-b/-c`) never saw the
 * half-dollar/dollar pool — and the bare-"k" test inverts middle/high-school
 * prose ("thinking") to K. The band drives the coin pool (R10) and the K/G1
 * interaction forks (R9), so it comes from the canonical grade whenever there
 * is one. Returns null when there isn't (the prose fallback stands — never
 * deleted). Grades 4+ clamp to the '3' rung, the ladder's ceiling.
 */
export function coinCounterGradeBandFromGrade(grade?: string): "K" | "1" | "2" | "3" | null {
  if (!grade) return null;
  const g = grade.trim().toUpperCase();
  if (g === "K") return "K";
  const n = parseInt(g, 10);
  if (isNaN(n)) return null;
  if (n <= 1) return "1";
  if (n === 2) return "2";
  return "3";
}

function gradeCoinsPrompt(gradeBand: string): string {
  if (gradeBand === "K") return "ONLY use penny (1¢), nickel (5¢), dime (10¢).";
  if (gradeBand === "1") return "Use penny (1¢), nickel (5¢), dime (10¢), quarter (25¢).";
  return "Use all coins: penny (1¢), nickel (5¢), dime (10¢), quarter (25¢), half-dollar (50¢), dollar ($1.00).";
}

// Randomize to avoid repetitive output
const SCENARIO_THEMES = [
  "a trip to the candy store",
  "a farmers' market adventure",
  "buying school supplies",
  "a lemonade stand",
  "a toy shop visit",
  "saving up for a book",
];

function randomTheme(): string {
  return SCENARIO_THEMES[Math.floor(Math.random() * SCENARIO_THEMES.length)];
}

// ---------------------------------------------------------------------------
// Flat → structured helpers
// ---------------------------------------------------------------------------

interface FlatChallenge {
  [key: string]: unknown;
}

function collectCoinDefs(flat: FlatChallenge, prefix: string, maxSlots: number): CoinDef[] | undefined {
  const defs: CoinDef[] = [];
  for (let i = 0; i < maxSlots; i++) {
    const t = flat[`${prefix}${i}Type`];
    const c = flat[`${prefix}${i}Count`];
    if (isValidCoin(t) && typeof c === "number" && c > 0) {
      defs.push({ type: t as CoinType, count: c });
    }
  }
  return defs.length > 0 ? defs : undefined;
}

function collectStrings(flat: FlatChallenge, prefix: string, maxSlots: number) {
  const out: string[] = [];
  for (let i = 0; i < maxSlots; i++) {
    const v = flat[`${prefix}${i}`];
    if (isValidCoin(v)) out.push(v);
  }
  return out.length > 0 ? out : undefined;
}

// ===========================================================================
// Per-type schemas — focused, all fields required
// ===========================================================================

const coinTypeEnum = {
  type: Type.STRING,
  description: "Coin type: 'penny', 'nickel', 'dime', 'quarter', 'half-dollar', 'dollar'",
};

const identifySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the coin activity" },
    description: { type: Type.STRING, description: "Brief educational description" },
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "Unique challenge ID" },
          instruction: { type: Type.STRING, description: "Student-facing instruction" },
          hint: { type: Type.STRING, description: "Hint shown after incorrect attempts" },
          coin0Type: { ...coinTypeEnum, description: "1st coin shown" },
          coin0Count: { type: Type.NUMBER, description: "1st coin count" },
          coin1Type: { ...coinTypeEnum, description: "2nd coin shown" },
          coin1Count: { type: Type.NUMBER, description: "2nd coin count" },
          coin2Type: { ...coinTypeEnum, description: "3rd coin shown" },
          coin2Count: { type: Type.NUMBER, description: "3rd coin count" },
          coin3Type: { ...coinTypeEnum, description: "4th coin shown (optional)" },
          coin3Count: { type: Type.NUMBER, description: "4th coin count (optional)" },
          targetCoin: { ...coinTypeEnum, description: "The coin the student must identify" },
          option0: { ...coinTypeEnum, description: "Answer option 1" },
          option1: { ...coinTypeEnum, description: "Answer option 2" },
          option2: { ...coinTypeEnum, description: "Answer option 3" },
          option3: { ...coinTypeEnum, description: "Answer option 4 (optional)" },
        },
        required: ["id", "instruction", "hint", "coin0Type", "coin0Count", "coin1Type", "coin1Count", "coin2Type", "coin2Count", "targetCoin", "option0", "option1", "option2"],
      },
      description: "5-6 identify challenges",
    },
  },
  required: ["title", "description", "challenges"],
};

const countSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the coin activity" },
    description: { type: Type.STRING, description: "Brief educational description" },
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "Unique challenge ID" },
          instruction: { type: Type.STRING, description: "Student-facing instruction" },
          hint: { type: Type.STRING, description: "Hint shown after incorrect attempts" },
          displayedCoin0Type: { ...coinTypeEnum, description: "1st displayed coin type" },
          displayedCoin0Count: { type: Type.NUMBER, description: "1st displayed coin count" },
          displayedCoin1Type: { ...coinTypeEnum, description: "2nd displayed coin type" },
          displayedCoin1Count: { type: Type.NUMBER, description: "2nd displayed coin count" },
          displayedCoin2Type: { ...coinTypeEnum, description: "3rd displayed coin type" },
          displayedCoin2Count: { type: Type.NUMBER, description: "3rd displayed coin count" },
          displayedCoin3Type: { ...coinTypeEnum, description: "4th displayed coin type (optional)" },
          displayedCoin3Count: { type: Type.NUMBER, description: "4th displayed coin count (optional)" },
        },
        required: ["id", "instruction", "hint", "displayedCoin0Type", "displayedCoin0Count", "displayedCoin1Type", "displayedCoin1Count"],
      },
      description: "5-6 counting challenges",
    },
  },
  required: ["title", "description", "challenges"],
};

const makeAmountSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the coin activity" },
    description: { type: Type.STRING, description: "Brief educational description" },
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "Unique challenge ID" },
          instruction: { type: Type.STRING, description: "Student-facing instruction" },
          hint: { type: Type.STRING, description: "Hint shown after incorrect attempts" },
          targetAmount: { type: Type.NUMBER, description: "Target amount in cents" },
          availableCoin0: { ...coinTypeEnum, description: "Available coin 1" },
          availableCoin1: { ...coinTypeEnum, description: "Available coin 2" },
          availableCoin2: { ...coinTypeEnum, description: "Available coin 3" },
          availableCoin3: { ...coinTypeEnum, description: "Available coin 4 (optional)" },
        },
        required: ["id", "instruction", "hint", "targetAmount", "availableCoin0", "availableCoin1", "availableCoin2"],
      },
      description: "5-6 make-amount challenges",
    },
  },
  required: ["title", "description", "challenges"],
};

const compareSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the coin activity" },
    description: { type: Type.STRING, description: "Brief educational description" },
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "Unique challenge ID" },
          instruction: { type: Type.STRING, description: "Student-facing instruction" },
          hint: { type: Type.STRING, description: "Hint shown after incorrect attempts" },
          groupACoin0Type: { ...coinTypeEnum, description: "Group A coin 1 type" },
          groupACoin0Count: { type: Type.NUMBER, description: "Group A coin 1 count" },
          groupACoin1Type: { ...coinTypeEnum, description: "Group A coin 2 type" },
          groupACoin1Count: { type: Type.NUMBER, description: "Group A coin 2 count" },
          groupACoin2Type: { ...coinTypeEnum, description: "Group A coin 3 type (optional)" },
          groupACoin2Count: { type: Type.NUMBER, description: "Group A coin 3 count (optional)" },
          groupBCoin0Type: { ...coinTypeEnum, description: "Group B coin 1 type" },
          groupBCoin0Count: { type: Type.NUMBER, description: "Group B coin 1 count" },
          groupBCoin1Type: { ...coinTypeEnum, description: "Group B coin 2 type" },
          groupBCoin1Count: { type: Type.NUMBER, description: "Group B coin 2 count" },
          groupBCoin2Type: { ...coinTypeEnum, description: "Group B coin 3 type (optional)" },
          groupBCoin2Count: { type: Type.NUMBER, description: "Group B coin 3 count (optional)" },
        },
        required: [
          "id", "instruction", "hint",
          "groupACoin0Type", "groupACoin0Count", "groupACoin1Type", "groupACoin1Count",
          "groupBCoin0Type", "groupBCoin0Count", "groupBCoin1Type", "groupBCoin1Count",
        ],
      },
      description: "5-6 compare challenges",
    },
  },
  required: ["title", "description", "challenges"],
};

const makeChangeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the coin activity" },
    description: { type: Type.STRING, description: "Brief educational description" },
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: "Unique challenge ID" },
          instruction: { type: Type.STRING, description: "Student-facing instruction" },
          hint: { type: Type.STRING, description: "Hint shown after incorrect attempts" },
          paidAmount: { type: Type.NUMBER, description: "Amount paid in cents" },
          itemCost: { type: Type.NUMBER, description: "Item cost in cents" },
        },
        required: ["id", "instruction", "hint", "paidAmount", "itemCost"],
      },
      description: "5-6 make-change challenges",
    },
  },
  required: ["title", "description", "challenges"],
};

// ===========================================================================
// Per-type sub-generators
// ===========================================================================

async function generateIdentifyChallenges(
  topic: string,
  gradeLevel: string,
  gradeBand: string,
  tier: SupportTier | null,
  scopeSection = '',
): Promise<CoinCounterChallenge[]> {
  const pool = gradeCoinPool(gradeBand);
  const prompt = `
Create an educational coin IDENTIFICATION activity for "${topic}" (${gradeLevel} students).
Theme: ${randomTheme()}.
${scopeSection}
Students must identify coins by appearance. They see 3-4 coins displayed WITHOUT value labels
and must answer "Which coin is the [name]?"

${gradeCoinsPrompt(gradeBand)}

For each challenge:
- Set coin0Type/Count through coin2Type/Count (or coin3) — the coins visible on screen.
- Set targetCoin — the coin the student must pick.
- Set option0..option2 (or option3) — multiple-choice coin names. targetCoin MUST be one of the options.
- Use at least 3 different coin types per challenge.
- Vary which coin is the target across challenges.
${buildTierSection("identify", tier)}
Generate 5-6 challenges progressing in difficulty. Use warm, encouraging instructions.
`;

  const result = await ai.models.generateContent({
    model: "gemini-flash-lite-latest",
    contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: identifySchema },
  });

  const data = result.text ? JSON.parse(result.text) : null;
  if (!data?.challenges?.length) return [];

  return (data.challenges as FlatChallenge[])
    .map((flat): CoinCounterChallenge | null => {
      const coins = collectCoinDefs(flat, "coin", 4);
      const targetCoin = isValidCoin(flat.targetCoin) ? flat.targetCoin : undefined;
      if (!targetCoin) return null;

      let options = collectStrings(flat, "option", 4);
      // Derive options from targetCoin + pool if Gemini skipped them
      if (!options) {
        const others = pool.filter((c) => c !== targetCoin);
        const shuffled = others.sort(() => Math.random() - 0.5);
        options = [targetCoin, ...shuffled.slice(0, Math.min(3, shuffled.length))];
        options.sort(() => Math.random() - 0.5);
      }
      // Ensure targetCoin is in options
      if (!options.includes(targetCoin)) options.push(targetCoin);

      // Derive coins from options if missing
      const finalCoins: CoinDef[] = coins ?? options.map((t) => ({ type: t as CoinType, count: 1 }));

      return {
        id: flat.id as string,
        type: "identify",
        instruction: flat.instruction as string,
        hint: (flat.hint as string) || "Look carefully at the coins!",
        coins: finalCoins,
        targetCoin: targetCoin as CoinType,
        options: options as CoinType[],
      };
    })
    .filter((c): c is CoinCounterChallenge => c !== null);
}

async function generateCountChallenges(
  topic: string,
  gradeLevel: string,
  gradeBand: string,
  singleCoinType: boolean,
  tier: SupportTier | null,
  scopeSection = '',
): Promise<CoinCounterChallenge[]> {
  const coinConstraint = singleCoinType
    ? "IMPORTANT: Each challenge MUST use ONLY ONE type of coin (e.g., all pennies, or all nickels). Do NOT mix coin types within a single challenge."
    : "Each challenge MUST use at least 2 DIFFERENT coin types. Mix coins for variety (e.g., 2 dimes + 3 pennies).";

  const prompt = `
Create an educational coin COUNTING activity for "${topic}" (${gradeLevel} students).
Theme: ${randomTheme()}.
${scopeSection}
Students count the total value of displayed coins in cents.

${gradeCoinsPrompt(gradeBand)}

${coinConstraint}

For each challenge:
- Set displayedCoin0Type/Count and displayedCoin1Type/Count (required — at least 2 coin slots).
- Optionally set displayedCoin2Type/Count and displayedCoin3Type/Count for harder challenges.
- Each count is how many of that coin (e.g., displayedCoin0Type="nickel", displayedCoin0Count=3 means 3 nickels).
- Start with 2 coin slots and progress to 3-4 for harder challenges.
- INSTRUCTION RULE (critical): the instruction MUST be generic and MUST NOT name the specific coins or their counts. The coins the student counts are the displayedCoin fields shown on screen — the ONLY source of truth. Write "How much money is shown here?", "Count the coins in the jar.", "Add up these coins.". NEVER write "You have 1 dime and 3 pennies" or otherwise enumerate coins in the instruction: if the words disagree with the displayed coins (e.g. you name pennies you did not put in a displayedCoin slot), the student counts the coins, gets a different total than the words imply, and is marked wrong.
- Make each challenge's coin set DISTINCT — do not repeat the same combination of coins across challenges.
${buildTierSection("count", tier)}
Generate 5-6 challenges progressing in difficulty. Use warm, encouraging instructions.
`;

  const result = await ai.models.generateContent({
    model: "gemini-flash-lite-latest",
    contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: countSchema },
  });

  const data = result.text ? JSON.parse(result.text) : null;
  if (!data?.challenges?.length) return [];

  return (data.challenges as FlatChallenge[])
    .map((flat): CoinCounterChallenge | null => {
      const displayed = collectCoinDefs(flat, "displayedCoin", 4);
      if (!displayed) return null;

      // Enforce single-coin-type constraint for count-like
      if (singleCoinType) {
        const uniqueTypes = new Set(displayed.map((d) => d.type));
        if (uniqueTypes.size > 1) return null;
      }

      return {
        id: flat.id as string,
        type: "count",
        instruction: flat.instruction as string,
        hint: (flat.hint as string) || "Add up the value of each coin!",
        displayedCoins: displayed,
        correctTotal: coinDefTotal(displayed), // always derive
        // Stamp WHICH eval mode built this card. count-like and count-mixed both emit
        // type 'count', and the coin set can't be re-inspected to tell them apart (a
        // mixed set may legitimately draw one denomination). The mode is only knowable
        // HERE, at the origin — [[value-origin-not-code-touch]].
        countMode: singleCoinType ? ("like" as const) : ("mixed" as const),
      };
    })
    .filter((c): c is CoinCounterChallenge => c !== null);
}

async function generateMakeAmountChallenges(
  topic: string,
  gradeLevel: string,
  gradeBand: string,
  tier: SupportTier | null,
  scopeSection = '',
): Promise<CoinCounterChallenge[]> {
  const prompt = `
Create an educational MAKE AMOUNT activity for "${topic}" (${gradeLevel} students).
Theme: ${randomTheme()}.
${scopeSection}
Students drag coins to build a target amount.

${gradeCoinsPrompt(gradeBand)}

For each challenge:
- Set targetAmount (in cents). K: under 25¢. Grade 1: up to 50¢. Grade 2+: up to 100¢.
- Set availableCoin0..availableCoin2 (required), optionally availableCoin3 — the coin types the student can use.
- The target amount MUST be achievable using the available coins.
${buildTierSection("make-amount", tier)}
Generate 5-6 challenges progressing in difficulty. Use warm, encouraging instructions.
`;

  const result = await ai.models.generateContent({
    model: "gemini-flash-lite-latest",
    contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: makeAmountSchema },
  });

  const data = result.text ? JSON.parse(result.text) : null;
  if (!data?.challenges?.length) return [];

  return (data.challenges as FlatChallenge[])
    .map((flat): CoinCounterChallenge | null => {
      const targetAmount = typeof flat.targetAmount === "number" ? flat.targetAmount : undefined;
      if (!targetAmount || targetAmount <= 0) return null;

      const available = collectStrings(flat, "availableCoin", 4);
      if (!available) return null;

      return {
        id: flat.id as string,
        type: "make-amount",
        instruction: flat.instruction as string,
        hint: (flat.hint as string) || "Try different combinations of coins!",
        targetAmount,
        availableCoins: available as CoinType[],
      };
    })
    .filter((c): c is CoinCounterChallenge => c !== null);
}

async function generateCompareChallenges(
  topic: string,
  gradeLevel: string,
  gradeBand: string,
  tier: SupportTier | null,
  scopeSection = '',
): Promise<CoinCounterChallenge[]> {
  const prompt = `
Create an educational coin COMPARISON activity for "${topic}" (${gradeLevel} students).
Theme: ${randomTheme()}.
${scopeSection}
Students compare two groups of coins to determine which has more value.

${gradeCoinsPrompt(gradeBand)}

For each challenge:
- Set groupACoin0Type/Count and groupACoin1Type/Count (required for Group A).
- Set groupBCoin0Type/Count and groupBCoin1Type/Count (required for Group B).
- Optionally add a 3rd coin to each group (groupACoin2, groupBCoin2).
- Groups should differ by at least 5¢ so the comparison is meaningful.
- Mix the correct answer across challenges (sometimes A is more, sometimes B, rarely equal).
${buildTierSection("compare", tier)}
Generate 5-6 challenges progressing in difficulty. Use warm, encouraging instructions.
`;

  const result = await ai.models.generateContent({
    model: "gemini-flash-lite-latest",
    contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: compareSchema },
  });

  const data = result.text ? JSON.parse(result.text) : null;
  if (!data?.challenges?.length) return [];

  return (data.challenges as FlatChallenge[])
    .map((flat): CoinCounterChallenge | null => {
      const groupA = collectCoinDefs(flat, "groupACoin", 3);
      const groupB = collectCoinDefs(flat, "groupBCoin", 3);
      if (!groupA || !groupB) return null;

      // Always derive correctGroup from actual values
      const totalA = coinDefTotal(groupA);
      const totalB = coinDefTotal(groupB);
      const correctGroup: "A" | "B" | "equal" =
        totalA > totalB ? "A" : totalB > totalA ? "B" : "equal";

      return {
        id: flat.id as string,
        type: "compare",
        instruction: flat.instruction as string,
        hint: (flat.hint as string) || "Count each group's total first!",
        groupA,
        groupB,
        correctGroup,
      };
    })
    .filter((c): c is CoinCounterChallenge => c !== null);
}

async function generateMakeChangeChallenges(
  topic: string,
  gradeLevel: string,
  gradeBand: string,
  tier: SupportTier | null,
  scopeSection = '',
): Promise<CoinCounterChallenge[]> {
  const prompt = `
Create an educational MAKE CHANGE activity for "${topic}" (${gradeLevel} students).
Theme: ${randomTheme()}.
${scopeSection}
Students calculate change from a purchase. Show what was paid and item cost, student computes the difference.

${gradeCoinsPrompt(gradeBand)}

For each challenge:
- Set paidAmount (in cents) — the amount the student pays.
- Set itemCost (in cents) — what the item costs.
- paidAmount MUST be GREATER than itemCost (you can't owe negative change).
- Use round, grade-appropriate amounts:
  ${gradeBand === "K" || gradeBand === "1"
    ? "K-1: paidAmount should be 25¢, 50¢, or 75¢. itemCost should be 5-40¢."
    : "Grade 2+: paidAmount can be up to 100¢ ($1.00). itemCost up to 75¢."}
- The instruction text MUST match the numeric values exactly. If paidAmount is 50 and itemCost is 35,
  the instruction must say "50 cents" and "35 cents" — never different numbers.
${buildTierSection("make-change", tier)}
Generate 5-6 challenges progressing in difficulty. Use warm, encouraging instructions.
`;

  const result = await ai.models.generateContent({
    model: "gemini-flash-lite-latest",
    contents: prompt,
    config: { responseMimeType: "application/json", responseSchema: makeChangeSchema },
  });

  const data = result.text ? JSON.parse(result.text) : null;
  if (!data?.challenges?.length) return [];

  return (data.challenges as FlatChallenge[])
    .map((flat): CoinCounterChallenge | null => {
      const paid = typeof flat.paidAmount === "number" ? flat.paidAmount : undefined;
      const cost = typeof flat.itemCost === "number" ? flat.itemCost : undefined;
      if (paid == null || cost == null) return null;
      // Reject nonsensical: paid must exceed cost
      if (paid <= cost) return null;
      // Paid with something that exists (contract G7): a quarter, 50¢, three quarters, a dollar. A "75-cent coin"
      // or "a 95 cents coin" in the model's words is rewritten in code; an amount no payment makes is dropped.
      const payment = paidWithOrNull(paid, gradeCoinPool(gradeBand).includes("half-dollar"));
      if (!payment) return null;
      const text = String(flat.instruction ?? "");
      const fakeCoin = (text.match(/(\d+)[- ]?(?:cents?|¢)[- ](?:coin|piece)/gi) ?? [])
        .some((m) => ![1, 5, 10, 25, 50, 100].includes(parseInt(m, 10)));

      return {
        id: flat.id as string,
        type: "make-change",
        instruction: fakeCoin || !text.includes(String(cost)) || !text.includes(String(paid))
          ? `Something costs ${cost}¢. You pay with ${payment} (${paid}¢). How much change do you get back?`
          : text,
        hint: (flat.hint as string) || "Subtract the cost from what you paid!",
        paidAmount: paid,
        itemCost: cost,
        correctChange: paid - cost, // always derive
      };
    })
    .filter((c): c is CoinCounterChallenge => c !== null);
}

const showAmountSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    challenges: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          thing: { type: Type.STRING, description: "Something small a child could buy, 2-4 words with 'a' or 'an', no numbers or prices (e.g. 'a sticker')" },
        },
        required: ["thing"],
      },
      description: "5-6 things to buy, all different",
    },
  },
  required: ["challenges"],
};

const SHOW_AMOUNT_COUNT = 4;
const FALLBACK_THINGS = ["a sticker", "a pencil", "a small toy car", "a bouncy ball", "a bookmark", "a juice box"];

/** The largest amount a show-amount ask may name: the band's, lowered by a bound the objective states ("within 20"). */
function showAmountCeiling(gradeBand: string, scope: PedagogicalScope): number {
  const band = gradeBand === "K" ? 20 : gradeBand === "1" ? 50 : 99;
  const bounds = [scope.topic, scope.intent, scope.objectiveText]
    .map((t) => (t ?? "").match(/\b(?:to|within|up to|under)\s+(\d{1,3})\b/i))
    .filter((m): m is RegExpMatchArray => !!m)
    .map((m) => parseInt(m[1], 10) - (/under/i.test(m[0]) ? 1 : 0));
  return Math.max(2, Math.min(band, ...bounds));
}

/** 5-6 small things a child could buy, for asks that code writes around them; the fallback list fills a short reply. */
async function thingsToBuy(topic: string, gradeLevel: string, scopeSection: string, count: number): Promise<string[]> {
  let things: string[] = [];
  try {
    const result = await ai.models.generateContent({
      model: "gemini-flash-lite-latest",
      contents: `Lesson topic: "${topic}" (${gradeLevel} students). Theme: ${randomTheme()}.
${scopeSection}
List 5-6 different small things a child could buy or save for that fit the topic, each 2-4 words starting with "a" or "an"
(e.g. "a sticker", "an apple"). No numbers, prices or coin names.`,
      config: { responseMimeType: "application/json", responseSchema: showAmountSchema },
    });
    const data = result.text ? JSON.parse(result.text) : null;
    things = ((data?.challenges ?? []) as FlatChallenge[])
      .map((f) => String(f.thing ?? "").trim().replace(/[.!]+$/, ""))
      .filter((t) => /^(a|an) [a-z][a-z' -]{1,30}$/i.test(t) && !/\d|cent|¢|penn|nickel|dime|quarter|dollar/i.test(t));
  } catch (err) {
    console.warn("[CoinCounter] things to buy failed; using the fallback list", err);
  }
  things = Array.from(new Set(things.map((t) => t.toLowerCase())));
  if (things.length < count) things = [...things, ...FALLBACK_THINGS.filter((t) => !things.includes(t))];
  return things;
}

/**
 * show-amount: the amounts, the bins and the ask are code's (distinct per session, within the ceiling, never a single
 * coin's value so the ask is a mix). The model only names what each amount is for; a name with a number is dropped.
 */
async function generateShowAmountChallenges(
  topic: string,
  gradeLevel: string,
  gradeBand: string,
  scope: PedagogicalScope,
  scopeSection = '',
): Promise<CoinCounterChallenge[]> {
  const ceiling = showAmountCeiling(gradeBand, scope);
  const bins = gradeCoinPool(gradeBand).filter((c) => COIN_VALUES[c] <= ceiling);
  const single = new Set(bins.map((c) => COIN_VALUES[c]));
  const low = ceiling >= 8 ? 6 : 2;
  const pool = Array.from({ length: ceiling - low + 1 }, (_, i) => low + i).filter((n) => !single.has(n));
  const amounts = (pool.length ? pool : [ceiling])
    .map((n) => ({ n, k: Math.random() })).sort((a, b) => a.k - b.k)
    .slice(0, SHOW_AMOUNT_COUNT).map(({ n }) => n).sort((a, b) => a - b);

  const things = await thingsToBuy(topic, gradeLevel, scopeSection, amounts.length);

  return amounts.map((amount, i) => ({
    id: `s${i + 1}`,
    type: "show-amount" as const,
    instruction: showAmountAsk(amount, things[i]),
    hint: "Put in big coins first, then count on with smaller ones.",
    targetAmount: amount,
    availableCoins: bins,
  }));
}

// ===========================================================================
// Fallbacks — one per type, correct by construction
// ===========================================================================

const FALLBACKS: Record<string, CoinCounterChallenge> = {
  identify: {
    id: "c1",
    type: "identify",
    instruction: "Which coin is the nickel?",
    hint: "A nickel is bigger than a penny but smaller than a quarter.",
    coins: [
      { type: "penny", count: 1 },
      { type: "nickel", count: 1 },
      { type: "dime", count: 1 },
    ],
    targetCoin: "nickel",
    options: ["penny", "nickel", "dime"],
  },
  count: {
    id: "c1",
    type: "count",
    instruction: "How much money is shown?",
    hint: "Add up the value of each coin.",
    displayedCoins: [
      { type: "penny", count: 3 },
      { type: "nickel", count: 1 },
    ],
    correctTotal: 8,
  },
  "make-amount": {
    id: "c1",
    type: "make-amount",
    instruction: "Can you make 15¢?",
    hint: "Try using a dime and some pennies!",
    targetAmount: 15,
    availableCoins: ["penny", "nickel", "dime"],
  },
  compare: {
    id: "c1",
    type: "compare",
    instruction: "Which group has more money?",
    hint: "Count each group's total first.",
    groupA: [{ type: "dime", count: 2 }],
    groupB: [{ type: "nickel", count: 3 }],
    correctGroup: "A",
  },
  "make-change": {
    id: "c1",
    type: "make-change",
    instruction: "You pay 50¢ for a 35¢ item. What's your change?",
    hint: "Subtract the cost from what you paid.",
    paidAmount: 50,
    itemCost: 35,
    correctChange: 15,
  },
  "show-amount": {
    id: "c1",
    type: "show-amount",
    instruction: showAmountAsk(17),
    hint: "Put in big coins first, then count on with smaller ones.",
    targetAmount: 17,
    availableCoins: ["penny", "nickel", "dime"],
  },
};

const SPACE_COUNT = 5;

/**
 * A count, compare, make-amount, show-amount or make-change session picked by code from the money item
 * spaces at the requested tier (coinCounterItemSpace.ts), or null: no tier, identify, K count-like (its
 * enacted count keeps its own sets, R9), no space fits the lesson, or the band cannot fill a session.
 */
async function coinsFromItemSpace(opts: {
  mode?: string; difficulty?: string; topic: string; intent?: string; grade?: string; gradeLevel: string;
  gradeBand: string; scope: PedagogicalScope; scopeSection: string;
}): Promise<CoinCounterChallenge[] | null> {
  const band = difficultyBand(opts.difficulty);
  const modes: CoinSpaceMode[] = ['count-like', 'count-mixed', 'compare', 'make-amount', 'show-amount', 'make-change'];
  const mode = modes.find((m) => m === opts.mode);
  if (!band || !mode || (mode === 'count-like' && opts.gradeBand === 'K')) return null;
  const change = mode === 'make-change';
  const spaceId = change ? 'make-change' : 'coin-sets';
  const task: Record<CoinSpaceMode, string> = {
    'count-like': 'counts a set of one kind of coin to find its value in cents.',
    'count-mixed': 'counts a set of mixed coins to find its value in cents.',
    compare: 'finds which of two groups of coins is worth more by counting the value of each.',
    'make-amount': 'makes an amount of money in cents with coins.',
    'show-amount': 'shows an amount of money in cents with coins.',
    'make-change': 'finds how much change a buyer gets back after paying.',
  };
  const space = await resolveItemSpace(`Lesson: ${opts.intent || opts.topic}. In this activity the learner ${task[mode]}`, opts.grade, [spaceId]);
  if (space !== spaceId) return null;
  const log = (m: string) => console.log(`[CoinCounter] Item space ${space}: ${m}`);
  const pool = gradeCoinPool(opts.gradeBand);
  const tier = opts.difficulty!.toLowerCase().trim() as "easy" | "medium" | "hard";
  let challenges: CoinCounterChallenge[];
  if (change) {
    const things = await thingsToBuy(opts.topic, opts.gradeLevel, opts.scopeSection, SPACE_COUNT);
    challenges = changeChallenges({ pick: tierPick(getItemSpace(space), log), band, count: SPACE_COUNT, pool, things });
  } else {
    const scope = coinSetScope(mode, pool, showAmountCeiling(opts.gradeBand, opts.scope));
    const pick = tierPick(getItemSpace(space), log, scope);
    if (mode === 'count-like' || mode === 'count-mixed') {
      challenges = countChallenges({ pick, band, count: SPACE_COUNT, scope, like: mode === 'count-like' });
    } else if (mode === 'compare') {
      challenges = compareChallenges({ pick, band, count: SPACE_COUNT, scope, tier });
    } else {
      const things = await thingsToBuy(opts.topic, opts.gradeLevel, opts.scopeSection, SPACE_COUNT);
      const bins = mode === 'show-amount' ? pool.filter((c) => COIN_VALUES[c] <= showAmountCeiling(opts.gradeBand, opts.scope)) : pool;
      challenges = amountChallenges({ pick, band, count: SPACE_COUNT, scope, mode, pool: bins, things });
    }
  }
  log(`${mode} band [${band.join(', ')}]: `
    + (challenges.length ? challenges.map((c) => `${c.itemSpace!.structure}@${c.itemSpace!.beta}`).join(' ') : 'no session fits; own path kept'));
  return challenges.length ? challenges : null;
}

// ===========================================================================
// Main generator — dispatches to per-type sub-generators
// ===========================================================================

type CoinCounterConfig = Partial<{
  targetEvalMode?: string;
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * Second axis of the two-field contract: targetEvalMode = which skill,
   * difficulty = how much on-screen scaffolding within it. NEVER inflates magnitude.
   */
  difficulty?: string;
}>;

export const generateCoinCounter = async (
  ctx: GenerationContext,
): Promise<CoinCounterData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const scopeSection = buildScopePromptSection(ctx.scope);
  const config = ctx.raw as CoinCounterConfig;
  // ── Resolve eval mode ──
  const evalConstraint = resolveEvalModeConstraint(
    "coin-counter",
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );
  logEvalModeResolution("CoinCounter", config?.targetEvalMode, evalConstraint);

  // Canonical objective grade wins; the prose parser is only the fallback
  // (contract G2, 14m template).
  const gradeBand = coinCounterGradeBandFromGrade(ctx.grade) ?? resolveGradeBand(gradeLevel);
  const allowedTypes = evalConstraint?.allowedTypes ?? Object.keys(CHALLENGE_TYPE_DOCS);

  // ── Resolve support tier (drives application for single OR blended sessions) ──
  const supportTier = normalizeSupportTier(config?.difficulty);

  // ── Item-space path: with a tier, code picks the coins and prices (the tier keeps its scaffolds). ──
  const spaced = await coinsFromItemSpace({
    mode: config?.targetEvalMode, difficulty: config?.difficulty, topic, intent: (config as { intent?: string })?.intent,
    grade: ctx.grade, gradeLevel, gradeBand, scope: ctx.scope, scopeSection,
  });

  // ── Dispatch sub-generators in parallel ──
  const generators: Promise<CoinCounterChallenge[]>[] = [];
  const typeOrder: string[] = [];

  for (const type of spaced ? [] : allowedTypes) {
    typeOrder.push(type);
    switch (type) {
      case "identify":
        generators.push(generateIdentifyChallenges(topic, gradeLevel, gradeBand, supportTier, scopeSection));
        break;
      case "count":
        // count-like = single coin type, count-mixed or unconstrained = mixed
        generators.push(
          generateCountChallenges(
            topic,
            gradeLevel,
            gradeBand,
            config?.targetEvalMode === "count-like",
            supportTier,
            scopeSection,
          ),
        );
        break;
      case "make-amount":
        generators.push(generateMakeAmountChallenges(topic, gradeLevel, gradeBand, supportTier, scopeSection));
        break;
      case "compare":
        generators.push(generateCompareChallenges(topic, gradeLevel, gradeBand, supportTier, scopeSection));
        break;
      case "make-change":
        generators.push(generateMakeChangeChallenges(topic, gradeLevel, gradeBand, supportTier, scopeSection));
        break;
      case "show-amount":
        generators.push(generateShowAmountChallenges(topic, gradeLevel, gradeBand, ctx.scope, scopeSection));
        break;
    }
  }

  const results = spaced ? [spaced] : await Promise.all(generators);

  // ── Combine results ──
  let challenges: CoinCounterChallenge[] = results.flat();

  // ── Dedup: drop cards the student would perceive as byte-identical (same coin
  // set / amount). Mirrors the oracle's duplicate-card check so a dup never ships. ──
  const seenSig = new Set<string>();
  const beforeDedup = challenges.length;
  challenges = challenges.filter((c) => {
    const s = challengeSignature(c);
    if (seenSig.has(s)) return false;
    seenSig.add(s);
    return true;
  });
  if (challenges.length < beforeDedup) {
    console.log(`[CoinCounter] Deduped ${beforeDedup - challenges.length} duplicate card(s)`);
  }

  // Re-assign IDs sequentially
  challenges = challenges.map((c, i) => ({ ...c, id: `c${i + 1}` }));

  // ── Fallback if empty ──
  if (challenges.length === 0) {
    const fallbackType = allowedTypes[0] ?? "identify";
    console.log(`[CoinCounter] No valid challenges — using ${fallbackType} fallback`);
    challenges = [FALLBACKS[fallbackType] ?? FALLBACKS.identify];
  }

  // Pick title/description from the first successful result
  let title = "Coin Counting Fun!";
  let description = "Practice identifying, counting, and using coins.";
  for (let i = 0; i < results.length; i++) {
    if (results[i].length > 0) {
      // The sub-generator returned challenges but we need the wrapper title
      // Use a generic themed title since sub-generators don't return it separately
      break;
    }
  }

  // ── Build title from first successful Gemini response ──
  // Re-fetch from the raw responses would require caching; use a descriptive default
  const typeLabels: Record<string, string> = {
    identify: "Coin Identification",
    count: "Counting Coins",
    "make-amount": "Making Amounts",
    compare: "Comparing Coin Groups",
    "make-change": "Making Change",
    "show-amount": "Showing Amounts",
  };
  if (allowedTypes.length === 1) {
    title = `${typeLabels[allowedTypes[0]] ?? "Coin"} Fun!`;
    description = `Practice ${(typeLabels[allowedTypes[0]] ?? "coin skills").toLowerCase()} with coins.`;
  }

  const typeBreakdown = challenges.map((c) => c.type).join(", ");
  console.log(`[CoinCounter] Final: ${challenges.length} challenge(s) → [${typeBreakdown}]`);

  const data: CoinCounterData = {
    title,
    description,
    challenges,
    gradeBand: gradeBand as "K" | "1" | "2" | "3",
  };

  // ── Apply support tier (visual scaffolds are data-level; identify ignores
  //    showCoinValues by component contract, so a single value is correct for any blend) ──
  if (supportTier) {
    // value-label withdrawal is uniform across every value-bearing mode at a given tier.
    data.showCoinValues = resolveSupportStructure("count", supportTier).showCoinValues;
    // running total = the make-amount tracking aid AND the G1 enacted count-like
    // accumulation display — the 'count' and 'make-amount' fades are identical
    // (easy only), so one data-level value serves both.
    data.showRunningTotal = resolveSupportStructure("make-amount", supportTier).showRunningTotal;
    data.supportTier = supportTier;
    console.log(
      `[CoinCounter] Support tier "${supportTier}" applied `
      + `(showCoinValues=${data.showCoinValues}, showRunningTotal=${data.showRunningTotal})`,
    );
  }

  return data;
};
