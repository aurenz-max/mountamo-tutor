import { Type, Schema } from "../aiProvider/aiTypes";
import {
  CoordinateGraphData,
  CoordinateGraphChallenge,
} from "../../primitives/visual-primitives/math/CoordinateGraph";
import { ai } from "../geminiClient";
import type { GenerationContext } from "../generation/generationContext";
import {
  resolveEvalModeConstraint,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode";
import { buildScopePromptSection } from "../scopeContext";
import { shuffleIndexedChoices } from "../../utils/choiceOrder";
import { optionIsKey, parseNumber, parsePoint } from "../../primitives/visual-primitives/math/coordinateGraphWorkspace";

// ============================================================================
// Eval Mode Configuration
// ============================================================================

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  plot_point: {
    promptDoc:
      '"plot_point": Student clicks a grid intersection to plot given coordinates.',
    schemaDescription: "'plot_point' (click to plot)",
  },
  read_point: {
    promptDoc:
      '"read_point": A point is shown; student identifies its coordinates from 4 MC options.',
    schemaDescription: "'read_point' (identify coordinates)",
  },
  find_slope: {
    promptDoc:
      '"find_slope": Two points shown with line; student picks slope from 4 MC options.',
    schemaDescription: "'find_slope' (calculate slope)",
  },
  find_intercept: {
    promptDoc:
      '"find_intercept": A line is drawn; student picks the y-intercept from 4 MC options.',
    schemaDescription: "'find_intercept' (find y-intercept)",
  },
};

// ============================================================================
// Support Tiers (config.difficulty — within-mode scaffolding + problem shape)
// ============================================================================

type SupportTier = "easy" | "medium" | "hard";
const SUPPORT_TIERS: readonly SupportTier[] = ["easy", "medium", "hard"];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; grade-band defaults stand). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? "";
  return (SUPPORT_TIERS as readonly string[]).includes(d)
    ? (d as SupportTier)
    : null;
}

/**
 * Per-challenge on-screen scaffold flags. Each maps to one always-on (or, for
 * drop-lines, newly-added) perception aid in CoordinateGraph.tsx. Existing aids
 * default ON when the flag is absent (no-tier path unchanged); the NEW
 * `showDropLines` aid defaults OFF and only turns on at the easy tier.
 */
interface SupportScaffold {
  showHoverReadout: boolean; // plot_point: live (x,y) echo under the hover ghost
  showDropLines: boolean; // read_point: dashed lines from point to each axis (NEW)
  showAxisLabels: boolean; // all: numeric tick labels on the axes
  showRiseRunGuides: boolean; // find_slope: dashed rise/run triangle
  showRiseRunLabels: boolean; // find_slope: "rise = N" / "run = N" numeric labels
  showPointLabels: boolean; // find_slope: (x,y) text beside each point
  showEquationLabel: boolean; // find_intercept: y = mx + b label (states the intercept!)
  showInterceptMarker: boolean; // find_intercept: pulsing "?" marker at the crossing
  promptLines: string[];
}

/** Withdraw on-screen support as the tier hardens. Resolved per challenge from
 *  its OWN mode so blended/auto sessions get difficulty too. NEVER changes numbers. */
function resolveSupportStructure(type: string, tier: SupportTier): SupportScaffold {
  const base: SupportScaffold = {
    showHoverReadout: true,
    showDropLines: false,
    showAxisLabels: true,
    showRiseRunGuides: true,
    showRiseRunLabels: true,
    showPointLabels: true,
    showEquationLabel: true,
    showInterceptMarker: true,
    promptLines: [],
  };

  switch (type) {
    case "plot_point":
      if (tier === "easy") {
        base.promptLines.push(
          'EASY: the live "(x, y)" hover readout and labeled axis ticks stay on — the student can confirm the coordinates before clicking.'
        );
      } else if (tier === "medium") {
        base.showHoverReadout = false;
        base.promptLines.push(
          "MEDIUM: hide the live hover readout (the student commits without the coordinate echo); axis ticks stay labeled."
        );
      } else {
        base.showHoverReadout = false;
        base.showAxisLabels = false;
        base.promptLines.push(
          "HARD: no hover readout and no axis-tick labels — the student counts from the origin and plots unaided."
        );
      }
      break;
    case "read_point":
      if (tier === "easy") {
        base.showDropLines = true;
        base.promptLines.push(
          "EASY: dashed drop-lines connect the point to each axis and the ticks are labeled — the student reads each coordinate directly."
        );
      } else if (tier === "medium") {
        base.promptLines.push(
          "MEDIUM: no drop-lines; axis ticks stay labeled."
        );
      } else {
        base.showAxisLabels = false;
        base.promptLines.push(
          "HARD: no drop-lines and no axis labels — the student counts gridlines from the origin."
        );
      }
      break;
    case "find_slope":
      if (tier === "easy") {
        base.promptLines.push(
          'EASY: the rise/run triangle is drawn with "rise = " / "run = " values and both point coordinates are labeled.'
        );
      } else if (tier === "medium") {
        base.showRiseRunLabels = false;
        base.promptLines.push(
          "MEDIUM: keep the rise/run triangle but hide its numeric labels — the student measures rise and run. Point coordinates stay labeled."
        );
      } else {
        base.showRiseRunGuides = false;
        base.showRiseRunLabels = false;
        base.showPointLabels = false;
        base.promptLines.push(
          "HARD: no rise/run triangle, no numeric guides, no point-coordinate labels — the student reads both points off the grid and computes the slope unaided."
        );
      }
      break;
    case "find_intercept":
      if (tier === "easy") {
        base.promptLines.push(
          "EASY: the y = mx + b equation label and the highlighted y-axis crossing marker are both shown."
        );
      } else if (tier === "medium") {
        base.showEquationLabel = false;
        base.promptLines.push(
          "MEDIUM: hide the equation label (it states the intercept); keep the highlighted crossing marker so the student knows where to read."
        );
      } else {
        base.showEquationLabel = false;
        base.showInterceptMarker = false;
        base.promptLines.push(
          "HARD: no equation label and no crossing marker — the student locates where the line meets the y-axis unaided."
        );
      }
      break;
  }
  return base;
}

/** Second axis: one in-mode STRUCTURAL lever (slope/intercept cleanliness) so the
 *  MC compute-modes don't produce byte-identical problems across tiers. Prompt-shaped
 *  (the existing post-validation keeps slopes clean); stays in-grid — structure, not magnitude. */
function resolveProblemShape(type: string, tier: SupportTier): { promptLines: string[] } {
  const lines: string[] = [];
  if (type === "find_slope") {
    if (tier === "easy")
      lines.push(
        "STRUCTURE: use only integer slopes (e.g. 1, 2, -3) with small, exact rise and run."
      );
    else if (tier === "medium")
      lines.push(
        "STRUCTURE: mix integer and unit-fraction slopes (1/2, -1/3, 2). Keep all points in range and fractions clean."
      );
    else
      lines.push(
        "STRUCTURE: use non-unit fraction slopes (2/3, -3/4, 3/5) that require reducing rise/run. Keep every point in range — harder STRUCTURE, not bigger numbers."
      );
  } else if (type === "find_intercept") {
    if (tier === "easy")
      lines.push(
        "STRUCTURE: integer slopes so the line crosses the y-axis at an obvious integer; a defining point may sit on the y-axis."
      );
    else if (tier === "medium")
      lines.push(
        "STRUCTURE: integer or simple-fraction slopes; neither defining point lies on the y-axis (the student extends the line)."
      );
    else
      lines.push(
        "STRUCTURE: fractional slopes with defining points far from the y-axis, so the crossing must be extrapolated. Keep numbers in range — harder STRUCTURE, not bigger."
      );
  }
  return { promptLines: lines };
}

const TIER_GUARDRAIL =
  "Keep every coordinate within the stated grid range — this tier changes how much on-screen help is shown and the problem STRUCTURE (slope cleanliness, point placement), NOT the size of the numbers.";

/** Merge the scaffolding (how much help) and problem-shape (how hard a problem)
 *  prompt lines into one block the sub-generator injects. */
function buildTierPromptSection(type: string, tier: SupportTier): string {
  const all = [
    TIER_GUARDRAIL,
    ...resolveSupportStructure(type, tier).promptLines,
    ...resolveProblemShape(type, tier).promptLines,
  ];
  return `\n\n## SUPPORT TIER "${tier}"\n${all.map((l) => `- ${l}`).join("\n")}\n`;
}

// ============================================================================
// Helpers
// ============================================================================

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

function simplifyFraction(num: number, den: number): string {
  if (den === 0) return "undefined";
  if (num === 0) return "0";
  const sign = (num < 0) !== (den < 0) ? -1 : 1;
  const n = Math.abs(num);
  const d = Math.abs(den);
  const g = gcd(n, d);
  const sn = sign * (n / g);
  const sd = d / g;
  return sd === 1 ? `${sn}` : `${sn}/${sd}`;
}

function getGridRange(
  gradeLevel: string,
  challengeType: string
): { gridMin: number; gridMax: number } {
  // Slope and intercept always need four quadrants
  if (challengeType === "find_slope" || challengeType === "find_intercept") {
    return { gridMin: -10, gridMax: 10 };
  }
  // For plotting/reading, younger grades use first quadrant
  if (/[6-9]|1[0-2]|algebra|pre-?calc/i.test(gradeLevel)) {
    return { gridMin: -10, gridMax: 10 };
  }
  return { gridMin: 0, gridMax: 10 };
}


/**
 * One choice is the key and the four are different: a repeated choice, or a second one whose value is the key
 * ("4/6" beside "2/3"), is replaced by the first unused distractor from `extras`. The live adapter refuses an item
 * that still breaks this.
 */
function repairChoices(ch: CoordinateGraphChallenge, extras: string[]): void {
  const opts = [ch.option0 ?? "", ch.option1 ?? "", ch.option2 ?? "", ch.option3 ?? ""];
  const key = ch.correctOptionIndex ?? 0;
  // Compared by value, so "5/5" beside "1" counts as a repeat.
  const norm = (o: string) => {
    const v = ch.type === "read_point" ? parsePoint(o) : parseNumber(o);
    return v == null ? o.replace(/\s/g, "") : JSON.stringify(v);
  };
  const seen = new Set([norm(opts[key])]);
  for (let i = 0; i < 4; i++) {
    if (i === key) continue;
    if (!opts[i] || seen.has(norm(opts[i])) || optionIsKey(ch, opts[i])) {
      const next = extras.find((e) => !seen.has(norm(e)) && !optionIsKey(ch, e));
      if (next) opts[i] = next;
    }
    seen.add(norm(opts[i]));
  }
  // The model and the key-repair path both favour a fixed slot for the key, so code places it.
  const placed = shuffleIndexedChoices(opts, key, `${ch.id}|${ch.instruction}|${Math.random()}`);
  [ch.option0, ch.option1, ch.option2, ch.option3] = placed.options;
  ch.correctOptionIndex = placed.correctIndex;
}

/** An instruction that states the answer is replaced by the plain ask. */
function plainAsk(instruction: string, leaks: boolean, ask: string): string {
  return leaks ? ask : instruction;
}

// ============================================================================
// Schemas (one per challenge type — orchestrator pattern)
// ============================================================================

const plotPointSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "Short, student-friendly title for the challenge set",
    },
    challenges: {
      type: Type.ARRAY,
      description: "Array of 5 plot-point challenges",
      items: {
        type: Type.OBJECT,
        properties: {
          instruction: {
            type: Type.STRING,
            description:
              'Clear instruction, e.g. "Plot the point (3, -2) on the coordinate plane"',
          },
          hint: {
            type: Type.STRING,
            description:
              "Helpful hint about plotting (vary across challenges)",
          },
          targetX: {
            type: Type.NUMBER,
            description: "X-coordinate the student must click (integer)",
          },
          targetY: {
            type: Type.NUMBER,
            description: "Y-coordinate the student must click (integer)",
          },
        },
        required: ["instruction", "hint", "targetX", "targetY"],
      },
    },
  },
  required: ["title", "challenges"],
};

const readPointSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Short title" },
    challenges: {
      type: Type.ARRAY,
      description: "Array of 5 read-point challenges",
      items: {
        type: Type.OBJECT,
        properties: {
          instruction: {
            type: Type.STRING,
            description:
              'Ask student to identify coordinates, e.g. "What are the coordinates of the highlighted point?"',
          },
          hint: { type: Type.STRING, description: "Helpful hint" },
          pointX: {
            type: Type.NUMBER,
            description: "X-coordinate of displayed point (integer)",
          },
          pointY: {
            type: Type.NUMBER,
            description: "Y-coordinate of displayed point (integer)",
          },
          option0: {
            type: Type.STRING,
            description: 'MC option, e.g. "(3, 2)"',
          },
          option1: { type: Type.STRING, description: "MC option" },
          option2: { type: Type.STRING, description: "MC option" },
          option3: { type: Type.STRING, description: "MC option" },
          correctOptionIndex: {
            type: Type.NUMBER,
            description: "Index (0-3) of the correct option",
          },
        },
        required: [
          "instruction",
          "hint",
          "pointX",
          "pointY",
          "option0",
          "option1",
          "option2",
          "option3",
          "correctOptionIndex",
        ],
      },
    },
  },
  required: ["title", "challenges"],
};

const findSlopeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Short title" },
    challenges: {
      type: Type.ARRAY,
      description: "Array of 5 find-slope challenges",
      items: {
        type: Type.OBJECT,
        properties: {
          instruction: {
            type: Type.STRING,
            description:
              'E.g. "Find the slope of the line through the two points"',
          },
          hint: { type: Type.STRING, description: "Slope calculation hint" },
          x1: {
            type: Type.NUMBER,
            description: "First point X (integer)",
          },
          y1: {
            type: Type.NUMBER,
            description: "First point Y (integer)",
          },
          x2: {
            type: Type.NUMBER,
            description: "Second point X (integer)",
          },
          y2: {
            type: Type.NUMBER,
            description: "Second point Y (integer)",
          },
          option0: {
            type: Type.STRING,
            description: 'Slope option, e.g. "2/3" or "-1"',
          },
          option1: { type: Type.STRING, description: "Slope option" },
          option2: { type: Type.STRING, description: "Slope option" },
          option3: { type: Type.STRING, description: "Slope option" },
          correctOptionIndex: {
            type: Type.NUMBER,
            description: "Index (0-3) of the correct slope",
          },
        },
        required: [
          "instruction",
          "hint",
          "x1",
          "y1",
          "x2",
          "y2",
          "option0",
          "option1",
          "option2",
          "option3",
          "correctOptionIndex",
        ],
      },
    },
  },
  required: ["title", "challenges"],
};

const findInterceptSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Short title" },
    challenges: {
      type: Type.ARRAY,
      description: "Array of 5 find-intercept challenges",
      items: {
        type: Type.OBJECT,
        properties: {
          instruction: {
            type: Type.STRING,
            description:
              'E.g. "Where does this line cross the y-axis?"',
          },
          hint: {
            type: Type.STRING,
            description: "Y-intercept hint",
          },
          x1: { type: Type.NUMBER, description: "First point X (integer)" },
          y1: { type: Type.NUMBER, description: "First point Y (integer)" },
          x2: { type: Type.NUMBER, description: "Second point X (integer)" },
          y2: { type: Type.NUMBER, description: "Second point Y (integer)" },
          option0: {
            type: Type.STRING,
            description: 'Y-intercept option, e.g. "3" or "-2"',
          },
          option1: { type: Type.STRING, description: "Option" },
          option2: { type: Type.STRING, description: "Option" },
          option3: { type: Type.STRING, description: "Option" },
          correctOptionIndex: {
            type: Type.NUMBER,
            description: "Index (0-3) of the correct y-intercept",
          },
          equationLabel: {
            type: Type.STRING,
            description:
              'Equation in slope-intercept form, e.g. "y = 2x + 3"',
          },
        },
        required: [
          "instruction",
          "hint",
          "x1",
          "y1",
          "x2",
          "y2",
          "option0",
          "option1",
          "option2",
          "option3",
          "correctOptionIndex",
          "equationLabel",
        ],
      },
    },
  },
  required: ["title", "challenges"],
};

// ============================================================================
// Sub-generators
// ============================================================================

interface RawResult {
  title?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  challenges?: any[];
}

async function callGemini(
  schema: Schema,
  prompt: string
): Promise<RawResult> {
  const result = await ai.models.generateContent({
    model: "gemini-flash-lite-latest",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: schema,
    },
  });
  return result.text ? JSON.parse(result.text) : { challenges: [] };
}

// --- plot_point ---
async function generatePlotPoint(
  topic: string,
  gradeLevel: string,
  gridMin: number,
  gridMax: number,
  tier: SupportTier | null,
  scopeSection = ''
): Promise<{ title: string; challenges: CoordinateGraphChallenge[] }> {
  const prompt = `Generate 5 coordinate plane challenges where a student must plot a point at given coordinates.

Topic: ${topic}
${scopeSection}Grade Level: ${gradeLevel}
Grid Range: ${gridMin} to ${gridMax} on both axes

RULES:
1. All targetX and targetY must be integers between ${gridMin} and ${gridMax}
2. Vary coordinates — don't repeat points or cluster near origin
3. ${gridMin < 0 ? "Include both positive and negative coordinates" : "Use only non-negative coordinates"}
4. Each instruction must state the exact point, e.g. "Plot the point (3, -2) on the coordinate plane"
5. Vary hints: some about x-axis direction, some about y-axis, some about quadrants
6. Make instructions age-appropriate for ${gradeLevel}
7. DO NOT place points at (0,0)${tier ? buildTierPromptSection("plot_point", tier) : ""}`;

  const raw = await callGemini(plotPointSchema, prompt);
  const title = raw.title || `Plot Points: ${topic}`;
  const challenges: CoordinateGraphChallenge[] = [];

  for (const ch of raw.challenges ?? []) {
    const x = Math.round(ch.targetX ?? 0);
    const y = Math.round(ch.targetY ?? 0);
    if (x < gridMin || x > gridMax || y < gridMin || y > gridMax) {
      console.warn(`[coordinate-graph] plot_point: rejecting OOB point (${x}, ${y})`);
      continue;
    }
    if (!ch.instruction || !ch.hint) {
      console.warn(`[coordinate-graph] plot_point: rejecting challenge missing instruction/hint`);
      continue;
    }
    challenges.push({
      id: `pp-${challenges.length}`,
      type: "plot_point",
      instruction: ch.instruction,
      hint: ch.hint,
      x1: x,
      y1: y,
      x2: 0,
      y2: 0,
    });
  }

  if (challenges.length === 0) {
    challenges.push({
      id: "pp-fallback-0",
      type: "plot_point",
      instruction: `Plot the point (${Math.min(3, gridMax)}, ${Math.min(2, gridMax)}) on the coordinate plane`,
      hint: "The first number (x) tells you how far to go right. The second number (y) tells you how far to go up.",
      x1: Math.min(3, gridMax),
      y1: Math.min(2, gridMax),
      x2: 0,
      y2: 0,
    });
  }

  return { title, challenges };
}

// --- read_point ---
async function generateReadPoint(
  topic: string,
  gradeLevel: string,
  gridMin: number,
  gridMax: number,
  tier: SupportTier | null,
  scopeSection = ''
): Promise<{ title: string; challenges: CoordinateGraphChallenge[] }> {
  const prompt = `Generate 5 coordinate plane challenges where a point is displayed and the student must identify its coordinates from 4 multiple-choice options.

Topic: ${topic}
${scopeSection}Grade Level: ${gradeLevel}
Grid Range: ${gridMin} to ${gridMax} on both axes

RULES:
1. pointX and pointY must be integers between ${gridMin} and ${gridMax}
2. Exactly ONE option must match "(pointX, pointY)" — include parentheses and comma
3. Distractors should be plausible confusions: swap x/y, negate one coordinate, off by one
4. All options must be in "(x, y)" format
5. correctOptionIndex must point to the correct option (0-3)
6. Vary point locations across challenges
7. DO NOT place points at (0,0)${tier ? buildTierPromptSection("read_point", tier) : ""}`;

  const raw = await callGemini(readPointSchema, prompt);
  const title = raw.title || `Read Coordinates: ${topic}`;
  const challenges: CoordinateGraphChallenge[] = [];

  for (const ch of raw.challenges ?? []) {
    const x = Math.round(ch.pointX ?? 0);
    const y = Math.round(ch.pointY ?? 0);
    if (x < gridMin || x > gridMax || y < gridMin || y > gridMax) {
      console.warn(`[coordinate-graph] read_point: rejecting OOB point (${x}, ${y})`);
      continue;
    }
    if (!ch.instruction || !ch.hint) continue;

    const opts = [ch.option0, ch.option1, ch.option2, ch.option3];
    if (opts.some((o: string) => !o)) continue;

    // Post-validate: ensure correct option actually matches point
    const correctStr = `(${x}, ${y})`;
    let correctIdx = opts.findIndex((o: string) => o.replace(/\s/g, "") === correctStr.replace(/\s/g, ""));
    if (correctIdx === -1) {
      // Fix: insert correct answer at the claimed index
      const claimedIdx = Math.round(ch.correctOptionIndex ?? 0);
      const safeIdx = Math.max(0, Math.min(3, claimedIdx));
      opts[safeIdx] = correctStr;
      correctIdx = safeIdx;
    }

    const item: CoordinateGraphChallenge = {
      id: `rp-${challenges.length}`,
      type: "read_point",
      // The pair is the answer: an instruction that prints it asks nothing.
      instruction: plainAsk(ch.instruction, ch.instruction.replace(/\s/g, "").includes(correctStr.replace(/\s/g, "")),
        "What are the coordinates of the highlighted point?"),
      hint: ch.hint,
      x1: x,
      y1: y,
      x2: 0,
      y2: 0,
      option0: opts[0],
      option1: opts[1],
      option2: opts[2],
      option3: opts[3],
      correctOptionIndex: correctIdx,
    };
    repairChoices(item, [`(${y}, ${x})`, `(${-x}, ${y})`, `(${x}, ${-y})`, `(${x + 1}, ${y})`, `(${x}, ${y + 1})`, `(${x - 1}, ${y})`]);
    challenges.push(item);
  }

  if (challenges.length === 0) {
    challenges.push({
      id: "rp-fallback-0",
      type: "read_point",
      instruction: "What are the coordinates of the highlighted point?",
      hint: "Read the x value (horizontal) first, then the y value (vertical).",
      x1: 4,
      y1: 3,
      x2: 0,
      y2: 0,
      option0: "(4, 3)",
      option1: "(3, 4)",
      option2: "(4, -3)",
      option3: "(-4, 3)",
      correctOptionIndex: 0,
    });
  }

  return { title, challenges };
}

// --- find_slope ---
async function generateFindSlope(
  topic: string,
  gradeLevel: string,
  gridMin: number,
  gridMax: number,
  tier: SupportTier | null,
  scopeSection = ''
): Promise<{ title: string; challenges: CoordinateGraphChallenge[] }> {
  const prompt = `Generate 5 find-slope challenges. Two points are shown on a coordinate plane and the student must calculate the slope.

Topic: ${topic}
${scopeSection}Grade Level: ${gradeLevel}
Grid Range: ${gridMin} to ${gridMax} on both axes

RULES:
1. x1, y1, x2, y2 must be integers between ${gridMin} and ${gridMax}
2. x1 must NOT equal x2 (no undefined slopes)
3. Points must produce "clean" slopes — fractions like 1/2, -2/3, 3, -1, 2/5, etc. Avoid ugly fractions like 7/13.
4. Slope options should be in simplified fraction form: "2/3", "-1", "0", "3/2", etc. (not decimals)
5. Distractors: include reciprocal (run/rise), negated slope, and one random plausible value
6. correctOptionIndex must point to the correct slope (0-3)
7. Vary slopes: include positive, negative, and zero slopes across the 5 challenges
8. Make points well-separated (at least 2 units apart on each axis)${tier ? buildTierPromptSection("find_slope", tier) : ""}`;

  const raw = await callGemini(findSlopeSchema, prompt);
  const title = raw.title || `Find the Slope: ${topic}`;
  const challenges: CoordinateGraphChallenge[] = [];

  for (const ch of raw.challenges ?? []) {
    const x1 = Math.round(ch.x1 ?? 0);
    const y1 = Math.round(ch.y1 ?? 0);
    const x2 = Math.round(ch.x2 ?? 0);
    const y2 = Math.round(ch.y2 ?? 0);

    if (x1 === x2) {
      console.warn(`[coordinate-graph] find_slope: rejecting vertical line`);
      continue;
    }
    if ([x1, y1, x2, y2].some((v) => v < gridMin || v > gridMax)) {
      console.warn(`[coordinate-graph] find_slope: rejecting OOB points`);
      continue;
    }
    if (!ch.instruction || !ch.hint) continue;

    const opts = [ch.option0, ch.option1, ch.option2, ch.option3];
    if (opts.some((o: string) => !o)) continue;

    // Recompute correct slope from points
    const correctSlope = simplifyFraction(y2 - y1, x2 - x1);
    let correctIdx = opts.findIndex(
      (o: string) => o.replace(/\s/g, "") === correctSlope.replace(/\s/g, "")
    );
    if (correctIdx === -1) {
      const claimedIdx = Math.max(0, Math.min(3, Math.round(ch.correctOptionIndex ?? 0)));
      opts[claimedIdx] = correctSlope;
      correctIdx = claimedIdx;
    }

    const rise = y2 - y1, run = x2 - x1;
    const item: CoordinateGraphChallenge = {
      id: `fs-${challenges.length}`,
      type: "find_slope",
      // A stated slope, or "horizontal" on a flat line (its slope is 0), answers the item.
      instruction: plainAsk(ch.instruction, /\b(slope|m)\s*(is|=)\s*-?\d/i.test(ch.instruction)
        || (rise === 0 && /horizontal|flat/i.test(ch.instruction)),
        "Find the slope of the line through the two points."),
      hint: ch.hint,
      x1,
      y1,
      x2,
      y2,
      option0: opts[0],
      option1: opts[1],
      option2: opts[2],
      option3: opts[3],
      correctOptionIndex: correctIdx,
    };
    repairChoices(item, [simplifyFraction(-rise, run), rise !== 0 ? simplifyFraction(run, rise) : "1", `${rise}`, `${run}`,
      simplifyFraction(rise + run, run), simplifyFraction(rise - run, run)]);
    challenges.push(item);
  }

  if (challenges.length === 0) {
    challenges.push({
      id: "fs-fallback-0",
      type: "find_slope",
      instruction: "Find the slope of the line through the two points shown.",
      hint: "Slope = rise / run = (y2 - y1) / (x2 - x1)",
      x1: 1,
      y1: 1,
      x2: 4,
      y2: 7,
      option0: "2",
      option1: "1/2",
      option2: "-2",
      option3: "3",
      correctOptionIndex: 0,
    });
  }

  return { title, challenges };
}

// --- find_intercept ---
async function generateFindIntercept(
  topic: string,
  gradeLevel: string,
  gridMin: number,
  gridMax: number,
  tier: SupportTier | null,
  scopeSection = ''
): Promise<{ title: string; challenges: CoordinateGraphChallenge[] }> {
  const prompt = `Generate 5 find-y-intercept challenges. A line is drawn on a coordinate plane and the student must identify where it crosses the y-axis.

Topic: ${topic}
${scopeSection}Grade Level: ${gradeLevel}
Grid Range: ${gridMin} to ${gridMax} on both axes

RULES:
1. x1, y1, x2, y2 must be integers between ${gridMin} and ${gridMax}
2. x1 must NOT equal x2
3. The line MUST cross the y-axis at an INTEGER value within the grid range
4. equationLabel should show the equation in y = mx + b form, e.g. "y = 2x + 3"
5. Options should be integer y-intercept values as strings, e.g. "3", "-2"
6. Distractors: include the slope value, x-intercept, negated intercept, off-by-one
7. correctOptionIndex must point to the correct y-intercept (0-3)
8. Choose points that define lines with clean slopes (integers or simple fractions)${tier ? buildTierPromptSection("find_intercept", tier) : ""}`;

  const raw = await callGemini(findInterceptSchema, prompt);
  const title = raw.title || `Find the Y-Intercept: ${topic}`;
  const challenges: CoordinateGraphChallenge[] = [];

  for (const ch of raw.challenges ?? []) {
    const x1 = Math.round(ch.x1 ?? 0);
    const y1 = Math.round(ch.y1 ?? 0);
    const x2 = Math.round(ch.x2 ?? 0);
    const y2 = Math.round(ch.y2 ?? 0);

    if (x1 === x2) {
      console.warn(`[coordinate-graph] find_intercept: rejecting vertical line`);
      continue;
    }
    if ([x1, y1, x2, y2].some((v) => v < gridMin || v > gridMax)) {
      console.warn(`[coordinate-graph] find_intercept: rejecting OOB points`);
      continue;
    }
    if (!ch.instruction || !ch.hint) continue;

    const opts = [ch.option0, ch.option1, ch.option2, ch.option3];
    if (opts.some((o: string) => !o)) continue;

    // Recompute y-intercept: b = y1 - (slope * x1)
    const slope = (y2 - y1) / (x2 - x1);
    const yInt = Math.round(y1 - slope * x1);

    // Verify integer intercept within range
    if (Math.abs(y1 - slope * x1 - yInt) > 0.01) {
      console.warn(`[coordinate-graph] find_intercept: rejecting non-integer intercept`);
      continue;
    }
    if (yInt < gridMin || yInt > gridMax) {
      console.warn(`[coordinate-graph] find_intercept: rejecting OOB intercept ${yInt}`);
      continue;
    }

    const correctStr = `${yInt}`;
    let correctIdx = opts.findIndex(
      (o: string) => o.replace(/\s/g, "") === correctStr
    );
    if (correctIdx === -1) {
      const claimedIdx = Math.max(0, Math.min(3, Math.round(ch.correctOptionIndex ?? 0)));
      opts[claimedIdx] = correctStr;
      correctIdx = claimedIdx;
    }

    const item: CoordinateGraphChallenge = {
      id: `fi-${challenges.length}`,
      type: "find_intercept",
      // An equation in the instruction ("y = 2x + 3") or the crossing's pair prints the answer.
      instruction: plainAsk(ch.instruction, /y\s*=|\(\s*0\s*,/i.test(ch.instruction), "Where does this line cross the y-axis?"),
      hint: ch.hint,
      x1,
      y1,
      x2,
      y2,
      option0: opts[0],
      option1: opts[1],
      option2: opts[2],
      option3: opts[3],
      correctOptionIndex: correctIdx,
      equationLabel: ch.equationLabel || `y = ${simplifyFraction(y2 - y1, x2 - x1)}x + ${yInt}`,
    };
    repairChoices(item, [`${-yInt}`, `${yInt + 1}`, `${yInt - 1}`, simplifyFraction(y2 - y1, x2 - x1), `${y1}`, `${y2}`, `${yInt + 2}`]);
    challenges.push(item);
  }

  if (challenges.length === 0) {
    challenges.push({
      id: "fi-fallback-0",
      type: "find_intercept",
      instruction: "Where does this line cross the y-axis?",
      hint: "The y-intercept is the y value where the line crosses the vertical axis (where x = 0).",
      x1: 1,
      y1: 5,
      x2: 3,
      y2: 9,
      option0: "3",
      option1: "2",
      option2: "-3",
      option3: "5",
      correctOptionIndex: 0,
    });
  }

  return { title, challenges };
}

// ============================================================================
// Main Generator (Orchestrator)
// ============================================================================

type CoordinateGraphConfig = Partial<{ targetEvalMode?: string; difficulty?: string }>;

export const generateCoordinateGraph = async (
  ctx: GenerationContext,
): Promise<CoordinateGraphData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const config = ctx.raw as CoordinateGraphConfig;
  const scopeSection = buildScopePromptSection(ctx.scope);
  // Resolve eval mode to challenge type(s)
  const constraint = resolveEvalModeConstraint(
    "coordinate-graph",
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS
  );
  logEvalModeResolution("coordinate-graph", config?.targetEvalMode, constraint);

  // Within-mode support tier (config.difficulty). DRIVES scaffold application for
  // single OR blended sessions; pinnedType is only the prompt tone for one mode.
  const supportTier = normalizeSupportTier(config?.difficulty);
  const pinnedType =
    constraint && constraint.allowedTypes.length === 1
      ? constraint.allowedTypes[0]
      : undefined;

  const challengeTypes = constraint
    ? constraint.allowedTypes
    : Object.keys(CHALLENGE_TYPE_DOCS);

  // Determine grid range based on primary challenge type and grade
  const primaryType = challengeTypes[0] || "plot_point";
  const { gridMin, gridMax } = getGridRange(gradeLevel, primaryType);

  // Generate challenges for each resolved type
  let title = `Coordinate Graph: ${topic}`;
  const allChallenges: CoordinateGraphChallenge[] = [];

  const generators: Record<
    string,
    (
      t: string,
      g: string,
      min: number,
      max: number,
      tier: SupportTier | null,
      scopeSection?: string
    ) => Promise<{ title: string; challenges: CoordinateGraphChallenge[] }>
  > = {
    plot_point: generatePlotPoint,
    read_point: generateReadPoint,
    find_slope: generateFindSlope,
    find_intercept: generateFindIntercept,
  };

  for (const ct of challengeTypes) {
    const gen = generators[ct];
    if (!gen) continue;
    const ctRange = getGridRange(gradeLevel, ct);
    const result = await gen(topic, gradeLevel, ctRange.gridMin, ctRange.gridMax, supportTier, scopeSection);
    if (allChallenges.length === 0) title = result.title;
    allChallenges.push(...result.challenges);
  }

  // If multiple types were generated, use the widest grid range
  const finalGridMin = allChallenges.some(
    (c) => c.type === "find_slope" || c.type === "find_intercept"
  )
    ? -10
    : gridMin;
  const finalGridMax = gridMax;

  // Determine grade band label
  let gradeBand = "6-8";
  if (/k|kinder/i.test(gradeLevel)) gradeBand = "K-2";
  else if (/[1-5]/i.test(gradeLevel) && !/1[0-2]/.test(gradeLevel))
    gradeBand = "3-5";
  else if (/algebra|9|10|11|12|pre-?calc/i.test(gradeLevel))
    gradeBand = "9-12";

  // Apply support tier per challenge (mode-correct for blends). Code owns the
  // scaffold STRUCTURE; the LLM only chose the numbers. Gated on a tier being
  // present, NOT on pinnedType — so blended/auto sessions get difficulty too.
  if (supportTier) {
    for (const ch of allChallenges) {
      const sc = resolveSupportStructure(ch.type, supportTier);
      ch.supportTier = supportTier;
      ch.showHoverReadout = sc.showHoverReadout;
      ch.showDropLines = sc.showDropLines;
      ch.showAxisLabels = sc.showAxisLabels;
      ch.showRiseRunGuides = sc.showRiseRunGuides;
      ch.showRiseRunLabels = sc.showRiseRunLabels;
      ch.showPointLabels = sc.showPointLabels;
      ch.showEquationLabel = sc.showEquationLabel;
      ch.showInterceptMarker = sc.showInterceptMarker;
    }
    console.log(
      `[coordinate-graph] Support tier "${supportTier}" applied per-challenge (${
        pinnedType ? `single-mode ${pinnedType}` : "blended"
      })`
    );
  }

  return {
    title,
    description: `Practice coordinate plane skills with ${topic}`,
    challenges: allChallenges,
    gridMin: finalGridMin,
    gridMax: finalGridMax,
    gradeBand,
  };
};
