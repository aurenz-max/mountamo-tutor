import { Type, Schema, ThinkingLevel } from "../aiProvider/aiTypes";
import type {
  FunctionSketchData,
  FunctionSketchChallenge,
  FeatureMarker,
  SketchKeyFeature,
} from "../../primitives/visual-primitives/math/FunctionSketch";
import { ai } from "../geminiClient";
import type { GenerationContext } from "../generation/generationContext";
import { buildScopePromptSection } from "../scopeContext";
import {
  COMPARE_PROPERTIES, axesFor, comparedCurve, curveRule, expressionContradicts, keyedFeatures, sample, trueFeatures,
  type Axes, type CurveRule,
} from "./functionSketchCurve";
import {
  SKETCH_PASS, familyOf, isStraight, revealSketch, sketchScore,
} from "../../primitives/visual-primitives/math/functionSketchWorkspace";
import {
  resolveEvalModeConstraint,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode/index";

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  'identify-features': {
    promptDoc:
      `"identify-features": Show a curve and ask the student to identify key features `
      + `(roots, maxima, minima, y-intercepts). Each feature has a type, `
      + `coordinates, and a label describing it.`,
    schemaDescription: "'identify-features' (mark features on a given curve)",
  },
  'classify-shape': {
    promptDoc:
      `"classify-shape": Show a curve and ask the student to classify it as linear, `
      + `quadratic, exponential, sinusoidal, logarithmic, or other standard function type. `
      + `Multiple-choice with 4 options.`,
    schemaDescription: "'classify-shape' (identify function family from graph)",
  },
  'sketch-match': {
    promptDoc:
      `"sketch-match": Give a verbal/symbolic description of a function and ask the `
      + `student to sketch it by placing control points. Key features define scoring. `
      + `A reveal curve is shown after submission.`,
    schemaDescription: "'sketch-match' (draw a function from description)",
  },
  'compare-functions': {
    promptDoc:
      `"compare-functions": Show two curves on the same axes and ask which one `
      + `matches a description. Student selects Curve A or Curve B.`,
    schemaDescription: "'compare-functions' (pick which curve matches a description)",
  },
};

type ChallengeType = FunctionSketchChallenge['type'];

// ---------------------------------------------------------------------------
// Support tiers — config.difficulty ('easy'|'medium'|'hard') drives HOW MUCH
// scaffolding the student gets WITHIN the pinned eval mode. Second field of the
// two-field contract (targetEvalMode = WHICH skill, difficulty = HOW MUCH help).
// It withdraws on-screen perception aids (the feature rings/labels), the
// symbolic crutch on sketch-match, and tightens distractor/curve similarity.
// It NEVER changes the numbers, axis ranges, or the task identity.
// ---------------------------------------------------------------------------

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; grade-band defaults stand). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

/** Bespoke, primitive-specific scaffold. Component-side perception aids
 *  (identify-features rings/labels) + instruction-as-scaffold flags
 *  (sketch-match symbolic vs verbal). Do not try to share this shape. */
interface SupportScaffold {
  showFeatureHints: boolean;    // identify-features: draw the ring markers on the curve
  showFeatureLabels: boolean;   // identify-features: name the features (canvas + legend)
  showSketchExpression: boolean; // sketch-match: show the LaTeX expression
  showSketchDescription: boolean; // sketch-match: show the verbal description
  promptLines: string[];        // tone/intent for the LLM (scaffolding axis)
}

const TIER_GUARDRAIL =
  'Keep every number, axis range, and function family within the grade-appropriate scope. '
  + 'This tier changes the SCAFFOLDING shown and the problem STRUCTURE (which cues are visible, '
  + 'how similar the distractors/curves are), NOT raw magnitude.';

/** Scaffolding axis — "how much help?". Defaults = easy (max support); harder
 *  tiers withdraw aids. Returns component-side flags + prompt tone. */
function resolveSupportStructure(type: ChallengeType, tier: SupportTier): SupportScaffold {
  const sc: SupportScaffold = {
    showFeatureHints: true,
    showFeatureLabels: true,
    showSketchExpression: true,
    showSketchDescription: true,
    promptLines: [TIER_GUARDRAIL],
  };

  if (type === 'identify-features') {
    if (tier === 'easy') {
      sc.promptLines.push('EASY: the feature rings AND their names are drawn on the curve — the student confirms, not hunts. Write the instruction to name the feature TYPES to look for (e.g. "Find the two roots and the maximum").');
    } else if (tier === 'medium') {
      sc.showFeatureLabels = false;
      sc.promptLines.push('MEDIUM: rings are drawn but UNNAMED — the student sees WHERE the features are but must say WHAT each is. State how many features without naming their types.');
    } else {
      sc.showFeatureHints = false;
      sc.showFeatureLabels = false;
      sc.promptLines.push('HARD: NO rings, NO names — the student locates every feature on a bare curve unaided. Instruction asks them to find the key features without listing or counting them.');
    }
  }

  if (type === 'sketch-match') {
    if (tier === 'easy') {
      sc.promptLines.push('EASY: provide BOTH a rich verbal description AND the symbolic expression; the student translates a fully-specified function.');
    } else if (tier === 'medium') {
      sc.showSketchExpression = false;
      sc.promptLines.push('MEDIUM: the symbolic expression is withheld — the student works from the verbal description alone, so make it concrete (name the peaks, zeros, and trend).');
    } else {
      sc.showSketchDescription = false;
      sc.promptLines.push('HARD: only the symbolic expression is shown — the student must recall the parent shape from the symbol with no verbal walk-through.');
    }
  }

  if (type === 'classify-shape') {
    if (tier === 'easy') sc.promptLines.push('EASY: phrase the instruction to remind the student which families they are choosing among.');
    else if (tier === 'hard') sc.promptLines.push('HARD: neutral instruction — give no hint about the family.');
  }

  if (type === 'compare-functions') {
    if (tier === 'easy') sc.promptLines.push('EASY: use descriptive curve labels (e.g. "Steady savings" vs "Compounding interest") that hint at each curve\'s behavior.');
    else if (tier === 'hard') sc.promptLines.push('HARD: use neutral curve labels (e.g. "Model A" / "Model B") with no behavioral hint.');
  }

  return sc;
}

/** Structural axis — "how hard a problem?". Pure prompt-shaping (no clean
 *  numeric handle: distractor/curve similarity is semantic), in-mode only,
 *  never magnitude. Empty for modes whose difficulty rides the scaffold axis. */
function resolveProblemShape(type: ChallengeType, tier: SupportTier): { promptLines: string[] } {
  const lines: string[] = [];

  if (type === 'classify-shape') {
    if (tier === 'easy') lines.push('STRUCTURE — distractors FAR APART: the four options must be unmistakable families (e.g. linear vs exponential vs sinusoidal vs constant); a glance distinguishes them.');
    else if (tier === 'medium') lines.push('STRUCTURE — one NEAR distractor: three clear families plus one genuinely confusable with the answer over this x-range.');
    else lines.push('STRUCTURE — distractors NEAR: options must be confusable families that look alike over the shown range (e.g. quadratic vs cubic vs quartic, or exponential vs steep quadratic). The student reasons from curvature/end-behavior, not a glance. Do NOT change the curve\'s own family — only tighten the distractors.');
  }

  if (type === 'compare-functions') {
    if (tier === 'easy') lines.push('STRUCTURE — curves VISUALLY DISTINCT: the two curves differ obviously in shape (e.g. a straight line vs a sharp exponential); the asked-about difference is unmistakable.');
    else if (tier === 'medium') lines.push('STRUCTURE — moderate overlap: the curves share early behavior but diverge later, so the student must look past the start.');
    else lines.push('STRUCTURE — curves SUBTLY DIFFERENT: same or adjacent family with a small parameter difference (e.g. two exponentials with bases 1.5 vs 2, or two parabolas with slightly different vertices) overlapping for much of the range. Keep both curves in-scope and in-range.');
  }

  if (type === 'sketch-match' && tier === 'hard') {
    lines.push('STRUCTURE — prefer a TRANSFORMED parent (shift/scale/reflect) over the bare parent so recalling the shape from the symbol takes real work; stay within the grade\'s function families and axis range.');
  }

  return { promptLines: lines };
}

/** Merge the scaffolding-axis and structural-axis prompt lines into one block. */
function buildTierPromptSection(type: ChallengeType, tier: SupportTier): string {
  const lines = [
    ...resolveSupportStructure(type, tier).promptLines,
    ...resolveProblemShape(type, tier).promptLines,
  ];
  return `\n## SUPPORT TIER "${tier}" (scaffolding + problem structure — NOT number size)\n${lines.map((l) => `- ${l}`).join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// Grade-appropriate guidance
// ---------------------------------------------------------------------------

function getFunctionGuidance(gradeLevel: string): string {
  if (/[6-8]/.test(gradeLevel)) {
    return 'Use linear (y=mx+b), quadratic (y=x²), and simple exponential (y=2^x) functions. Keep coefficients small (1-5). Axis range: -10 to 10.';
  }
  if (/[9]|10/.test(gradeLevel)) {
    return 'Use quadratic, cubic, exponential, and basic trig (sin, cos). Can use transformations (shifts, scales). Axis range: -10 to 10 or 0 to 2π for trig.';
  }
  return 'Use any standard function: polynomial, rational, trig, exponential, logarithmic, piecewise. Axis ranges appropriate to the function domain.';
}

// ===========================================================================
// Schema: Identify-Features mode
// ===========================================================================

const identifyFeaturesSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the challenge" },
    context: { type: Type.STRING, description: "Domain context (e.g., physics, economics)" },
    instruction: { type: Type.STRING, description: "What the student should do, e.g. 'Mark the roots and maximum of this function'" },
    expression: { type: Type.STRING, description: "LaTeX expression for the function (displayed to student)" },
    xLabel: { type: Type.STRING, description: "X-axis label" },
    xMin: { type: Type.NUMBER, description: "X-axis minimum" },
    xMax: { type: Type.NUMBER, description: "X-axis maximum" },
    yLabel: { type: Type.STRING, description: "Y-axis label" },
    yMin: { type: Type.NUMBER, description: "Y-axis minimum" },
    yMax: { type: Type.NUMBER, description: "Y-axis maximum" },
    rule: { type: Type.STRING, description: "The function's rule in x, e.g. '-(x - 2)^2 + 5', '3 * sin(x)', '2^x', 'ln(x)'. Only numbers, x, pi, e, + - * / ^ and sin cos tan exp ln sqrt abs." },
    // Up to 4 features (flat)
    feature0Type: { type: Type.STRING, description: "Feature type: root, maximum, minimum, or y-intercept", enum: ["root", "maximum", "minimum", "y-intercept"] },
    feature0X: { type: Type.NUMBER, description: "X coordinate of feature 0" },
    feature0Y: { type: Type.NUMBER, description: "Y coordinate of feature 0" },
    feature0Label: { type: Type.STRING, description: "Label describing feature 0 (e.g. 'first root')" },
    feature1Type: { type: Type.STRING, description: "Feature type", enum: ["root", "maximum", "minimum", "y-intercept"] },
    feature1X: { type: Type.NUMBER, description: "X coordinate of feature 1" },
    feature1Y: { type: Type.NUMBER, description: "Y coordinate of feature 1" },
    feature1Label: { type: Type.STRING, description: "Label describing feature 1" },
    feature2Type: { type: Type.STRING, description: "Feature type", enum: ["root", "maximum", "minimum", "y-intercept"] },
    feature2X: { type: Type.NUMBER, description: "X coordinate of feature 2" },
    feature2Y: { type: Type.NUMBER, description: "Y coordinate of feature 2" },
    feature2Label: { type: Type.STRING, description: "Label describing feature 2" },
    feature3Type: { type: Type.STRING, description: "Feature type", enum: ["root", "maximum", "minimum", "y-intercept"] },
    feature3X: { type: Type.NUMBER, description: "X coordinate of feature 3" },
    feature3Y: { type: Type.NUMBER, description: "Y coordinate of feature 3" },
    feature3Label: { type: Type.STRING, description: "Label describing feature 3" },
    featureCount: { type: Type.NUMBER, description: "Number of features (2-4)" },
  },
  required: [
    "title", "context", "instruction", "expression",
    "xLabel", "xMin", "xMax", "yLabel", "yMin", "yMax",
    "rule",
    "feature0Type", "feature0X", "feature0Y", "feature0Label",
    "feature1Type", "feature1X", "feature1Y", "feature1Label",
    "featureCount",
  ],
};

// ===========================================================================
// Schema: Classify-Shape mode
// ===========================================================================

const classifyShapeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the challenge" },
    context: { type: Type.STRING, description: "Domain context" },
    instruction: { type: Type.STRING, description: "Ask 'What type of function is this?'" },
    xLabel: { type: Type.STRING, description: "X-axis label" },
    xMin: { type: Type.NUMBER, description: "X-axis minimum" },
    xMax: { type: Type.NUMBER, description: "X-axis maximum" },
    yLabel: { type: Type.STRING, description: "Y-axis label" },
    yMin: { type: Type.NUMBER, description: "Y-axis minimum" },
    yMax: { type: Type.NUMBER, description: "Y-axis maximum" },
    rule: { type: Type.STRING, description: "The function's rule in x, e.g. '-(x - 2)^2 + 5', '3 * sin(x)', '2^x', 'ln(x)'. Only numbers, x, pi, e, + - * / ^ and sin cos tan exp ln sqrt abs." },
    correctType: { type: Type.STRING, description: "The correct function family (e.g. 'quadratic', 'exponential', 'sinusoidal', 'linear', 'logarithmic', 'cubic')" },
    option0: { type: Type.STRING, description: "First MC option (one must equal correctType)" },
    option1: { type: Type.STRING, description: "Second MC option" },
    option2: { type: Type.STRING, description: "Third MC option" },
    option3: { type: Type.STRING, description: "Fourth MC option" },
    explanation: { type: Type.STRING, description: "Brief explanation of why the correct type is right" },
  },
  required: [
    "title", "context", "instruction",
    "xLabel", "xMin", "xMax", "yLabel", "yMin", "yMax",
    "rule",
    "correctType", "option0", "option1", "option2", "option3", "explanation",
  ],
};

// ===========================================================================
// Schema: Sketch-Match mode
// ===========================================================================

const sketchMatchSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the challenge" },
    context: { type: Type.STRING, description: "Domain context" },
    instruction: { type: Type.STRING, description: "What the student should sketch" },
    sketchDescription: { type: Type.STRING, description: "Verbal description of the function to sketch" },
    sketchExpression: { type: Type.STRING, description: "LaTeX expression of the function" },
    xLabel: { type: Type.STRING, description: "X-axis label" },
    xMin: { type: Type.NUMBER, description: "X-axis minimum" },
    xMax: { type: Type.NUMBER, description: "X-axis maximum" },
    yLabel: { type: Type.STRING, description: "Y-axis label" },
    yMin: { type: Type.NUMBER, description: "Y-axis minimum" },
    yMax: { type: Type.NUMBER, description: "Y-axis maximum" },
    rule: { type: Type.STRING, description: "The function's rule in x, e.g. '-(x - 2)^2 + 5', '3 * sin(x)', '2^x', 'ln(x)'. Only numbers, x, pi, e, + - * / ^ and sin cos tan exp ln sqrt abs." },
    minPoints: { type: Type.NUMBER, description: "Minimum control points (3-8)" },
    // Up to 5 key features (flat)
    kf0Type: { type: Type.STRING, description: "Key feature type", enum: ["peak", "zero", "intercept", "trend"] },
    kf0Desc: { type: Type.STRING, description: "Description of key feature 0" },
    kf0X: { type: Type.NUMBER, description: "Expected X position" },
    kf0Y: { type: Type.NUMBER, description: "Expected Y position" },
    kf0Weight: { type: Type.NUMBER, description: "Importance weight 0-1" },
    kf1Type: { type: Type.STRING, enum: ["peak", "zero", "intercept", "trend"] },
    kf1Desc: { type: Type.STRING }, kf1X: { type: Type.NUMBER },
    kf1Y: { type: Type.NUMBER }, kf1Weight: { type: Type.NUMBER },
    kf2Type: { type: Type.STRING, enum: ["peak", "zero", "intercept", "trend"] },
    kf2Desc: { type: Type.STRING }, kf2X: { type: Type.NUMBER },
    kf2Y: { type: Type.NUMBER }, kf2Weight: { type: Type.NUMBER },
    kf3Type: { type: Type.STRING, enum: ["peak", "zero", "intercept", "trend"] },
    kf3Desc: { type: Type.STRING }, kf3X: { type: Type.NUMBER },
    kf3Y: { type: Type.NUMBER }, kf3Weight: { type: Type.NUMBER },
    kf4Type: { type: Type.STRING, enum: ["peak", "zero", "intercept", "trend"] },
    kf4Desc: { type: Type.STRING }, kf4X: { type: Type.NUMBER },
    kf4Y: { type: Type.NUMBER }, kf4Weight: { type: Type.NUMBER },
    keyFeatureCount: { type: Type.NUMBER, description: "Number of key features (3-5)" },
  },
  required: [
    "title", "context", "instruction", "sketchDescription", "sketchExpression",
    "xLabel", "xMin", "xMax", "yLabel", "yMin", "yMax",
    "rule",
    "minPoints",
    "kf0Type", "kf0Desc", "kf0X", "kf0Y", "kf0Weight",
    "kf1Type", "kf1Desc", "kf1X", "kf1Y", "kf1Weight",
    "kf2Type", "kf2Desc", "kf2X", "kf2Y", "kf2Weight",
    "keyFeatureCount",
  ],
};

// ===========================================================================
// Schema: Compare-Functions mode
// ===========================================================================

const compareFunctionsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the challenge" },
    context: { type: Type.STRING, description: "Domain context" },
    instruction: { type: Type.STRING, description: "Overall instruction" },
    question: { type: Type.STRING, description: "The comparison question (e.g. 'Which curve represents exponential growth?')" },
    xLabel: { type: Type.STRING }, xMin: { type: Type.NUMBER }, xMax: { type: Type.NUMBER },
    yLabel: { type: Type.STRING }, yMin: { type: Type.NUMBER }, yMax: { type: Type.NUMBER },
    ruleA: { type: Type.STRING, description: "Curve A's rule in x, e.g. '-(x - 2)^2 + 5', '3 * sin(x)', '2^x', 'ln(x)'. Only numbers, x, pi, e, + - * / ^ and sin cos tan exp ln sqrt abs." },
    ruleB: { type: Type.STRING, description: "Curve B's rule in x, e.g. '-(x - 2)^2 + 5', '3 * sin(x)', '2^x', 'ln(x)'. Only numbers, x, pi, e, + - * / ^ and sin cos tan exp ln sqrt abs." },
    property: { type: Type.STRING, enum: [...COMPARE_PROPERTIES], description: "What the question asks about, so the app can work out the right curve" },
    propertyFamily: { type: Type.STRING, description: "For property 'family': the family the question asks for, e.g. 'exponential'. Otherwise empty." },
    propertyX: { type: Type.NUMBER, description: "For property 'greater_value_at_x': the x the question names. Otherwise 0." },
    labelA: { type: Type.STRING, description: "Label for Curve A" },
    labelB: { type: Type.STRING, description: "Label for Curve B" },
    correctCurve: { type: Type.STRING, description: "'A' or 'B'", enum: ["A", "B"] },
    explanation: { type: Type.STRING, description: "Why the correct curve matches" },
  },
  required: [
    "title", "context", "instruction", "question",
    "xLabel", "xMin", "xMax", "yLabel", "yMin", "yMax",
    "ruleA", "ruleB", "property", "propertyFamily", "propertyX",
    "labelA", "labelB", "correctCurve", "explanation",
  ],
};

function extractFeatures(data: Record<string, unknown>, count: number): FeatureMarker[] {
  const features: FeatureMarker[] = [];
  const validTypes = new Set(['root', 'maximum', 'minimum', 'y-intercept']);
  for (let i = 0; i < count; i++) {
    const type = data[`feature${i}Type`] as string;
    const x = data[`feature${i}X`] as number;
    const y = data[`feature${i}Y`] as number;
    const label = data[`feature${i}Label`] as string;
    if (!validTypes.has(type) || typeof x !== 'number' || typeof y !== 'number' || !label) {
      console.warn(`[FunctionSketch] Rejecting invalid feature ${i}: type=${type}, x=${x}, y=${y}`);
      continue;
    }
    const xRange = ((data.xMax as number) ?? 10) - ((data.xMin as number) ?? -10);
    features.push({ type: type as FeatureMarker['type'], x, y, label, tolerance: xRange * 0.06 });
  }
  return features;
}

/** The key features as the model described them, moved onto the curve; one the curve does not have is dropped. */
function extractKeyFeatures(data: Record<string, unknown>, count: number, rule: CurveRule, axes: Axes): SketchKeyFeature[] {
  const real = trueFeatures(rule, axes);
  const xRange = axes.xMax - axes.xMin;
  const features: SketchKeyFeature[] = [];
  const validTypes = new Set(['peak', 'zero', 'intercept', 'trend']);
  for (let i = 0; i < count; i++) {
    const type = data[`kf${i}Type`] as string;
    const desc = data[`kf${i}Desc`] as string;
    let x = data[`kf${i}X`] as number;
    const weight = data[`kf${i}Weight`] as number;
    if (type === 'peak' || type === 'zero') {
      const match = real.find(f => (type === 'zero' ? f.type === 'root' : f.type === 'maximum' || f.type === 'minimum')
        && Math.abs(f.x - x) <= 0.025 * xRange);
      x = match ? match.x : NaN;
    }
    const y = Math.round(rule.at(x) * 1e4) / 1e4;
    // A description written about another height ("at the right edge it is at 4.2") is about another curve.
    const saidY = data[`kf${i}Y`];
    if (typeof saidY === 'number' && Math.abs(saidY - y) > 0.1 * (axes.yMax - axes.yMin)) x = NaN;
    if (!validTypes.has(type) || !Number.isFinite(y) || x < axes.xMin || x > axes.xMax) {
      console.warn(`[FunctionSketch] Rejecting key feature ${i} (${type} "${desc}"): the curve does not have it`);
      continue;
    }
    features.push({
      type: type as SketchKeyFeature['type'],
      description: desc || '',
      x, y,
      tolerance: xRange * 0.08,
      weight: typeof weight === 'number' && weight > 0 ? weight : 0.5,
    });
  }
  return features;
}

// ===========================================================================
// Sub-generator result type
// ===========================================================================

interface SubGeneratorResult {
  title: string;
  context: string;
  challenge: FunctionSketchChallenge;
}

// ===========================================================================
// Sub-generators
// ===========================================================================

async function generateIdentifyFeatures(
  topic: string,
  gradeLevel: string,
  tier: SupportTier | null,
  scopeSection = '',
): Promise<SubGeneratorResult> {
  const tierSection = tier ? buildTierPromptSection('identify-features', tier) : '';
  const prompt = `${tierSection}
Create a function for a "${topic}" lesson (grade ${gradeLevel}) where the student must identify key features on the graph.
${scopeSection}

CRITICAL — FUNCTION FAMILY REQUIREMENT:
This challenge mode tests identifying maxima, minima, roots, and intercepts. The function you choose MUST have at least one genuine turning point (a local maximum or minimum). DO NOT use linear functions (y = mx + b) — linear functions are strictly monotonic and have NO maximum and NO minimum. They are FORBIDDEN for this mode.

REQUIRED function families (pick ONE):
- Quadratics: y = a(x − h)² + k  → one vertex (max if a<0, min if a>0)
- Negative quadratics: y = -ax² + bx + c → projectile-like arc with one maximum
- Cubics with local extrema: y = x³ − 3x → one local max + one local min
- Sinusoidal: y = A·sin(Bx) + k → alternating peaks and troughs
- Absolute value: y = |x − h| + k → one cusp minimum

CRITICAL — MAXIMUM / MINIMUM RULES:
- A "maximum" or "minimum" feature is a TURNING POINT — the curve must change direction (rise then fall, or fall then rise) at that x.
- An end of the x range is never a maximum or minimum, however high or low it is.
- If your function has no turning points, the function family is wrong — pick a different one from the REQUIRED list above.

OTHER RULES:
- Choose a function with 2-4 clearly visible features (at least ONE must be a maximum or minimum)
- rule: the function in x, written so a calculator can read it ("-(x - 2)^2 + 5", "3 * sin(x)", "2^x"). The app draws the
  curve from it, so never list points. Use x as the variable there even when the graph's own labels say something else.
- expression is the SAME function as rule, in LaTeX
- The function has a value everywhere from xMin to xMax, and stays inside [yMin, yMax]
- List a feature for every type the graph shows. The app finds the exact places from the rule and drops a feature the
  curve does not have, so work each one out from the rule
- featureCount = how many features you defined (2, 3, or 4)
- Do NOT put the answer in the title or instruction
- Use a real-world context related to "${topic}" where possible (e.g., projectile arc, temperature cycle, profit curve, daylight hours)

AXIS GUIDANCE (${gradeLevel}):
${getFunctionGuidance(gradeLevel)}

EXAMPLE (quadratic):
{
  "title": "Projectile Path",
  "context": "A ball thrown upward follows a parabolic trajectory",
  "instruction": "Identify the key features of this projectile's height over time",
  "expression": "h(t) = -4.9t^2 + 20t",
  "xLabel": "Time (s)", "xMin": 0, "xMax": 5,
  "yLabel": "Height (m)", "yMin": -2, "yMax": 22,
  "rule": "-4.9 * x^2 + 20 * x",
  "feature0Type": "y-intercept", "feature0X": 0, "feature0Y": 0, "feature0Label": "launch point",
  "feature1Type": "maximum", "feature1X": 2.04, "feature1Y": 20.4, "feature1Label": "peak height",
  "feature2Type": "root", "feature2X": 4.08, "feature2Y": 0, "feature2Label": "landing point",
  "featureCount": 3
}
`;

  const result = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: identifyFeaturesSchema,
    },
  });

  const data = result.text ? JSON.parse(result.text) : null;
  if (!data) throw new Error('[FunctionSketch] No data from Gemini for identify-features');

  const rule = curveRule(data.rule);
  const axes = axesFor(data, [rule]);
  if (expressionContradicts(data.expression, rule, axes)) {
    throw new Error(`[FunctionSketch] the printed "${data.expression}" is not the rule "${data.rule}"`);
  }
  // Every feature the learner must find is computed from the rule; the model only chose which types to ask for.
  const features = keyedFeatures(extractFeatures(data, Math.min(4, Math.max(2, data.featureCount ?? 2))), rule, axes);
  if (features.length < 2 || !features.some(f => f.type === 'maximum' || f.type === 'minimum')) {
    throw new Error(`[FunctionSketch] "${data.rule}" has too few features to find`);
  }

  return {
    title: data.title || topic,
    context: data.context || `Exploring ${topic}`,
    challenge: {
      id: `identify-${Date.now()}`,
      type: 'identify-features',
      instruction: data.instruction,
      xLabel: data.xLabel, yLabel: data.yLabel, ...axes,
      referenceCurve: sample(rule, axes.xMin, axes.xMax),
      expression: data.expression,
      features,
    },
  };
}

async function generateClassifyShape(topic: string, gradeLevel: string, tier: SupportTier | null, scopeSection = ''): Promise<SubGeneratorResult> {
  const tierSection = tier ? buildTierPromptSection('classify-shape', tier) : '';
  const prompt = `${tierSection}
Create a function classification challenge for "${topic}" (grade ${gradeLevel}).
${scopeSection}

${getFunctionGuidance(gradeLevel)}

RULES:
- Generate a clear, recognizable function from one of: linear, quadratic, cubic, exponential, sinusoidal, logarithmic
- rule: the function in x, written so a calculator can read it ("-(x - 2)^2 + 5", "3 * sin(x)", "2^x"). The app draws the
  curve from it, so never list points. Use x as the variable there even when the graph's own labels say something else.
- correctType must exactly match one of the 4 options
- Make the options plausible but distinguishable, and never two names that could both be right: "polynomial" beside
  "quadratic" gives two right answers
- Choose an x range that shows what sets the family apart: a quadratic shows its turning point, a cubic both bends, a
  wave at least one full cycle, an exponential its flat part and its steep part
- Offer only families the grade guidance above allows, or ones the learner has met before
- Do NOT put the correct type in the title or instruction
- The function has a value everywhere from xMin to xMax, and stays inside [yMin, yMax]

EXAMPLE:
{
  "title": "Mystery Function",
  "context": "Population growth model",
  "instruction": "What type of function best describes this curve?",
  "xLabel": "Years", "xMin": 0, "xMax": 10,
  "yLabel": "Population", "yMin": 0, "yMax": 1100,
  "rule": "100 * 1.26^x",
  "correctType": "exponential",
  "option0": "linear", "option1": "exponential", "option2": "quadratic", "option3": "logarithmic",
  "explanation": "The function shows constant percentage growth — each interval multiplies by the same factor"
}
`;

  const result = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: classifyShapeSchema,
    },
  });

  const data = result.text ? JSON.parse(result.text) : null;
  if (!data) throw new Error('[FunctionSketch] No data from Gemini for classify-shape');

  const rule = curveRule(data.rule);
  const axes = axesFor(data, [rule]);
  // The key is the family of the rule that is drawn; a stated key that names another family is refused.
  if (rule.family === 'other' || familyOf(data.correctType) !== rule.family) {
    throw new Error(`[FunctionSketch] classify-shape key "${data.correctType}" but "${data.rule}" is ${rule.family}`);
  }

  const options = [data.option0, data.option1, data.option2, data.option3].filter(Boolean);
  if (options.length < 4) throw new Error('[FunctionSketch] Fewer than 4 options');
  if (!options.includes(data.correctType)) {
    // Force correctType into options
    options[3] = data.correctType;
  }
  // Four different choices with the key among them once: a repeated family is two buttons with one name.
  if (new Set(options.map((o: string) => o.trim().toLowerCase())).size !== options.length) {
    throw new Error('[FunctionSketch] classify-shape options repeat a family');
  }
  const alsoRight = (o: string) => o !== data.correctType && (familyOf(o) === rule.family
    || (/^\s*polynomial\b/i.test(o) && ['linear', 'quadratic', 'cubic'].includes(rule.family)));
  if (options.some(alsoRight)) throw new Error('[FunctionSketch] classify-shape has two options that are both right');

  const curve = sample(rule, axes.xMin, axes.xMax);
  // The range must show the family: a stretch of a curve that looks straight reads as linear, and a parabola or a cubic
  // without its turn cannot be told from an exponential.
  if (rule.family !== 'linear' && isStraight(curve, axes.yMax - axes.yMin)) {
    throw new Error(`[FunctionSketch] "${data.rule}" looks straight on this x range`);
  }
  if (rule.family === 'quadratic' && !trueFeatures(rule, axes).some(f => f.type === 'maximum' || f.type === 'minimum')) {
    throw new Error(`[FunctionSketch] "${data.rule}" does not turn on this x range`);
  }
  // The instruction never names the answer.
  const keyWord = String(data.correctType ?? '').trim().toLowerCase();
  const instruction = keyWord && String(data.instruction ?? '').toLowerCase().includes(keyWord)
    ? 'What type of function does this curve show?' : data.instruction;

  return {
    title: data.title || topic,
    context: data.context || `Exploring ${topic}`,
    challenge: {
      id: `classify-${Date.now()}`,
      type: 'classify-shape',
      instruction,
      xLabel: data.xLabel, yLabel: data.yLabel, ...axes,
      classifyCurve: curve,
      correctType: data.correctType,
      options,
      classifyExplanation: data.explanation,
    },
  };
}

async function generateSketchMatch(topic: string, gradeLevel: string, tier: SupportTier | null, scopeSection = ''): Promise<SubGeneratorResult> {
  const tierSection = tier ? buildTierPromptSection('sketch-match', tier) : '';
  const prompt = `${tierSection}
Create a sketch challenge for "${topic}" (grade ${gradeLevel}). The student will place control points to draw what they think the function looks like.
${scopeSection}

${getFunctionGuidance(gradeLevel)}

RULES:
- Choose a function with 3-5 clearly identifiable key features (peaks, zeros, intercepts, trends)
- Provide the verbal description AND the LaTeX expression
- rule: the function in x, written so a calculator can read it ("-(x - 2)^2 + 5", "3 * sin(x)", "2^x"). The app draws the
  curve from it, so never list points. Use x as the variable there even when the graph's own labels say something else.
- sketchExpression and sketchDescription describe the SAME function as rule
- For each key feature, provide: type (peak/zero/intercept/trend), description, expected x/y, weight (0-1)
- Weights should sum to roughly 1.0
- minPoints should be 4-6
- The function has a value everywhere from xMin to xMax, and stays inside [yMin, yMax]
- keyFeatureCount = number of key features defined (3-5)

EXAMPLE:
{
  "title": "Sketch the Sine Wave",
  "context": "Sound wave analysis",
  "instruction": "Sketch the function described below by placing control points",
  "sketchDescription": "A sine wave with amplitude 3 and period 2π",
  "sketchExpression": "y = 3\\\\sin(x)",
  "xLabel": "x", "xMin": -7, "xMax": 7,
  "yLabel": "y", "yMin": -4, "yMax": 4,
  "rule": "3 * sin(x)",
  "minPoints": 5,
  "kf0Type": "peak", "kf0Desc": "Maximum at x=π/2", "kf0X": 1.57, "kf0Y": 3, "kf0Weight": 0.25,
  "kf1Type": "zero", "kf1Desc": "Root at origin", "kf1X": 0, "kf1Y": 0, "kf1Weight": 0.25,
  "kf2Type": "zero", "kf2Desc": "Root at x=π", "kf2X": 3.14, "kf2Y": 0, "kf2Weight": 0.2,
  "kf3Type": "peak", "kf3Desc": "Minimum at x=3π/2", "kf3X": 4.71, "kf3Y": -3, "kf3Weight": 0.3,
  "keyFeatureCount": 4
}
`;

  const result = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: sketchMatchSchema,
    },
  });

  const data = result.text ? JSON.parse(result.text) : null;
  if (!data) throw new Error('[FunctionSketch] No data from Gemini for sketch-match');

  const rule = curveRule(data.rule);
  const axes = axesFor(data, [rule]);
  if (expressionContradicts(data.sketchExpression, rule, axes)) {
    throw new Error(`[FunctionSketch] the printed "${data.sketchExpression}" is not the rule "${data.rule}"`);
  }

  const kfCount = Math.min(5, Math.max(3, data.keyFeatureCount ?? 3));
  const keyFeatures = extractKeyFeatures(data, kfCount, rule, axes);
  if (keyFeatures.length < 3) throw new Error('[FunctionSketch] Too few valid key features');

  const revealCurve = sample(rule, axes.xMin, axes.xMax);
  // The function's own curve, sketched point by point, must pass the check: key features off the curve would make the
  // drawn answer score as wrong.
  const minPoints = Math.max(3, Math.min(8, data.minPoints ?? 5));
  const probe = { type: 'sketch-match', ...axes,
    keyFeatures, revealCurve, minPoints } as FunctionSketchChallenge;
  const reveal = revealSketch(probe);
  if (reveal.length < minPoints || sketchScore(probe, reveal) < SKETCH_PASS) {
    throw new Error('[FunctionSketch] sketch-match key features do not lie on the function curve');
  }

  return {
    title: data.title || topic,
    context: data.context || `Exploring ${topic}`,
    challenge: {
      id: `sketch-${Date.now()}`,
      type: 'sketch-match',
      instruction: data.instruction,
      xLabel: data.xLabel, yLabel: data.yLabel, ...axes,
      sketchDescription: data.sketchDescription,
      sketchExpression: data.sketchExpression,
      keyFeatures,
      revealCurve,
      minPoints,
    },
  };
}

async function generateCompareFunctions(topic: string, gradeLevel: string, tier: SupportTier | null, scopeSection = ''): Promise<SubGeneratorResult> {
  const tierSection = tier ? buildTierPromptSection('compare-functions', tier) : '';
  const prompt = `${tierSection}
Create a function comparison challenge for "${topic}" (grade ${gradeLevel}). Two curves are shown and the student picks which one matches a description.
${scopeSection}

${getFunctionGuidance(gradeLevel)}

RULES:
- Generate TWO distinct but related functions (e.g., one exponential and one quadratic, or two trig with different periods)
- ruleA and ruleB: each curve's function in x, written so a calculator can read it ("-(x - 2)^2 + 5", "3 * sin(x)", "2^x"). The app draws both
  curves from them, so never list points. Use x as the variable there even when the graph's own labels say something else.
- The question asks about exactly ONE property, and property names it. The app works out the right curve from the rules
  and drops the item when it disagrees with correctCurve or when neither curve clearly wins:
  'family' (which curve is exponential, quadratic...; name it in propertyFamily; only one curve may be of that family),
  'greater_value_at_x' (which curve is higher at an x the question names; put it in propertyX), 'greater_maximum' or
  'lower_minimum' (both curves have a turning point of that kind well inside the x range, not at its ends), 'more_roots' (crosses the x-axis more times)
- Work the answer out from the rules before you write correctCurve
- correctCurve must be "A" or "B"
- The curves must be visually distinguishable
- The function has a value everywhere from xMin to xMax, and stays inside [yMin, yMax]
- Do NOT reveal the answer in the question

EXAMPLE:
{
  "title": "Growth Models",
  "context": "Comparing bacteria population models",
  "instruction": "Two population models are shown. Study both curves.",
  "question": "Which curve represents exponential growth rather than linear growth?",
  "xLabel": "Hours", "xMin": 0, "xMax": 10,
  "yLabel": "Population", "yMin": 0, "yMax": 110,
  "ruleA": "10 + 9 * x", "ruleB": "10 * 1.26^x",
  "property": "family", "propertyFamily": "exponential", "propertyX": 0,
  "labelA": "Model A", "labelB": "Model B",
  "correctCurve": "B",
  "explanation": "Curve B shows increasing rate of change (exponential), while Curve A grows at a constant rate (linear)"
}
`;

  const result = await ai.models.generateContent({
    model: "gemini-flash-latest",
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: compareFunctionsSchema,
    },
  });

  const data = result.text ? JSON.parse(result.text) : null;
  if (!data) throw new Error('[FunctionSketch] No data from Gemini for compare-functions');

  const ruleA = curveRule(data.ruleA), ruleB = curveRule(data.ruleB);
  const axes = axesFor(data, [ruleA, ruleB]);
  const curveA = sample(ruleA, axes.xMin, axes.xMax);
  const curveB = sample(ruleB, axes.xMin, axes.xMax);
  const correctCurve = comparedCurve(data.property, ruleA, ruleB, axes, { x: data.propertyX, family: familyOf(data.propertyFamily) });
  if (!correctCurve || correctCurve !== data.correctCurve) {
    throw new Error(`[FunctionSketch] compare key ${data.correctCurve} but ${data.property} of "${data.ruleA}" and "${data.ruleB}" gives ${correctCurve ?? 'no clear answer'}`);
  }
  // The learner picks a curve by its button label, so the two labels must differ.
  // A label that carries a formula or a function's name ("g(x) = 2^x", "Function f(x)") answers a question that names
  // the formula or the function: both curves get plain letters instead.
  const sameLabels = String(data.labelA ?? '').trim().toLowerCase() === String(data.labelB ?? '').trim().toLowerCase();
  const formula = (l: unknown) => /[=^]|\b[a-z]\s*\(\s*[a-z]\s*\)/i.test(String(l ?? ''));
  const plain = sameLabels || formula(data.labelA) || formula(data.labelB);
  const labelA = plain ? 'Curve A' : data.labelA, labelB = plain ? 'Curve B' : data.labelB;
  // The model puts the answer on B almost every time. Where the labels are only letters, code picks the side: half the
  // time the two curves trade places, and every "Curve A"/"Curve B" in the text trades letters with them.
  const generic = (l: unknown) => /^\s*(curve|model|graph|function)\s+[ab]\s*$/i.test(String(l ?? ''));
  const swap = generic(labelA) && generic(labelB) && Math.random() < 0.5;
  const trade = (t: unknown) => (typeof t === 'string'
    ? t.replace(/\b(curve|model|graph|function)\s+([AB])\b/gi, (_m, w: string, l: string) => `${w} ${l.toUpperCase() === 'A' ? 'B' : 'A'}`) : t);

  return {
    title: data.title || topic,
    context: data.context || `Exploring ${topic}`,
    challenge: {
      id: `compare-${Date.now()}`,
      type: 'compare-functions',
      instruction: swap ? trade(data.instruction) as string : data.instruction,
      xLabel: data.xLabel, yLabel: data.yLabel, ...axes,
      curveA: swap ? curveB : curveA,
      curveB: swap ? curveA : curveB,
      labelA,
      labelB,
      question: swap ? trade(data.question) as string : data.question,
      correctCurve: swap ? (correctCurve === 'A' ? 'B' : 'A') : correctCurve,
      compareExplanation: swap ? trade(data.explanation) as string : data.explanation,
    },
  };
}

// ===========================================================================
// Main generator — fans out N parallel sub-generator calls for the pinned
// eval mode (orchestrator-same-mode per PRD §6a #7).
// ===========================================================================

// ---------------------------------------------------------------------------
// Per-mode instance counts — see PRD_WITHIN_MODE_INSTANCE_DENSITY.md §5a
// ---------------------------------------------------------------------------
// T2 modes (identify-features, classify-shape, compare-functions) bumped
// 4 → 5 in the B4 sweep. T3 mode (sketch-match) holds at 4 per B5 audit.
// Each instance is one Gemini sub-call (orchestrator pattern), so the
// 4 → 5 bump adds 25% token cost per session for the T2 modes.

const DEFAULT_INSTANCE_COUNT = 4; // T3 fallback for any mode not listed
const MAX_INSTANCE_COUNT = 6;

const COUNT_BY_MODE: Record<ChallengeType, number> = {
  'identify-features': 5,    // T2 — B4 bump 4 → 5
  'classify-shape': 5,       // T2 — B4 bump 4 → 5
  'compare-functions': 5,    // T2 — B4 bump 4 → 5
  'sketch-match': 4,         // T3 hold (B5)
};

/** The families a classify session draws from, by grade; the ones the topic names when it names two or more. */
export function classifyFamilies(topic: string, gradeLevel: string): string[] {
  const all = ['linear', 'quadratic', 'cubic', 'exponential', 'sinusoidal', 'logarithmic'];
  const named = all.filter(f => familyOf(f) !== 'other' && new RegExp(f === 'sinusoidal' ? 'sin|cos|trig|periodic' : f.slice(0, 5), 'i').test(topic));
  if (named.length >= 2) return named;
  if (/[6-8]/.test(gradeLevel)) return ['linear', 'quadratic', 'exponential'];
  if (/9|10/.test(gradeLevel)) return ['quadratic', 'cubic', 'exponential', 'sinusoidal', 'linear'];
  return all;
}

const SHAPE_VARIETY = [
  'it opens downward and its turning point is to the right of the y-axis',
  'it opens upward and its turning point is to the left of the y-axis',
  'it has both a maximum and a minimum when the grade allows a cubic or a wave; otherwise it is steeper than the plain parent function',
  'it is stretched by 2 or 3 and its turning point is not at a whole-number height of 4 or 9',
  'it opens upward and crosses the x-axis twice, with a setting that is not a ball, a fountain or a profit',
  'it is shifted down so the y-intercept is negative',
];
const COMPARE_VARIETY = ['family', 'greater_value_at_x', 'more_roots', 'greater_maximum', 'family', 'lower_minimum'];

/**
 * What makes item `i` of a session its own. The items are written by separate calls that cannot see each other, and
 * asked the same thing they write the same graph: five parabolas for a "name the family" session.
 */
function varietyLine(type: ChallengeType, families: readonly string[], i: number): string {
  if (type === 'classify-shape') {
    const second = i >= families.length ? ' Make it fall where the usual one rises, or open the other way.' : '';
    return `\nTHIS GRAPH: a ${families[i % families.length]} function, not the plain parent function (shift it, stretch it or flip it).${second}`
      + ` Never name the family in the title, context or instruction.\n`;
  }
  if (type === 'compare-functions') return `\nTHIS ITEM: property is '${COMPARE_VARIETY[i % COMPARE_VARIETY.length]}'.\n`;
  return `\nTHIS GRAPH differs from the others in the session: ${SHAPE_VARIETY[i % SHAPE_VARIETY.length]}.\n`;
}

function subGeneratorFor(
  type: ChallengeType,
): (topic: string, gradeLevel: string, tier: SupportTier | null, scopeSection?: string) => Promise<SubGeneratorResult> {
  switch (type) {
    case 'classify-shape':    return generateClassifyShape;
    case 'sketch-match':      return generateSketchMatch;
    case 'compare-functions': return generateCompareFunctions;
    case 'identify-features':
    default:                  return generateIdentifyFeatures;
  }
}

type FunctionSketchConfig = {
    targetEvalMode?: string;
    /** How many challenges in this session. Defaults from COUNT_BY_MODE (5 for T2 modes, 4 for T3 sketch-match). */
    instanceCount?: number;
    /**
     * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
     * Second axis of the two-field contract: targetEvalMode = which skill,
     * difficulty = how much on-screen / instructional scaffolding within it.
     * NEVER changes the numbers, axis ranges, or task identity.
     */
    difficulty?: string;
};

export const generateFunctionSketch = async (
  ctx: GenerationContext,
): Promise<FunctionSketchData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const config = ctx.raw as FunctionSketchConfig;
  const scopeSection = buildScopePromptSection(ctx.scope);
  const evalConstraint = resolveEvalModeConstraint('function-sketch', config?.targetEvalMode, CHALLENGE_TYPE_DOCS);
  logEvalModeResolution('FunctionSketch', config?.targetEvalMode, evalConstraint);

  const challengeType = (evalConstraint?.allowedTypes[0] ?? 'identify-features') as ChallengeType;
  const supportTier = normalizeSupportTier(config?.difficulty); // the STUDENT's tier — drives application (single OR blend)
  // pinnedType is for prompt tone / logging only — undefined unless exactly one mode is pinned.
  const pinnedType = evalConstraint && evalConstraint.allowedTypes.length === 1
    ? (evalConstraint.allowedTypes[0] as ChallengeType)
    : undefined;
  const modeCount = COUNT_BY_MODE[challengeType];
  const instanceCount = Math.max(
    1,
    Math.min(
      MAX_INSTANCE_COUNT,
      config?.instanceCount ?? modeCount ?? DEFAULT_INSTANCE_COUNT,
    ),
  );

  // Fan out N parallel calls of the same per-mode sub-generator. Variance
  // comes from independent generations (per PRD §6a #2 — structured output
  // converges per-call, not across independent calls). Use allSettled so
  // one stochastic sub-call failure (e.g., semantic validation rejecting
  // a Gemini fake-maximum on a linear function) doesn't kill the batch.
  const runOne = subGeneratorFor(challengeType);
  // An item whose rule, key and curve disagree is refused, and drawn once more before its place is given up.
  const families = classifyFamilies(topic, gradeLevel).map(f => ({ f, r: Math.random() })).sort((a, b) => a.r - b.r).map(x => x.f);
  const drawOne = (_: unknown, i: number) => {
    const section = scopeSection + varietyLine(challengeType, families, i);
    return runOne(topic, gradeLevel, supportTier, section).catch((err: unknown) => {
      console.warn(`[FunctionSketch] ${challengeType} item refused, drawing again:`, err instanceof Error ? err.message : err);
      return runOne(topic, gradeLevel, supportTier, section);
    });
  };
  const settled = await Promise.allSettled(Array.from({ length: instanceCount }, drawOne));
  const subResults: SubGeneratorResult[] = settled
    .filter((s): s is PromiseFulfilledResult<SubGeneratorResult> => s.status === 'fulfilled')
    .map(s => s.value);
  const rejected = settled.filter(s => s.status === 'rejected');
  if (rejected.length > 0) {
    console.warn(
      `[FunctionSketch] ${rejected.length}/${instanceCount} sub-generators failed for ${challengeType}:`,
      rejected.map(r => (r as PromiseRejectedResult).reason?.message ?? r),
    );
  }
  if (subResults.length === 0) {
    throw new Error(`[FunctionSketch] All ${instanceCount} sub-generators failed for ${challengeType}`);
  }

  // First sub-result provides session-level title/context; both are
  // topic-anchored across all calls so any of them works as the umbrella.
  const head = subResults[0];
  const challenges: FunctionSketchChallenge[] = subResults.map((r, idx) => ({
    ...r.challenge,
    id: `fs-${challengeType}-${idx + 1}`,
  }));

  // ── Apply the support tier deterministically, per challenge, from each
  //    challenge's OWN mode. Difficulty is a STUDENT property, so a blended
  //    session must get it too — gate only on supportTier being present, never
  //    on pinnedType. Code owns the scaffold STRUCTURE; the LLM only chose the
  //    numbers. (Display-only here — none of these fields feed a checker.)
  if (supportTier) {
    for (const ch of challenges) {
      const sc = resolveSupportStructure(ch.type, supportTier);
      ch.supportTier = supportTier;
      if (ch.type === 'identify-features') {
        ch.showFeatureHints = sc.showFeatureHints;
        ch.showFeatureLabels = sc.showFeatureLabels;
      }
      if (ch.type === 'sketch-match') {
        // Withdraw the symbolic crutch / verbal walk-through per tier. Always
        // leave at least one (easy = both, medium = description, hard = expression).
        if (!sc.showSketchExpression) delete ch.sketchExpression;
        if (!sc.showSketchDescription) delete ch.sketchDescription;
      }
    }
    console.log(`[FunctionSketch] Support tier "${supportTier}" applied per-challenge (${pinnedType ? `single-mode ${pinnedType}` : 'blended'})`);
  }

  console.log('✏️ Function Sketch generated:', {
    topic,
    challengeType,
    instanceCount: challenges.length,
  });

  // A classify-shape session's title and context are shown above every curve: neither may name a family that answers one.
  // The context describes the first sub-call's own curve ("oscillatory potential"), so a classify session always gets a
  // plain one; the title is replaced when it names a key or a key's family ("Wave Motion" for a sinusoid).
  const classifyKeys = challenges.filter(c => c.type === 'classify-shape' && c.correctType).map(c => String(c.correctType));
  const names = (text: string) => classifyKeys.some(k => text.toLowerCase().includes(k.trim().toLowerCase())
    || (familyOf(text) !== 'other' && familyOf(text) === familyOf(k)));
  const classify = classifyKeys.length > 0;

  return {
    title: classify && names(head.title) ? 'Name the function family' : head.title,
    context: classify ? 'Look at each curve and decide which family of functions it belongs to.' : head.context,
    challenges,
  };
};
