import { Type, Schema } from "../aiProvider/aiTypes";
import { ai } from "../aiClient";
import type { GenerationContext } from "../generation/generationContext";
import {
  NumberLineData,
  NumberLineOperation,
  NumberLineChallenge,
} from "../../primitives/visual-primitives/math/NumberLine";
import {
  resolveEvalModeConstraint,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from "../evalMode";
import { createSubRangePool } from './numberPoolService';
import { adaptationTaskFor, planAdaptation, plannedMode, stampAdaptation } from '../generation/adaptationStep';
import {
  eligibleNumberLineTeaching,
  numberLineTeaching,
  selectStartContrast,
  type NumberLineRemediationMove,
} from './numberLineRemediation';
import { buildHopsInstruction, maxDistance, minDistance, waysFor, type HopsTask }
  from '../../primitives/visual-primitives/math/numberLineBuildHops';
import { difficultyBand, getItemSpace, resolveItemSpace } from '../itemSpace';
import { jumpSpaceSupported, pickSpaceJumps, type SpaceJump } from './numberLineItemSpace';

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  plot_point: {
    promptDoc:
      `"plot_point": Student places a point at the correct value on the number line. `
      + `K-2: integers 0-20, warm language ("Can you find where 7 lives?"). `
      + `3-5: fractions, decimals, negatives. Concrete manipulative with full guidance.`,
    schemaDescription: "'plot_point' (place value on line)",
  },
  show_jump: {
    promptDoc:
      `"show_jump": Student shows an operation as movement on the number line. `
      + `K-2: simple +1/+2/+3 jumps within 0-20. 3-5: larger jumps, fractions, negatives.`,
    schemaDescription: "'show_jump' (operation as movement)",
  },
  order_values: {
    promptDoc:
      `"order_values": Student arranges 3-4 values in order on the number line. `
      + `K-2: integers only, typically 3 values within 0-20. `
      + `3-5: fractions, decimals, mixed numbers, negatives.`,
    schemaDescription: "'order_values' (sequence values)",
  },
  find_between: {
    promptDoc:
      `"find_between": Student estimates or finds a value between two given marks. `
      + `Primarily 3-5: fractions between benchmarks, decimals on a zoomed line.`,
    schemaDescription: "'find_between' (estimate between marks)",
  },
  build_hops: {
    promptDoc:
      `"build_hops": OPEN BUILD. Student makes a stated number as their own hops from a start ("land on 12 in two hops"), `
      + `then a different way. Code writes every number and the instruction; no model text.`,
    schemaDescription: "'build_hops' (make a number in your own hops)",
  },
};

// ---------------------------------------------------------------------------
// Within-mode support tier (config.difficulty) — second axis of the two-field
// contract: targetEvalMode = WHICH skill, difficulty = HOW MUCH on-screen
// scaffolding within it. A tier withdraws perception/tracking aids (tick labels,
// benchmark anchors, the worked jump arc) and dials hint explicitness — it NEVER
// changes the target values, the scope `range`, or the snap precision/tolerance
// (those are owned by the eval mode + scope + numberType). The one STRUCTURAL
// lever is show_jump's steps-to-solve (1 op easy/med → 2 chained ops hard), and
// even that keeps every cumulative landing INSIDE the same scope `range`. See
// memory [[structural-difficulty-not-numeric]] / [[feedback_llm-window-code-builds-structure]].
// ---------------------------------------------------------------------------

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; grade-band defaults stand). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

// ---------------------------------------------------------------------------
// Tuning — per-mode instance counts (see PRD_WITHIN_MODE_INSTANCE_DENSITY.md §5a)
// ---------------------------------------------------------------------------

type ChallengeType = 'plot_point' | 'show_jump' | 'order_values' | 'find_between' | 'build_hops';

const DEFAULT_INSTANCE_COUNT = 7; // tier fallback (T1)
const MAX_INSTANCE_COUNT = 8;

// NOTE: this primitive uses an orchestrator-per-challenge pattern — each
// sub-generator fans out N parallel single-challenge AI calls. Per the
// instance-count audit hook, orchestrator-per-challenge modes are capped at 5
// (not the T1 fallback of 7) to keep cost/latency in check. `plot_point` covers
// both the `plot` and `identify` eval modes; bumping it to 5 is the most we can
// safely do without converting the sub-generator to pool-service.
const COUNT_BY_MODE: Record<ChallengeType, number> = {
  plot_point: 5,
  show_jump: 4,
  order_values: 4,
  find_between: 4,
  // Each build_hops item is made twice (a first way, then a different way): 3 items are 6 builds.
  build_hops: 3,
};

function resolveCount(type: ChallengeType): number {
  return Math.max(1, Math.min(MAX_INSTANCE_COUNT, COUNT_BY_MODE[type] ?? DEFAULT_INSTANCE_COUNT));
}

// ---------------------------------------------------------------------------
// Bespoke support-tier levers (the creative 20%) — one field per lever found in
// the COMPONENT. Number-line's interaction surface exposes:
//   • tickInterval (NumberLineData)  → coarser interval = sparse labels = harder
//     to read a position. getLabelInterval() then derives label density from it.
//   • highlights[] (NumberLineData)  → benchmark anchor dots ("a helper mark") the
//     student reads from. NEVER the target value (leak guard, see addAnchors()).
//   • operations[].showJumpArc       → the numbered-hops lever starts pulled (EASY
//     only): hop 1 from the start is drawn and the learner's hops are numbered. It
//     never draws the landing (numberLineLevers.ts); the tutor can pull it later.
//   • operations[] length            → STRUCTURAL steps-to-solve: 1 op (easy/med)
//     → 2 chained ops (hard). Cumulative landing clamped inside `range`.
//   • instruction/hint tone          → modality #2 (text), shaped via promptLines.
// Snap precision / answer tolerance stays tied to numberType, NEVER the tier.
// ---------------------------------------------------------------------------

interface SupportScaffold {
  /** Forced tick-label coarseness multiplier vs. the default interval. 1 = default
   *  major ticks; >1 = sparser labels (coarser interval); <1 (never used) denser.
   *  null = leave the component default. plot_point/find_between/order_values. */
  labelCoarseness: number | null;
  /** Show a benchmark anchor highlight NEAR (never equal to) each target so the
   *  student counts from a helper mark. plot_point / find_between only. */
  showAnchors: boolean;
  /** show_jump only: the numbered-hops lever starts pulled. EASY only. */
  showJumpArc: boolean;
  /** show_jump only: STRUCTURAL steps-to-solve. 1 op (easy/med) → 2 chained (hard). */
  jumpSteps: 1 | 2;
  /** Prompt lines describing the tier to the sub-generator (hint-tone only #2). */
  promptLines: string[];
}

const TIER_GUARDRAIL =
  'Support tier sets on-screen SCAFFOLDING and (for jumps) problem STRUCTURE only — ' +
  'it NEVER changes the target numbers, the number-line range, or how precisely the ' +
  'student must place a point. Keep every value within the given range.';

/** easy → hard support gradient, per challenge type. Code owns the structure
 *  (anchors, arc, tick coarseness, jump steps); the LLM only writes the words. */
function resolveSupportStructure(type: ChallengeType, tier: SupportTier): SupportScaffold {
  switch (type) {
    case 'build_hops':
      // The open build starts bare at every tier (its aids are levers); the tier only sets the hop count (hard: 3).
      return { labelCoarseness: null, showAnchors: false, showJumpArc: false, jumpSteps: 1, promptLines: [] };
    case 'show_jump':
      return {
        labelCoarseness: null,
        showAnchors: false,
        showJumpArc: tier === 'easy',          // worked arc + ±N only at easy
        jumpSteps: tier === 'hard' ? 2 : 1,    // STRUCTURAL: chained ops at hard
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: a single jump; hop 1 from the start is drawn and each hop the student places is numbered. The hint may NAME the hop count ("count 3 hops to the right").'
            : tier === 'medium'
              ? 'MEDIUM: a single jump, the start marker is shown but the arc is hidden — the student counts the hops themselves. The hint nudges direction/count without naming the landing.'
              : 'HARD: TWO chained jumps (multi-step) — the student performs the first hop, then jumps again from where they landed. No arc, no anchors. Hint is terse: ask which way each jump goes; never name a landing value.',
        ],
      };
    case 'order_values':
      return {
        labelCoarseness: tier === 'easy' ? 1 : tier === 'hard' ? 2 : null,
        showAnchors: tier === 'easy',          // benchmark dots to compare against
        showJumpArc: false,
        jumpSteps: 1,
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: dense tick labels and benchmark anchor dots are on the line. Hint may say "find each number on the line first".'
            : tier === 'medium'
              ? 'MEDIUM: default labels, no anchors — the student locates each value unaided.'
              : 'HARD: sparse tick labels and no anchors — the student estimates positions. No hint hand-holding; ask them to compare two at a time.',
        ],
      };
    case 'find_between':
      return {
        labelCoarseness: tier === 'easy' ? 1 : tier === 'hard' ? 2 : null,
        showAnchors: tier === 'easy',          // anchors in the gap (never the bounds-as-answer)
        showJumpArc: false,
        jumpSteps: 1,
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: dense labels in the gap and benchmark anchor dots between the two marks. Hint may name the tick marks that sit between the bounds.'
            : tier === 'medium'
              ? 'MEDIUM: default labels, a wider gap, no anchors — the student reasons about what lies between.'
              : 'HARD: sparse labels, a wide gap, no anchors — the student estimates. Vague hint only ("somewhere in the middle of the two"); never name a tick.',
        ],
      };
    case 'plot_point':
    default:
      return {
        labelCoarseness: tier === 'easy' ? 1 : tier === 'hard' ? 2 : null,
        showAnchors: tier === 'easy',          // a benchmark anchor NEAR (≠) the target
        showJumpArc: false,
        jumpSteps: 1,
        promptLines: [
          TIER_GUARDRAIL,
          tier === 'easy'
            ? 'EASY: every tick is labeled and a benchmark anchor dot sits near the target. The instruction may name the neighbouring tick marks the target lives between.'
            : tier === 'medium'
              ? 'MEDIUM: major ticks only, no anchor — the student finds the spot using the labeled ticks.'
              : 'HARD: sparse tick labels (coarser interval) and no anchor — an estimate-style placement. The hint is vague ("about how far along?"); never name the neighbouring numbers.',
        ],
      };
  }
}

// ---------------------------------------------------------------------------
// STRUCTURAL problem difficulty (the SECOND thing config.difficulty drives) —
// distinct from the scaffolding withdrawal above. This makes the generated
// PROBLEM itself genuinely harder per tier by reshaping WHICH in-band values the
// pickers choose, NEVER by inflating magnitude (range/numberType are owned by the
// eval mode + scope) and NEVER by reshaping into another mode. number-line is a
// graph-data primitive: every mode reduces to reading a position against a tick
// lattice, so the canonical levers are gap-subtlety and step-depth.
//
//   identify/plot (plot_point) → target-to-LABELED-tick distance: target sits ON a
//        labeled tick (easy) → on a minor/unlabeled tick (medium) → maximally
//        BETWEEN two labeled ticks, forcing the widest interpolation (hard).
//   jump (show_jump)          → steps-to-solve depth: 1 op (easy/medium) → 2
//        chained ops (hard). (Built in resolveSupportStructure.jumpSteps; mirrored
//        here for one coherent prompt voice.)
//   order (order_values)      → adjacent-value gap |a-b|: values spread far apart
//        (easy) → mixed (medium) → tightly clustered, near-indistinguishable (hard).
//   between (find_between)    → bound-gap width: bounds far apart, many in-between
//        ticks (easy) → moderate (medium) → bounds adjacent, exactly one in-between
//        value (hard).
//
// The structural numeric levers (labelOffset / orderGap / boundGap) are ENFORCED
// by constructive re-selectors in each sub-generator's post-process (count the
// LLM-agnostic picker output → honor if already on-target → else reconstruct to
// the EXACT target, in band, preserving solvability). The answer in every mode is
// the re-selected value(s), so the emitted targetValues ARE the recomputed answer.
// See memory [[structural-difficulty-not-numeric]] / [[structural-difficulty-regrouping-pilot]].
// ---------------------------------------------------------------------------

/**
 * Effective LABEL interval for an integer line — mirrors the component's
 * getLabelInterval(numberType, tickInterval, range) so the generator's notion of
 * "on a labeled tick" matches what the student actually sees. For non-integer
 * types the label interval equals the tick interval (component contract). `range`
 * here is the SPAN (max-min), matching the component.
 */
/** Snap precision per numberType — mirrors the component's getSnapPrecision so
 *  the generator only ever proposes targets the snap-check can actually honor. */
function snapPrecisionFor(numberType: ResolvedRange['numberType']): number {
  if (numberType === 'integer') return 1;
  if (numberType === 'decimal') return 0.01;
  return 1 / 8; // fraction / mixed
}

/** Default tick interval per numberType+span — mirrors the component's
 *  getDefaultTickInterval so "labeled tick" math matches what renders. */
function defaultTickIntervalFor(numberType: ResolvedRange['numberType'], span: number): number {
  if (numberType === 'integer') {
    if (span <= 30) return 1;
    if (span <= 100) return 5;
    return 10;
  }
  const precision = snapPrecisionFor(numberType);
  let interval = precision;
  while (span / interval > 25) interval *= 2;
  return interval;
}

function effectiveLabelInterval(
  numberType: ResolvedRange['numberType'],
  tickInterval: number,
  span: number,
): number {
  if (numberType !== 'integer') return Math.max(tickInterval, 1e-9);
  if (tickInterval === 1) {
    if (span <= 10) return 1;
    if (span <= 20) return 2;
    return 5;
  }
  if (tickInterval === 5) {
    if (span <= 50) return 5;
    return 10;
  }
  return tickInterval;
}

interface ProblemShape {
  /** plot_point: where the target should sit relative to the LABEL grid.
   *  'on' = on a labeled tick; 'minor' = on an unlabeled tick one step from a
   *  label; 'mid' = maximally between two labeled ticks. null = no constraint. */
  labelPlacement: 'on' | 'minor' | 'mid' | null;
  /** order_values: target adjacent-value gap profile. 'wide' = far apart;
   *  'mixed' = default sampling; 'clustered' = small min adjacent gap. */
  orderGap: 'wide' | 'mixed' | 'clustered' | null;
  /** find_between: target bound separation in LABEL-interval units. 'wide' = many
   *  in-between ticks; 'moderate' = a few; 'narrow' = exactly one. null = none. */
  boundGap: 'wide' | 'moderate' | 'narrow' | null;
  /** Prompt lines describing what HARDER means here (soft; the picker enforces). */
  promptLines: string[];
}

/** One tier → one structural intent per mode. Clamped to [floor, cap] from the
 *  brief INSIDE the constructive re-selectors (range/numberType never widen). */
function resolveProblemShape(type: ChallengeType, tier: SupportTier): ProblemShape {
  switch (type) {
    case 'show_jump':
      // Steps-to-solve depth lives in resolveSupportStructure.jumpSteps (1→2);
      // this only contributes the coherent PROBLEM prose. No numeric lever here.
      return {
        labelPlacement: null, orderGap: null, boundGap: null,
        promptLines: [
          tier === 'easy'
            ? 'PROBLEM: a single jump from start to landing — one operation to track.'
            : tier === 'medium'
              ? 'PROBLEM: still a single jump, but the worked arc is gone — track the hop yourself.'
              : 'PROBLEM: TWO chained jumps — land, then jump again from the new position, tracking the intermediate landing.',
        ],
      };
    case 'order_values':
      return {
        labelPlacement: null,
        orderGap: tier === 'easy' ? 'wide' : tier === 'hard' ? 'clustered' : 'mixed',
        boundGap: null,
        promptLines: [
          tier === 'easy'
            ? 'PROBLEM: the values are spread FAR apart across the range, so left-to-right order is visually obvious.'
            : tier === 'medium'
              ? 'PROBLEM: the values have mixed gaps — some close, some far.'
              : 'PROBLEM: the values are tightly CLUSTERED (small gaps between neighbours), so positions look near-identical — read the ticks carefully.',
        ],
      };
    case 'find_between':
      return {
        labelPlacement: null, orderGap: null,
        boundGap: tier === 'easy' ? 'wide' : tier === 'hard' ? 'narrow' : 'moderate',
        promptLines: [
          tier === 'easy'
            ? 'PROBLEM: the two bounds are FAR apart with several ticks between them — many obvious in-between values.'
            : tier === 'medium'
              ? 'PROBLEM: the two bounds are a moderate gap apart — a few values lie between.'
              : 'PROBLEM: the two bounds are ADJACENT (one step apart) — only one value lies strictly between, so the student must estimate carefully.',
        ],
      };
    case 'plot_point':
    default:
      return {
        labelPlacement: tier === 'easy' ? 'on' : tier === 'hard' ? 'mid' : 'minor',
        orderGap: null, boundGap: null,
        promptLines: [
          tier === 'easy'
            ? 'PROBLEM: the target lands exactly ON a labeled tick — a direct, snap-obvious read.'
            : tier === 'medium'
              ? 'PROBLEM: the target lands on an unlabeled tick, one step from the nearest label — count from the label.'
              : 'PROBLEM: the target lands MIDWAY between two labeled ticks — count the unlabeled subdivisions across the widest span.',
        ],
      };
  }
}

/** Combined tier prompt block: scaffolding tone (resolveSupportStructure) PLUS
 *  structural problem difficulty (resolveProblemShape). One coherent section so
 *  the LLM sees both axes of config.difficulty together. */
function buildTierPromptSection(
  type: ChallengeType,
  tier: SupportTier,
  heading: string,
): string {
  const lines = [
    ...resolveSupportStructure(type, tier).promptLines,
    ...resolveProblemShape(type, tier).promptLines,
  ];
  return `\n\n## WITHIN-MODE SUPPORT TIER "${tier}" (${heading} — NOT bigger numbers)\n${lines.map((l) => `- ${l}`).join('\n')}`;
}

// ---------------------------------------------------------------------------
// Constructive re-selectors — enforce the structural lever to the EXACT target,
// in band, preserving each mode's solvability invariants. Each takes the LLM-/
// picker-chosen value(s) plus the resolved line geometry and returns reshaped
// in-band value(s); if it cannot satisfy the band it returns the input UNCHANGED
// (the band SATURATES honestly rather than overflowing magnitude).
// ---------------------------------------------------------------------------

/**
 * plot_point / identify: reshape a target so it sits ON / on a MINOR tick / MIDWAY
 * between two labeled ticks. Magnitude stays inside `range`; numberType unchanged.
 *  - 'on'    → snap to nearest labeled tick (multiple of labelIv).
 *  - 'minor' → a tick one step (tickInterval) off the nearest label, when the
 *              label grid is coarser than the tick grid (labelIv > tickInterval);
 *              otherwise (every tick labeled, e.g. 0-10) the mode SATURATES at 'on'.
 *  - 'mid'   → the value halfway between two adjacent labels, when that midpoint is
 *              representable at this numberType (snap precision); else nearest minor;
 *              else 'on'. Never leaves [min,max]; never collides with the bounds.
 */
function reshapePlotTarget(
  target: number,
  placement: ProblemShape['labelPlacement'],
  geom: { min: number; max: number; tickInterval: number; labelIv: number; precision: number },
): number {
  if (!placement) return target;
  const { min, max, tickInterval, labelIv, precision } = geom;
  const inRange = (v: number) => v >= min - 1e-9 && v <= max + 1e-9;
  const snapPrec = (v: number) => Math.round(v / precision) * precision;
  // Nearest labeled tick, CLAMPED to the in-range label grid (the topmost label
  // may sit below max for non-integer intervals — never fall back off-grid).
  const labelIndex = Math.round((target - min) / labelIv);
  const maxLabelIndex = Math.floor((max - min) / labelIv + 1e-9);
  const clampIdx = (i: number) => Math.max(0, Math.min(maxLabelIndex, i));
  const labelAt = (i: number) => snapPrec(min + clampIdx(i) * labelIv);
  const nearestLabel = labelAt(labelIndex);

  if (placement === 'on') {
    return nearestLabel;
  }

  if (placement === 'minor') {
    // A tick one tickInterval off a label. Only meaningful if labels are sparser
    // than ticks; otherwise saturate ON the label.
    if (labelIv <= tickInterval + 1e-9) {
      return nearestLabel;
    }
    for (const dir of [1, -1]) {
      const cand = snapPrec(nearestLabel + dir * tickInterval);
      // must NOT itself land on another label, and stay in range
      const onLabel = Math.abs((cand - min) / labelIv - Math.round((cand - min) / labelIv)) < 1e-6;
      if (inRange(cand) && !onLabel) return cand;
    }
    return nearestLabel; // saturation: every tick labeled near the edge
  }

  // 'mid' — halfway between two ADJACENT in-range labels (widest interpolation).
  // Anchor on the lower of the two labels that bracket the target, clamped so the
  // upper label stays in range; the midpoint then never exceeds max.
  const lowerIdx = clampIdx(Math.min(Math.floor((target - min) / labelIv + 1e-9), maxLabelIndex - 1));
  const lowerLabel = labelAt(lowerIdx);
  const midRaw = lowerLabel + labelIv / 2;
  const midSnap = snapPrec(midRaw);
  // The snapped midpoint must be strictly interior (not back on a label) AND in range.
  const onLabel = Math.abs((midSnap - min) / labelIv - Math.round((midSnap - min) / labelIv)) < 1e-6;
  if (inRange(midSnap) && !onLabel) return midSnap;
  // Fall back to a minor tick, then to the label (saturation).
  if (labelIv > tickInterval + 1e-9) {
    for (const dir of [1, -1]) {
      const cand = snapPrec(lowerLabel + dir * tickInterval);
      const candOnLabel = Math.abs((cand - min) / labelIv - Math.round((cand - min) / labelIv)) < 1e-6;
      if (inRange(cand) && !candOnLabel) return cand;
    }
  }
  return nearestLabel; // saturation
}

/**
 * Cap an enumeration input so the combination walk below stays cheap regardless
 * of how wide a future fallback pool gets. Thins by even sampling (keeps the
 * endpoints, so the 'wide'/'clustered' extremes survive the thinning).
 */
function thinPoolForEnumeration(sorted: number[], maxLen: number): number[] {
  if (sorted.length <= maxLen) return sorted;
  const out: number[] = [];
  for (let k = 0; k < maxLen; k++) {
    out.push(sorted[Math.round((k * (sorted.length - 1)) / (maxLen - 1))]);
  }
  return Array.from(new Set(out));
}

/**
 * order_values: choose `count` DISTINCT sets of `perSet` distinct in-range values
 * matching the tier's gap profile. 'wide' → maximise the minimum adjacent gap
 * (spread across the pool); 'clustered' → minimise the set's span (a tight run).
 *
 * Ranked-BUCKET selection, never a single optimum. The profile is a pure function
 * of (pool, perSet), so a picker that returns "the" best set hands every challenge
 * in the session the SAME values — the R9 pool-distinctness violation that made an
 * easy-tier 0-20 order session render 12, 15, 17 four times. Here every
 * perSet-combination is scored, equal-score buckets are shuffled, and the best
 * `count` DISTINCT sets are taken best-bucket-first: all as close to the profile as
 * the pool allows, and all different from one another.
 *
 * Returns null when the pool cannot supply `perSet` distinct values, so the caller
 * keeps its default-sampled sets (the band saturates honestly).
 */
function reshapeOrderSets(
  pool: number[],
  perSet: number,
  count: number,
  gap: ProblemShape['orderGap'],
): number[][] | null {
  const unique = Array.from(new Set(pool.filter(Number.isFinite))).sort((a, b) => a - b);
  if (unique.length < perSet) return null;
  if (!gap || gap === 'mixed') return null; // medium = default sampling (no reshape)

  // Pool is a sub-window (R8 maxSpan 25) ⇒ ≤ C(26,4) ≈ 15k combinations.
  const sorted = thinPoolForEnumeration(unique, 26);
  const combos: number[][] = [];
  const build = (start: number, acc: number[]) => {
    if (acc.length === perSet) { combos.push([...acc]); return; }
    for (let i = start; i < sorted.length; i++) {
      acc.push(sorted[i]);
      build(i + 1, acc);
      acc.pop();
    }
  };
  build(0, []);
  if (combos.length === 0) return null;

  // 'wide' maximises the smallest adjacent gap; 'clustered' minimises the span.
  const score = (s: number[]): number => {
    if (gap === 'clustered') return -(s[s.length - 1] - s[0]);
    let minGap = Infinity;
    for (let i = 1; i < s.length; i++) minGap = Math.min(minGap, s[i] - s[i - 1]);
    return minGap;
  };

  const buckets = new Map<number, number[][]>();
  for (const c of combos) {
    const k = score(c);
    const b = buckets.get(k);
    if (b) b.push(c); else buckets.set(k, [c]);
  }
  const out: number[][] = [];
  for (const k of Array.from(buckets.keys()).sort((a, b) => b - a)) {
    for (const c of shuffleInPlace(buckets.get(k)!)) {
      out.push(c);
      if (out.length >= count) return out;
    }
  }
  return out.length ? out : null;
}

/**
 * find_between: choose `count` DISTINCT [lo,hi] bound pairs matching the tier's
 * bound-gap width, measured in LABEL-interval units. 'narrow' → bounds ~one labelIv
 * apart (about one strictly-between value at this numberType); 'wide' → bounds as
 * far apart as the pool allows. The floor (>=1 representable value strictly
 * between) is ASSERTED — an unanswerable pair is never a candidate. Bounds come
 * from the pool, so they stay in [min,max].
 *
 * Same ranked-bucket selection as reshapeOrderSets, for the same reason: the
 * widest pair in a pool is usually unique, so a single-optimum picker gave every
 * challenge in a 'wide' session identical bounds (R9).
 */
function reshapeBetweenPairs(
  pool: number[],
  count: number,
  width: ProblemShape['boundGap'],
  geom: { labelIv: number; precision: number },
): Array<[number, number]> | null {
  if (!width || width === 'moderate') return null; // medium = default builder
  const sorted = Array.from(new Set(pool.filter(Number.isFinite))).sort((a, b) => a - b);
  if (sorted.length < 2) return null;
  const { labelIv, precision } = geom;

  // Does at least one snap-representable value lie STRICTLY between a<b?
  const hasBetween = (a: number, b: number): boolean => {
    if (b - a <= precision + 1e-9) return false;
    // a representable value at `precision` strictly inside (a,b)
    const firstInside = Math.floor(a / precision + 1) * precision;
    return firstInside > a + 1e-9 && firstInside < b - 1e-9;
  };

  const valid: Array<[number, number]> = [];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      if (hasBetween(sorted[i], sorted[j])) valid.push([sorted[i], sorted[j]]);
    }
  }
  if (valid.length === 0) return null;

  // 'wide' ranks by the widest gap; 'narrow' by closeness to ONE label interval
  // (an exactly-labelIv pair outranks any other, then the least-deviating gap).
  const score = ([a, b]: [number, number]): number =>
    width === 'wide' ? (b - a) : -Math.abs((b - a) - labelIv);

  const buckets = new Map<number, Array<[number, number]>>();
  for (const p of valid) {
    const k = score(p);
    const bkt = buckets.get(k);
    if (bkt) bkt.push(p); else buckets.set(k, [p]);
  }
  const out: Array<[number, number]> = [];
  for (const k of Array.from(buckets.keys()).sort((a, b) => b - a)) {
    for (const p of shuffleInPlace(buckets.get(k)!)) {
      out.push(p);
      if (out.length >= count) return out;
    }
  }
  return out.length ? out : null;
}

/**
 * Build benchmark anchor highlights for a challenge WITHOUT ever including a
 * target value (the leak guard — an anchor equal to the answer trivialises the
 * task for plot_point/find_between). Anchors sit on labeled ticks NEAR the
 * targets and stay inside `range`, so the auto-zoom (which fits all highlights)
 * does not widen the view and undermine the aid.
 */
function buildAnchorsForChallenge(
  ch: NumberLineChallenge,
  range: { min: number; max: number },
  tickInterval: number,
): { label: string; value: number }[] {
  const targets = ch.targetValues ?? [];
  if (targets.length === 0) return [];
  const lo = Math.min(...targets);
  const hi = Math.max(...targets);

  // Candidate anchor values: labeled ticks (multiples of tickInterval) that are
  // NEAR the target span but never coincide with any target.
  const isTarget = (v: number) => targets.some((t) => Math.abs(t - v) < 1e-6);
  const step = Math.max(tickInterval, 1);

  const candidates: number[] = [];
  if (ch.type === 'find_between') {
    // Anchors strictly BETWEEN the two bounds, on a tick, not equal to a bound.
    for (let v = Math.ceil((lo + step) / step) * step; v < hi; v += step) {
      if (!isTarget(v)) candidates.push(v);
    }
  } else {
    // A helper mark just below and just above the target span (on a tick).
    const below = Math.floor((lo - step) / step) * step;
    const above = Math.ceil((hi + step) / step) * step;
    for (const v of [below, above]) {
      if (v >= range.min && v <= range.max && !isTarget(v)) candidates.push(v);
    }
  }

  // Keep at most 2 anchors, all in-range, de-duplicated, never a target.
  const seen = new Set<number>();
  const anchors: { label: string; value: number }[] = [];
  for (const v of candidates) {
    if (v < range.min || v > range.max || isTarget(v) || seen.has(v)) continue;
    seen.add(v);
    anchors.push({ label: 'helper', value: v });
    if (anchors.length >= 2) break;
  }
  return anchors;
}

// ---------------------------------------------------------------------------
// Shared single-challenge text schema (used by every per-mode sub-generator)
// ---------------------------------------------------------------------------
//
// Every per-mode AI call now generates ONE challenge worth of text, given
// pre-selected numerics in the prompt. Schema is tiny (4 fields) so Flash Lite
// has zero field-drop risk (SP-14). Session-level metadata is taken from the
// first non-empty result (orchestrator-same-mode pattern, §6a #7).

function buildChallengeTextSchema(): Schema {
  return {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "Engaging, age-appropriate session title" },
      description: { type: Type.STRING, description: "Brief explanation of the learning goal for this session" },
      instruction: { type: Type.STRING, description: "Warm, grade-appropriate instruction for THIS specific challenge" },
      hint: { type: Type.STRING, description: "Hint that guides without giving the answer" },
    },
    required: ["title", "description", "instruction", "hint"],
  };
}

interface ChallengeText {
  title: string;
  description: string;
  instruction: string;
  hint: string;
}

async function generateChallengeText(prompt: string): Promise<ChallengeText | null> {
  try {
    const result = await ai.models.generateContent({
      model: 'fast',
      contents: prompt,
      config: {
        temperature: 0.9,
        topP: 0.95,
        responseMimeType: 'application/json',
        responseSchema: buildChallengeTextSchema(),
      },
    });
    if (!result.text) return null;
    const parsed = JSON.parse(result.text);
    if (!parsed?.instruction || !parsed?.hint) return null;
    return {
      title: parsed.title || '',
      description: parsed.description || '',
      instruction: parsed.instruction,
      hint: parsed.hint,
    };
  } catch (e) {
    console.warn('[NumberLine] challenge text generation failed:', e);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Topic-driven number range resolver (micro-LLM)
// ---------------------------------------------------------------------------
//
// The manifest deliberately does NOT emit numberRange (numeric scope is
// pedagogy's job, not the curator's). Without it, the topic/intent strings only
// ever reach prompt PROSE — the numeric pickers run in CODE off a range that, when
// unset, falls back to a blanket 0–20. So "counting to 10" rendered a 0–20 line.
// This reads the lesson's OWN words and returns the integer range it is actually
// about ("counting to 10" → 0–10). Grade stays the CEILING; on any failure we
// return null and callers keep their existing grade-band defaults (no regression).
// Schema, not regex — see memory [[schema-over-regex-and-prompt]].

function buildRangeSchema(): Schema {
  return {
    type: Type.OBJECT,
    properties: {
      hasExplicitRange: {
        type: Type.BOOLEAN,
        description: 'True only when the topic or intent names or clearly implies a numeric bound',
      },
      min: { type: Type.NUMBER, description: "Smallest number the lesson works with (almost always 0)" },
      max: { type: Type.NUMBER, description: "Largest number the lesson works with, inferred from the topic/intent" },
      hasFocusWindow: {
        type: Type.BOOLEAN,
        description: 'True when the intent requests a local interval inside the full lesson range',
      },
      focusMin: { type: Type.NUMBER, description: 'Smallest value in the requested local work window' },
      focusMax: { type: Type.NUMBER, description: 'Largest value in the requested local work window' },
      requiresExactMissingNumber: {
        type: Type.BOOLEAN,
        description: 'True only for one-hidden-number work in a consecutive by-ones sequence',
      },
      jumpOperation: {
        type: Type.STRING, enum: ['add', 'subtract', 'both'],
        description: 'Operation for jumps: subtract for subtraction-only intent, add for addition-only intent, both for mixed or unspecified. Specific intent takes precedence over the broad topic.',
      },
    },
    required: [
      "hasExplicitRange", "min", "max", "hasFocusWindow", "focusMin", "focusMax",
      "requiresExactMissingNumber", "jumpOperation",
    ],
  };
}

interface ResolvedNumberLineScope {
  jumpOperation?: 'add' | 'subtract' | 'both';
  range: { min: number; max: number };
  focusRange?: { min: number; max: number };
  hasExplicitRange: boolean;
  requiresExactMissingNumber: boolean;
}

const RANGE_SCOPE_INSTRUCTIONS = `
- Resolve jumpOperation from the specific intent first, then topic: subtraction/backward hops = subtract; addition/forward hops = add; explicitly mixed or unspecified = both. Never add a second operation for variety when one is requested.
- Also report whether topic/intent explicitly names or clearly implies the bound; generic number practice is not explicit.
- Keep the full min/max domain separate from a smaller requested work interval. For example, "values around 90 through 110" means hasFocusWindow=true, focusMin=90, focusMax=110 while the full domain may remain 0..120.
- requiresExactMissingNumber is true only when the student must identify ONE hidden value in a consecutive by-ones sequence. Generic "find a number between" is false.
- When there is no focus window, set hasFocusWindow=false and repeat min/max in focusMin/focusMax.`;

async function resolveTopicNumberRange(
  topic: string,
  intent: string | undefined,
  gradeLevel: string,
): Promise<ResolvedNumberLineScope | null> {
  try {
    const prompt = `A number-line lesson needs its numeric range inferred from what it is teaching.

TOPIC: "${topic}"
${intent ? `INTENT: "${intent}"\n` : ''}GRADE: ${gradeLevel}

Return the integer range the student actually works with in THIS lesson.
- Read the topic/intent for an explicit bound ("counting to 10" → max 10; "numbers to 20" → max 20; "adding within 100" → max 100).
- min is almost always 0; use a negative min ONLY when the lesson is explicitly about negative numbers.
- The grade is a CEILING — never return a max larger than that grade would ever use. If the topic gives no bound, pick the conventional top of the grade's range.`;
    const result = await ai.models.generateContent({
      model: 'fast',
      contents: prompt + RANGE_SCOPE_INSTRUCTIONS,
      config: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: buildRangeSchema(),
      },
    });
    if (!result.text) return null;
    const parsed = JSON.parse(result.text);
    const min = Math.round(Number(parsed?.min));
    const max = Math.round(Number(parsed?.max));
    if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return null;
    const rawFocusMin = Math.round(Number(parsed?.focusMin));
    const rawFocusMax = Math.round(Number(parsed?.focusMax));
    const focusRange = parsed?.hasFocusWindow === true
      && Number.isFinite(rawFocusMin)
      && Number.isFinite(rawFocusMax)
      && rawFocusMax > rawFocusMin
      && rawFocusMin >= min
      && rawFocusMax <= max
      ? { min: rawFocusMin, max: rawFocusMax }
      : undefined;
    return {
      range: { min, max },
      jumpOperation: ['add', 'subtract', 'both'].includes(parsed?.jumpOperation) ? parsed.jumpOperation : 'both',
      focusRange,
      hasExplicitRange: parsed?.hasExplicitRange === true,
      requiresExactMissingNumber: parsed?.requiresExactMissingNumber === true,
    };
  } catch (e) {
    console.warn('[NumberLine] topic range resolution failed:', e);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Per-mode numeric pickers (pool service — §6a #1, §6a #2)
// ---------------------------------------------------------------------------
//
// the model's structured-output mode is convergent for numeric values
// regardless of temperature. To avoid getting the same target/start/etc on
// every parallel call, pre-select the numerics in code.

/**
 * An order set as its chips are shown: never smallest-to-largest (that is the answer) and, with three or
 * more values, never largest-to-smallest. The reshapers return sets sorted, so every easy and hard set
 * had shown its own answer.
 */
export function displayOrder(values: number[]): number[] {
  const monotone = (xs: number[]) => xs.every((v, i) => i === 0 || v > xs[i - 1])
    || (xs.length > 2 && xs.every((v, i) => i === 0 || v < xs[i - 1]));
  if (new Set(values).size < 2) return [...values];
  for (let guard = 0; guard < 50; guard++) {
    const out = shuffleInPlace([...values]);
    if (!monotone(out)) return out;
  }
  const sorted = [...values].sort((a, b) => a - b);
  return [sorted[1], sorted[0], ...sorted.slice(2)];
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function uniqueIntegerPool(min: number, max: number): number[] {
  const result: number[] = [];
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  for (let v = lo; v <= hi; v++) result.push(v);
  return result;
}

interface ResolvedRange {
  min: number;
  max: number;
  numberType: 'integer' | 'fraction' | 'decimal' | 'mixed';
}

interface NumberLineSubConfig {
  jumpOperation?: 'add' | 'subtract' | 'both';
  targetEvalMode?: string;
  numberRange?: { min: number; max: number };
  focusRange?: { min: number; max: number };
  exactMissingNumber?: boolean;
  difficulty?: string;
  /** Canonical objective grade and the lesson objective, for the item-space resolver. */
  grade?: string;
  objective?: string;
  canonicalGradeBand?: 'K-2' | '3-5';
  /** Validated planner move; show_jump single-step challenges execute it. */
  remediationMove?: NumberLineRemediationMove | null;
}

function resolvedPoolNumbers(
  config: Pick<NumberLineSubConfig, 'numberRange' | 'focusRange'> | undefined,
  fallback: { min: number; max: number },
): number[] {
  const pool = createSubRangePool(config?.focusRange ?? config?.numberRange, { sorted: true, unique: true, maxSpan: 25 });
  if (pool?.numbers && pool.numbers.length > 0) return [...pool.numbers];
  return uniqueIntegerPool(fallback.min, fallback.max);
}

/**
 * Identify targets per tier on the fully labelled 0-10 line (R3). A learner who cannot yet read the
 * numeral finds it by counting ticks up from 0, so the first few numbers are easy (and 10, the end of
 * the line), and 5-9 (more ticks to count, numerals learned later) are hard. Before, the tier reshaped
 * targets against a label grid that identify does not have, so medium and hard drew the same numbers.
 */
export const IDENTIFY_TARGETS: Record<'easy' | 'medium' | 'hard', number[]> = {
  easy: [0, 1, 2, 3, 4, 10],
  medium: [3, 4, 5, 6, 7],
  hard: [5, 6, 7, 8, 9],
};

function selectPlotPointTargets(pool: number[], count: number): number[] {
  const filtered = pool.filter(v => Number.isFinite(v));
  const shuffled = shuffleInPlace(Array.from(new Set(filtered)));
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

interface ShowJumpTuple {
  startValue: number;
  opType: 'add' | 'subtract';
  change: number;
  targetValue: number;
}

function selectShowJumpTuples(
  range: { min: number; max: number },
  gradeBand: 'K-2' | '3-5',
  count: number,
  operation: 'add' | 'subtract' | 'both' = 'both',
): ShowJumpTuple[] {
  const jumpChoices = gradeBand === 'K-2' ? [1, 2, 3, 4, 5] : [2, 3, 5, 7, 10];
  const tuples: ShowJumpTuple[] = [];
  const seen = new Set<string>();

  // Try every viable combination, then sample.
  const candidates: ShowJumpTuple[] = [];
  for (let start = Math.ceil(range.min); start <= Math.floor(range.max); start++) {
    for (const change of jumpChoices) {
      for (const opType of ['add', 'subtract'] as const) {
        if (operation !== 'both' && opType !== operation) continue;
        const target = opType === 'add' ? start + change : start - change;
        if (target < range.min || target > range.max) continue;
        candidates.push({ startValue: start, opType, change, targetValue: target });
      }
    }
  }
  shuffleInPlace(candidates);

  for (const c of candidates) {
    const key = `${c.startValue}|${c.opType}|${c.change}`;
    if (seen.has(key)) continue;
    seen.add(key);
    tuples.push(c);
    if (tuples.length >= count) break;
  }
  return tuples;
}

/**
 * True when the text names every hop's size. The line shows only the first start, so an instruction
 * that leaves out a hop ("then jump again to your final spot") cannot be solved.
 */
export function jumpTextNamesEveryHop(text: string, ops: readonly NumberLineOperation[]): boolean {
  const lower = text.toLowerCase();
  const named = new Set([
    ...(lower.match(/\d+/g) ?? []).map(Number),
    ...NUMBER_WORDS.flatMap((word, value) => (new RegExp(`\\b${word}\\b`).test(lower) ? [value] : [])),
  ]);
  return ops.every(op => named.has(op.changeValue));
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/**
 * True when jump text names a position the hops pass through or land on (NL-3).
 * A counted sequence ("15, then 14" for 16 - 2) gets past the prompt's
 * no-landing rule, so the check is on the text. Only the first start and the
 * hop sizes may be named; "one by one" / "one at a time" are not positions.
 */
export function jumpTextNamesPosition(text: string, ops: readonly NumberLineOperation[]): boolean {
  if (!ops.length) return false;
  const allowed = new Set([ops[0].startValue, ...ops.map(op => op.changeValue)]);
  const positions = new Set<number>();
  for (const op of ops) {
    const step = op.type === 'add' ? 1 : -1;
    for (let v = op.startValue + step, n = 0; n < op.changeValue; v += step, n++) positions.add(v);
  }
  const cleaned = text.toLowerCase().replace(/\bone\s+(?:by\s+one|(?:\w+\s+)?at\s+a\s+time)\b/g, ' ');
  const named = [
    ...(cleaned.match(/\d+/g) ?? []).map(Number),
    ...NUMBER_WORDS.flatMap((word, value) => (new RegExp(`\\b${word}\\b`).test(cleaned) ? [value] : [])),
  ];
  return named.some(n => positions.has(n) && !allowed.has(n));
}

function selectOrderValueSets(
  pool: number[],
  count: number,
  perSet: number,
): number[][] {
  const sets: number[][] = [];
  const seen = new Set<string>();

  for (let attempt = 0; attempt < count * 12 && sets.length < count; attempt++) {
    if (pool.length < perSet) break;
    const shuffled = shuffleInPlace([...pool]).slice(0, perSet);
    const key = [...shuffled].sort((a, b) => a - b).join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    sets.push(shuffled);
  }
  return sets;
}

function selectFindBetweenPairs(
  pool: number[],
  count: number,
): Array<[number, number]> {
  if (pool.length < 2) return [];
  const sorted = Array.from(new Set(pool)).sort((a, b) => a - b);
  const pairs: Array<[number, number]> = [];
  const seen = new Set<string>();

  // Build all gapped pairs (gap >= 2 ticks where possible), then sample.
  const candidates: Array<[number, number]> = [];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 2; j < sorted.length; j++) {
      candidates.push([sorted[i], sorted[j]]);
    }
  }
  if (candidates.length === 0) {
    // Fall back to adjacent pairs.
    for (let i = 0; i < sorted.length - 1; i++) candidates.push([sorted[i], sorted[i + 1]]);
  }
  shuffleInPlace(candidates);

  for (const [a, b] of candidates) {
    const key = `${a}|${b}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pairs.push([a, b]);
    if (pairs.length >= count) break;
  }
  return pairs;
}

// ---------------------------------------------------------------------------
// Per-mode result container
// ---------------------------------------------------------------------------

type SubResult = {
  title: string;
  description: string;
  range: { min: number; max: number };
  gradeBand: 'K-2' | '3-5';
  numberType: 'integer' | 'fraction' | 'decimal' | 'mixed';
  interactionMode: 'plot' | 'jump' | 'compare' | 'order';
  challenges: NumberLineChallenge[];
  highlights: { label: string; value: number }[];
  operations: NumberLineOperation[];
  learningAdaptation?: NonNullable<NumberLineData['learningAdaptation']>;
};

function emptySubResult(interactionMode: SubResult['interactionMode']): SubResult {
  return {
    title: '', description: '',
    range: { min: 0, max: 10 },
    gradeBand: 'K-2', numberType: 'integer',
    interactionMode,
    challenges: [], highlights: [], operations: [],
  };
}

/**
 * The K-2 line (contract C1): integer bounds, never below -1, capped at 30, or 120 for an
 * explicit Grade-1 domain. A domain wholly above the cap falls back to 0-cap rather than
 * an empty line.
 */
export function clampK2Range(range: { min: number; max: number }, cap: number): { min: number; max: number } {
  const min = Math.max(-1, Math.round(range.min));
  const max = Math.min(cap, Math.round(range.max));
  return min < max ? { min, max } : { min: 0, max: cap };
}

/** Every value an item asks the child to find or place on the line. */
export function challengeValues(ch: NumberLineChallenge): number[] {
  return [ch.startValue, ch.exactTargetValue, ...(ch.targetValues ?? []),
    ...(ch.operations ?? []).map(o => o.startValue)].filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
}

function resolveGradeBand(gradeLevel: string): 'K-2' | '3-5' {
  const lower = gradeLevel.toLowerCase();
  return lower.includes('k') || lower.includes('1') || lower.includes('2') ? 'K-2' : '3-5';
}

/**
 * Map the canonical objective grade ('K' | '1'..'12') onto the component's band.
 * resolveGradeBand() above only ever saw `gradeContext` PROSE, and its substring
 * tests match every production sentence — "elementary students (grades 1-5)"
 * contains a '1', middle/high-school prose contains a 'k' (in "thinking") — so
 * every lesson landed on 'K-2' and the '3-5' band was unreachable, while a bare
 * band key like "elementary" inverted to '3-5'. The band drives numberType, jump
 * sizes, order-set size, default ranges, the K-2 range clamp, and the tutor's
 * gradeLevel handoff, so it has to come from the canonical grade whenever there
 * is one. Returns null when there isn't.
 */
export function numberLineGradeBandFromGrade(grade?: string): 'K-2' | '3-5' | null {
  if (!grade) return null;
  const g = grade.trim().toUpperCase();
  if (g === 'K') return 'K-2';
  const n = parseInt(g, 10);
  if (isNaN(n)) return null;
  return n <= 2 ? 'K-2' : '3-5';
}

// ---------------------------------------------------------------------------
// Per-mode sub-generators (orchestrator-same-mode, §6a #7)
// ---------------------------------------------------------------------------

async function generatePlotPointChallenges(
  topic: string,
  gradeLevel: string,
  config?: NumberLineSubConfig,
): Promise<SubResult> {
  const isIdentify = config?.targetEvalMode === 'identify';
  const gradeBand: 'K-2' | '3-5' = isIdentify ? 'K-2' : (config?.canonicalGradeBand ?? resolveGradeBand(gradeLevel));
  const numberType: ResolvedRange['numberType'] = isIdentify
    ? 'integer'
    : (gradeBand === 'K-2' ? 'integer' : 'decimal');
  const range = isIdentify
    ? { min: 0, max: 10 }
    : (config?.numberRange ?? { min: 0, max: 20 });

  const tier = normalizeSupportTier(config?.difficulty);
  const poolNumbers = isIdentify
    ? (tier ? IDENTIFY_TARGETS[tier] : uniqueIntegerPool(0, 10))
    : resolvedPoolNumbers(config, range);
  let targets = selectPlotPointTargets(poolNumbers, resolveCount('plot_point'));
  if (targets.length === 0) return emptySubResult('plot');

  // STRUCTURAL difficulty: reshape each target relative to the LABEL grid (on a
  // labeled tick → on a minor tick → midway between labels). Magnitude stays in
  // `range`; numberType unchanged. The reshaped values ARE the recomputed answer.
  // Identify labels every tick (R3), so there is no minor tick or midpoint to move a target to; its tier
  // picks the targets instead (IDENTIFY_TARGETS).
  if (tier && !isIdentify) {
    const placement = resolveProblemShape('plot_point', tier).labelPlacement;
    if (placement) {
      const span = Math.max(1, range.max - range.min);
      const tickInterval = defaultTickIntervalFor(numberType, span);
      const labelIv = effectiveLabelInterval(numberType, tickInterval, span);
      const precision = snapPrecisionFor(numberType);
      const geom = { min: range.min, max: range.max, tickInterval, labelIv, precision };
      const reshaped: number[] = [];
      const seen = new Set<number>();
      for (const t of targets) {
        let v = reshapePlotTarget(t, placement, geom);
        // Keep targets DISTINCT (R9). On collision, the next on-profile pool value; a narrow window
        // holds few (11-19 has three midpoints), so then an unused value from the same window,
        // off-profile, rather than a repeat.
        if (seen.has(v)) {
          const alt = poolNumbers
            .map((p) => reshapePlotTarget(p, placement, geom))
            .find((c) => !seen.has(c))
            ?? shuffleInPlace([...poolNumbers]).find((p) => !seen.has(p));
          if (alt != null) v = alt;
        }
        seen.add(v);
        reshaped.push(v);
      }
      targets = reshaped;
    }
  }

  const modeBanner = isIdentify
    ? 'IDENTIFY MODE (Kindergarten): use very warm, simple language. Every tick is labeled; this is pure number recognition.'
    : `GRADE BAND: ${gradeBand}. ${gradeBand === 'K-2' ? 'Use counting language, warm tone.' : 'Concise, neutral tone.'}`;

  const tierSection = tier
    ? buildTierPromptSection('plot_point', tier, 'scaffolding + structural problem difficulty')
    : '';

  const promptFor = (target: number, index: number) => `Create text for ONE Number Line PLOT challenge for "${topic}" (Grade ${gradeLevel}).

${modeBanner}

This is challenge ${index + 1} of ${targets.length} in a session that asks the student to plot a target value on a number line ranging from ${range.min} to ${range.max}.

For THIS challenge the target value is: ${target}

Return ONLY:
- title: an engaging session title (will be shared across all challenges in this session)
- description: a brief session-level learning goal
- instruction: a warm, grade-appropriate instruction that asks the student to plot ${target} on the number line (you may vary phrasing across calls — "Can you find...", "Show me where...", "Place a point at...", etc.)
- hint: a hint that guides the student to ${target} WITHOUT naming the number directly (e.g. reference neighboring tick marks or counting from a benchmark)${tierSection}`;

  const texts = await Promise.all(targets.map((t, i) => generateChallengeText(promptFor(t, i))));

  const wrapperSource = texts.find(t => t && t.title) ?? texts.find(t => !!t) ?? null;
  const challenges: NumberLineChallenge[] = targets.map((target, i) => {
    const text = texts[i];
    const instruction = text?.instruction ?? `Can you find ${target} on the number line?`;
    const hint = text?.hint ?? 'Count the tick marks from the start.';
    return {
      id: `plot_point-${i}`,
      type: 'plot_point',
      instruction,
      targetValues: [target],
      hint,
    };
  });

  return {
    title: wrapperSource?.title || `Number Line: ${topic}`,
    description: wrapperSource?.description || '',
    range,
    gradeBand,
    numberType,
    interactionMode: 'plot',
    challenges,
    highlights: [],
    operations: [],
  };
}

/**
 * Jumps picked by code from an item space at the requested difficulty (numberLineItemSpace.ts), or
 * empty: no tier, not K-2, a planned observation move (R13 rewrites the baseline
 * tuples and keeps its own path), no strand fits, or the band cannot fill a session on this line.
 */
async function jumpsFromItemSpace(
  config: NumberLineSubConfig | undefined,
  range: { min: number; max: number },
  gradeBand: 'K-2' | '3-5',
  count: number,
): Promise<SpaceJump[]> {
  const band = difficultyBand(config?.difficulty);
  if (!band || gradeBand !== 'K-2' || config?.remediationMove || !config?.objective) return [];
  // The jump task is adding or subtracting on this line; the lesson objective sets its scope.
  const space = await resolveItemSpace(
    `Jump forward or back on a number line from ${range.min} to ${range.max} to add or subtract (lesson: ${config.objective})`,
    config.grade,
    ['add-sub-20'],
  );
  if (!space || !jumpSpaceSupported(space)) return [];
  // The absolute band, not tierPick: jump already falls back from the focus window to the whole line,
  // and thirds of a narrow window made every easy jump a hop of 1.
  const jumps = pickSpaceJumps({
    space, pick: getItemSpace(space).pick, band, count, range,
    focusRange: config.focusRange, operation: config.jumpOperation,
  });
  console.log(`[NumberLine] Item space ${space} band [${band.map((b) => b.toFixed(1)).join(', ')}]: `
    + (jumps.length ? jumps.map((j) => `${j.itemSpace.structure}@${j.itemSpace.beta}`).join(' ') : 'no session fits; own path kept'));
  return jumps;
}

async function generateShowJumpChallenges(
  topic: string,
  gradeLevel: string,
  config?: NumberLineSubConfig,
): Promise<SubResult> {
  const gradeBand = config?.canonicalGradeBand ?? resolveGradeBand(gradeLevel);
  const range = config?.numberRange ?? { min: 0, max: gradeBand === 'K-2' ? 20 : 30 };
  const tier = normalizeSupportTier(config?.difficulty);
  const scaffold = tier ? resolveSupportStructure('show_jump', tier) : null;
  const jumpCount = resolveCount('show_jump');
  // Item-space path: code picked each problem at the requested difficulty, steps included, so the
  // tier's shape lines (one jump / two chained jumps) would contradict it; the prompt states the hops.
  const spaceJumps = await jumpsFromItemSpace(config, range, gradeBand, jumpCount);
  const tierSection = tier && !spaceJumps.length
    ? buildTierPromptSection('show_jump', tier, 'scaffolding + jump-step depth')
    : '';

  // Starts and landings stay in the lesson's focus window ("numbers 11-20" on a
  // 0-20 line), as plot and between already do; the full line only when the
  // window cannot hold a session of distinct jumps.
  const focusTuples = config?.focusRange && !spaceJumps.length
    ? selectShowJumpTuples(config.focusRange, gradeBand, jumpCount, config?.jumpOperation) : [];
  const baselineTuples: ShowJumpTuple[] = spaceJumps.length
    ? spaceJumps.map(({ ops: [first], landings }) => ({
      startValue: first.startValue, opType: first.type, change: first.changeValue, targetValue: landings[0],
    }))
    : focusTuples.length >= jumpCount
      ? focusTuples : selectShowJumpTuples(range, gradeBand, jumpCount, config?.jumpOperation);
  if (baselineTuples.length === 0) return emptySubResult('jump');

  // STRUCTURAL lever: at the hard tier each challenge is TWO chained jumps — the
  // student lands, then jumps again from there. We build the second op from the
  // first op's landing and CLAMP the cumulative landing inside `range` (mirroring
  // the single-op clamp in selectShowJumpTuples). The magnitude stays in scope.
  const wantSteps = scaffold?.jumpSteps ?? 1;
  const jumpChoices = gradeBand === 'K-2' ? [1, 2, 3, 4, 5] : [2, 3, 5, 7, 10];

  // Learning adaptation runs on the numeric tuples BEFORE any text is written,
  // so each instruction is authored for the start it actually shows.
  const adaptation = config?.remediationMove && wantSteps === 1
    ? selectStartContrast(baselineTuples, config.remediationMove, range, jumpChoices)
    : null;
  const tuples = adaptation ? [...adaptation.tuples] : baselineTuples;

  /** Pick a second op from `from` that lands in range and is non-trivial. */
  function secondOp(from: number): { opType: 'add' | 'subtract'; change: number; landing: number } | null {
    const opts: { opType: 'add' | 'subtract'; change: number; landing: number }[] = [];
    for (const change of jumpChoices) {
      for (const opType of ['add', 'subtract'] as const) {
        if (config?.jumpOperation && config.jumpOperation !== 'both' && opType !== config.jumpOperation) continue;
        const landing = opType === 'add' ? from + change : from - change;
        if (landing < range.min || landing > range.max) continue;
        opts.push({ opType, change, landing });
      }
    }
    if (opts.length === 0) return null;
    return opts[Math.floor(Math.random() * opts.length)];
  }

  const say = (op: NumberLineOperation) => `jump ${op.type === 'add' ? 'forward' : 'back'} ${op.changeValue}`;
  const promptFor = (t: ShowJumpTuple, index: number, steps: number, secondLanding: number | null, chain: NumberLineOperation[]) =>
    `Create text for ONE Number Line JUMP challenge for "${topic}" (Grade ${gradeLevel}).

GRADE BAND: ${gradeBand}. ${gradeBand === 'K-2' ? 'Use counting language, warm tone.' : 'Concise, neutral tone.'}

This is challenge ${index + 1} of ${tuples.length} in a session on a number line ranging from ${range.min} to ${range.max}.

For THIS challenge:
- Start position: ${t.startValue}
- ${steps === 2
        ? `TWO chained jumps: first ${say(chain[0])}, then from where you land ${say(chain[1])}, reaching ${secondLanding}. The student places BOTH landings.`
        : `Operation: ${t.opType === 'add' ? `add ${t.change} (jump right)` : `subtract ${t.change} (jump left)`}`}
- Final landing value: ${steps === 2 ? secondLanding : t.targetValue}

Return ONLY:
- title: an engaging session title (shared across all challenges)
- description: a brief session-level learning goal
- instruction: a warm, grade-appropriate instruction telling the student to ${steps === 2
        ? `start at ${t.startValue}, ${say(chain[0])}, then ${say(chain[1])} from where they landed. Name BOTH jumps with their size and direction: the screen shows only the start, so the words are the only place the learner learns the second jump`
        : `start at ${t.startValue} and ${t.opType === 'add' ? 'jump forward' : 'jump back'} ${t.change}`} (vary phrasing — do NOT state either landing number)
- hint: a hint that guides counting the hops WITHOUT giving any landing number directly${tierSection}`;

  // Pre-resolve the (possibly chained) operations per tuple so prompt + data agree.
  const ops: NumberLineOperation[][] = tuples.map((t, i) => {
    if (spaceJumps.length) {
      return spaceJumps[i].ops.map((op, j) => ({ ...op, showJumpArc: j === 0 ? scaffold?.showJumpArc ?? false : false }));
    }
    const first: NumberLineOperation = {
      type: t.opType,
      startValue: t.startValue,
      changeValue: t.change,
      showJumpArc: scaffold?.showJumpArc ?? false,
    };
    if (wantSteps !== 2) return [first];
    const second = secondOp(t.targetValue);
    if (!second) return [first]; // no in-range second hop → stay single-step
    return [first, {
      type: second.opType,
      startValue: t.targetValue,   // chain: second jump begins at the first landing
      changeValue: second.change,
      showJumpArc: false,          // arc never shown at hard (jumpSteps===2 ⇒ hard)
    }];
  });

  const texts = await Promise.all(tuples.map((t, i) => {
    const chainLanding = ops[i].length === 2
      ? (ops[i][1].type === 'add' ? ops[i][1].startValue + ops[i][1].changeValue : ops[i][1].startValue - ops[i][1].changeValue)
      : null;
    return generateChallengeText(promptFor(t, i, ops[i].length, chainLanding, ops[i]));
  }));

  const wrapperSource = texts.find(t => t && t.title) ?? texts.find(t => !!t) ?? null;
  const challenges: NumberLineChallenge[] = tuples.map((t, i) => {
    const text = texts[i];
    const challengeOps = ops[i];
    const last = challengeOps[challengeOps.length - 1];
    const finalLanding = last.type === 'add' ? last.startValue + last.changeValue : last.startValue - last.changeValue;
    // Text that names a position the hops reach falls back to the code template (NL-3).
    const instruction = (text?.instruction && !jumpTextNamesPosition(text.instruction, challengeOps)
      && jumpTextNamesEveryHop(text.instruction, challengeOps) ? text.instruction : null)
      ?? (challengeOps.length === 2
        ? `Start at ${t.startValue}. ${say(challengeOps[0]).replace(/^j/, 'J')}, then ${say(challengeOps[1])}. Where do you land?`
        : `Start at ${t.startValue} and jump ${t.opType === 'add' ? 'forward' : 'back'} ${t.change}. Where do you land?`);
    const hint = (text?.hint && !jumpTextNamesPosition(text.hint, challengeOps) ? text.hint : null)
      ?? `Count the hops one jump at a time, starting from ${t.startValue}.`;
    return {
      id: `show_jump-${i}`,
      type: 'show_jump',
      instruction,
      // For chained jumps the answer is BOTH landings (the component checks each
      // op's endpoint); for single jumps it is the one landing.
      targetValues: challengeOps.length === 2 ? [t.targetValue, finalLanding] : [t.targetValue],
      hint,
      startValue: t.startValue,
      operations: challengeOps,
      ...(spaceJumps.length ? { itemSpace: spaceJumps[i].itemSpace } : {}),
    };
  });

  // Backward-compat global operations.
  const globalOps = challenges[0]?.operations ?? [];

  return {
    title: wrapperSource?.title || `Number Line Jumps: ${topic}`,
    description: wrapperSource?.description || '',
    range,
    gradeBand,
    numberType: 'integer',
    interactionMode: 'jump',
    challenges,
    highlights: [],
    operations: globalOps,
    // Always stamped when a move was planned: a single-step baseline reports the selector's status; a
    // multi-step scaffold never ran the selector and reports insufficient capacity rather than nothing.
    ...(config?.remediationMove
      ? { learningAdaptation: stampAdaptation(config.remediationMove, adaptation ?? { status: 'insufficient-capacity', count: 0 })! }
      : {}),
  };
}

async function generateOrderValuesChallenges(
  topic: string,
  gradeLevel: string,
  config?: NumberLineSubConfig,
): Promise<SubResult> {
  const gradeBand = config?.canonicalGradeBand ?? resolveGradeBand(gradeLevel);
  const range = config?.numberRange ?? { min: 0, max: gradeBand === 'K-2' ? 20 : 30 };
  const perSet = gradeBand === 'K-2' ? 3 : 4;
  const poolNumbers = resolvedPoolNumbers(config, range);
  let sets = selectOrderValueSets(poolNumbers, resolveCount('order_values'), perSet);
  if (sets.length === 0) return emptySubResult('order');

  const tier = normalizeSupportTier(config?.difficulty);

  // STRUCTURAL difficulty: reshape the session's adjacent-value gap profile (wide
  // spread → clustered). Values stay DISTINCT and inside `range` (floor), and the
  // SETS stay distinct from each other (R9) — reshapeOrderSets ranks all
  // combinations and hands back `count` different on-profile sets rather than one
  // optimum repeated per challenge. Too small a pool → the default-sampled sets
  // stand (the band saturates honestly).
  if (tier) {
    const gap = resolveProblemShape('order_values', tier).orderGap;
    if (gap && gap !== 'mixed') {
      const reshaped = reshapeOrderSets(poolNumbers, perSet, sets.length, gap);
      if (reshaped?.length) {
        // Top up from the default-sampled sets when the pool could not supply as
        // many on-profile sets as the session plans — never fewer challenges.
        const keyOf = (s: number[]) => [...s].sort((a, b) => a - b).join('|');
        const used = new Set(reshaped.map(keyOf));
        const filled = [...reshaped];
        for (const s of sets) {
          if (filled.length >= sets.length) break;
          if (used.has(keyOf(s))) continue;
          used.add(keyOf(s));
          filled.push(s);
        }
        sets = filled;
      }
    }
  }

  const tierSection = tier
    ? buildTierPromptSection('order_values', tier, 'scaffolding + structural problem difficulty')
    : '';

  const promptFor = (values: number[], index: number) => `Create text for ONE Number Line ORDER challenge for "${topic}" (Grade ${gradeLevel}).

GRADE BAND: ${gradeBand}.

This is challenge ${index + 1} of ${sets.length} in a session on a number line ranging from ${range.min} to ${range.max}.

For THIS challenge the student must arrange these values in order: ${values.join(', ')}.

Return ONLY:
- title: an engaging session title (shared across all challenges)
- description: a brief session-level learning goal
- instruction: a warm, grade-appropriate instruction asking the student to put the values in order from smallest to largest
- hint: a hint that guides comparison WITHOUT giving the answer (e.g. "Find each number on the line first" or "Compare two at a time")${tierSection}`;

  // The chips show in this order, so a sorted set would show the answer.
  sets = sets.map(displayOrder);
  const texts = await Promise.all(sets.map((s, i) => generateChallengeText(promptFor(s, i))));

  const wrapperSource = texts.find(t => t && t.title) ?? texts.find(t => !!t) ?? null;
  const challenges: NumberLineChallenge[] = sets.map((values, i) => {
    const text = texts[i];
    const instruction = text?.instruction ?? 'Put these numbers in order from smallest to largest.';
    const hint = text?.hint ?? 'Find each number on the line. Which is furthest left?';
    return {
      id: `order_values-${i}`,
      type: 'order_values',
      instruction,
      targetValues: values,
      hint,
    };
  });

  return {
    title: wrapperSource?.title || `Number Line Order: ${topic}`,
    description: wrapperSource?.description || '',
    range,
    gradeBand,
    numberType: gradeBand === 'K-2' ? 'integer' : 'decimal',
    interactionMode: 'order',
    challenges,
    highlights: [],
    operations: [],
  };
}

async function generateFindBetweenChallenges(
  topic: string,
  gradeLevel: string,
  config?: NumberLineSubConfig,
): Promise<SubResult> {
  const gradeBand = config?.canonicalGradeBand ?? resolveGradeBand(gradeLevel);
  const range = config?.numberRange ?? { min: 0, max: 10 };
  const poolNumbers = resolvedPoolNumbers(config, range);
  const exactRange = config?.focusRange ?? range;
  const exactCandidates = config?.exactMissingNumber
    ? uniqueIntegerPool(Math.ceil(exactRange.min) + 1, Math.floor(exactRange.max) - 1)
    : [];
  const exactTargets = shuffleInPlace(exactCandidates).slice(0, resolveCount('find_between'));
  const useExactMissing = exactTargets.length === resolveCount('find_between');
  let pairs: Array<[number, number]> = useExactMissing
    ? exactTargets.map((target) => [target - 1, target + 1])
    : selectFindBetweenPairs(poolNumbers, resolveCount('find_between'));
  if (pairs.length === 0) return emptySubResult('compare');

  const tier = normalizeSupportTier(config?.difficulty);

  // STRUCTURAL difficulty: reshape the bound-gap width (wide → narrow/adjacent).
  // The FLOOR (at least one snap-representable value strictly between the bounds)
  // is asserted inside reshapeBetweenPairs — an unanswerable pair is never a
  // candidate — and the returned pairs are distinct from each other (R9).
  if (tier && !useExactMissing) {
    const width = resolveProblemShape('find_between', tier).boundGap;
    if (width && width !== 'moderate') {
      const numberType: ResolvedRange['numberType'] = gradeBand === 'K-2' ? 'integer' : 'decimal';
      const span = Math.max(1, range.max - range.min);
      const tickInterval = defaultTickIntervalFor(numberType, span);
      const labelIv = effectiveLabelInterval(numberType, tickInterval, span);
      const geom = { labelIv, precision: snapPrecisionFor(numberType) };
      const reshaped = reshapeBetweenPairs(poolNumbers, pairs.length, width, geom);
      if (reshaped?.length) {
        // Top up from the default-built pairs when the pool could not supply as
        // many on-profile pairs as the session plans — never fewer challenges.
        const keyOf = ([a, b]: [number, number]) => `${a}|${b}`;
        const used = new Set(reshaped.map(keyOf));
        const filled: Array<[number, number]> = [...reshaped];
        for (const p of pairs) {
          if (filled.length >= pairs.length) break;
          if (used.has(keyOf(p))) continue;
          used.add(keyOf(p));
          filled.push(p);
        }
        pairs = filled;
      }
    }
  }

  const tierSection = tier
    ? buildTierPromptSection('find_between', tier, 'scaffolding + structural problem difficulty')
    : '';

  const promptFor = ([b0, b1]: [number, number], index: number) => `Create text for ONE Number Line FIND-BETWEEN challenge for "${topic}" (Grade ${gradeLevel}).

GRADE BAND: ${gradeBand}.

This is challenge ${index + 1} of ${pairs.length} in a session on a number line ranging from ${range.min} to ${range.max}.

For THIS challenge the student must ${useExactMissing
    ? `place the ONE missing consecutive integer between neighboring values ${b0} and ${b1}`
    : `find a value strictly between ${b0} and ${b1}`}.

Return ONLY:
- title: an engaging session title (shared across all challenges)
- description: a brief session-level learning goal
- instruction: a warm, grade-appropriate instruction asking the student to ${useExactMissing ? 'place the missing number' : 'find a number between the bounds'}
- hint: a hint that guides reasoning between the two boundaries WITHOUT naming the answer${tierSection}`;

  const texts = await Promise.all(pairs.map((p, i) => generateChallengeText(promptFor(p, i))));

  const wrapperSource = texts.find(t => t && t.title) ?? texts.find(t => !!t) ?? null;
  const challenges: NumberLineChallenge[] = pairs.map(([b0, b1], i) => {
    const text = texts[i];
    const instruction = text?.instruction ?? (useExactMissing
      ? `Which number is missing between ${b0} and ${b1}?`
      : `Find a number between ${b0} and ${b1}.`);
    const hint = text?.hint ?? 'Look at the tick marks between the two values.';
    return {
      id: `find_between-${i}`,
      type: 'find_between',
      instruction,
      targetValues: [b0, b1],
      exactTargetValue: useExactMissing ? exactTargets[i] : undefined,
      hint,
    };
  });

  return {
    title: wrapperSource?.title || `Number Line: Find Between — ${topic}`,
    description: wrapperSource?.description || '',
    range,
    gradeBand,
    numberType: gradeBand === 'K-2' ? 'integer' : 'decimal',
    interactionMode: 'compare',
    challenges,
    highlights: [],
    operations: [],
  };
}

// ---------------------------------------------------------------------------
// build_hops (open build): code owns every number, the instruction and the hint
// ---------------------------------------------------------------------------

/**
 * The line and the asks for a build_hops session, or null when the line has no room. The start is 0 when the line
 * holds it, else the line's first number. Each target is reached from the start by at least two different sets of
 * hops (`minDistance`) and by the hop buttons (`maxDistance`), inside the scope's line; distinct per session.
 */
export function selectBuildHopsTasks(range: { min: number; max: number } | undefined, hopCount: number, count: number,
  reach?: 'within-ten' | 'past-ten'):
  { line: { min: number; max: number }; tasks: HopsTask[] } | null {
  const start = !range || (range.min <= 0 && range.max >= 0) ? 0 : Math.round(range.min);
  const lineMax = Math.min(range ? Math.round(range.max) : start + 20, start + 20);
  const hops = hopCount > 2 && lineMax - start < minDistance(hopCount) + count - 1 ? 2 : hopCount;
  const lo = minDistance(hops), hi = Math.min(maxDistance(hops), lineMax - start);
  // Two hops of at most 10 reach 19 or 20 only one way (10+9, 10+10), so those are never asked.
  const all = Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i).filter(d => waysFor(d, hops).length >= 2);
  // A tier's reach applies only when it leaves a full session; a short line keeps every distance.
  const reached = reach ? all.filter(d => (reach === 'within-ten' ? d <= 10 : d > 10)) : all;
  const open = reached.length >= count ? reached : all;
  if (!open.length) return null;
  const distances = shuffleInPlace(open).slice(0, count);
  return { line: { min: start, max: lineMax },
    tasks: distances.map(d => ({ start, target: start + d, hopCount: hops })) };
}

function buildHopsChallenge(task: HopsTask, index: number): NumberLineChallenge {
  return {
    id: `build_hops-${index}`, type: 'build_hops',
    instruction: buildHopsInstruction(task),
    hint: 'Pick a hop, look where it lands on the line, then pick the next hop.',
    startValue: task.start, targetValues: [task.target], hopCount: task.hopCount,
  };
}

async function generateBuildHopsChallenges(
  topic: string,
  gradeLevel: string,
  config?: NumberLineSubConfig,
): Promise<SubResult> {
  const gradeBand = config?.canonicalGradeBand ?? resolveGradeBand(gradeLevel);
  // The tier sets the build: easy makes a number within ten in two hops, medium a number past ten in two
  // hops (one hop has to carry it over ten), hard any number in three hops. The scaffolds stay bare at
  // every tier (they are levers). Before, easy and medium were the same task.
  const tier = normalizeSupportTier(config?.difficulty);
  const hopCount = tier === 'hard' ? 3 : 2;
  const picked = selectBuildHopsTasks(config?.numberRange, hopCount, resolveCount('build_hops'),
    tier === 'easy' ? 'within-ten' : tier === 'medium' ? 'past-ten' : undefined);
  if (!picked) return emptySubResult('jump');
  return {
    title: 'Hop to the Number',
    description: 'Make each number with your own hops on the number line, then make it a different way.',
    range: picked.line, gradeBand, numberType: 'integer', interactionMode: 'jump',
    challenges: picked.tasks.map(buildHopsChallenge),
    highlights: [], operations: [],
  };
}

// ---------------------------------------------------------------------------
// Fallback challenges
// ---------------------------------------------------------------------------

function buildFallbackChallenge(type: string, range: { min: number; max: number }): NumberLineChallenge {
  const mid = Math.round((range.min + range.max) / 2);

  const fallbacks: Record<string, NumberLineChallenge> = {
    plot_point: {
      id: 'fallback-0', type: 'plot_point',
      instruction: `Can you find ${mid} on the number line?`,
      targetValues: [mid],
      hint: 'Count the tick marks from the start.',
    },
    show_jump: {
      id: 'fallback-0', type: 'show_jump',
      instruction: `Start at ${range.min} and jump forward 3. Where do you land?`,
      targetValues: [range.min + 3],
      hint: 'Count 3 hops to the right from the start.',
      startValue: range.min,
      operations: [{ type: 'add', startValue: range.min, changeValue: 3, showJumpArc: false }],
    },
    order_values: {
      id: 'fallback-0', type: 'order_values',
      instruction: 'Put these numbers in order from smallest to largest.',
      targetValues: [range.min + 1, mid, range.max - 1],
      hint: 'Find each number on the line. Which is furthest left?',
    },
    find_between: {
      id: 'fallback-0', type: 'find_between',
      instruction: `Find a number between ${range.min + 1} and ${mid}.`,
      targetValues: [range.min + 1, mid],
      hint: 'Look at the tick marks between the two values.',
    },
  };
  if (type === 'build_hops') {
    const picked = selectBuildHopsTasks(range, 2, 1);
    if (picked) return buildHopsChallenge(picked.tasks[0], 0);
  }

  return fallbacks[type] ?? fallbacks.plot_point;
}

// ---------------------------------------------------------------------------
// Top-level orchestrator
// ---------------------------------------------------------------------------

/**
 * Generate interactive Number Line content.
 *
 * Two-layer orchestration:
 *   1. Top level dispatches per allowed eval-mode challenge type.
 *   2. Each per-mode sub-generator pre-selects N=4 numeric challenge tuples
 *      via a local pool service (avoids §6a #2 the model convergence on numbers),
 *      then fans out N parallel single-challenge AI calls for instruction
 *      and hint text. Session-level title/description are taken from the first
 *      non-empty result.
 *
 * Per-call schema is 4 fields — no SP-14 field-drop risk.
 */
type NumberLineConfig = Partial<{
  intent: string;
  targetEvalMode: string;
  numberRange: { min: number; max: number };
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * Second axis of the two-field contract: targetEvalMode = which skill,
   * difficulty = how much on-screen scaffolding within it. NEVER changes the
   * target numbers, the scope range, or the snap precision/answer tolerance — except on the jump
   * item-space path, where it picks the problems (jumpsFromItemSpace).
   */
  difficulty: string;
}>;

/**
 * Pip's tries (USER 2026-12-27: elevate the old number tools). From the third plot item on, and from the third one-jump
 * item on, every other one opens with Pip's wrong try on the line; the child checks it and fixes it. Pip's mistake is
 * the mode's own common miss, so the fix teaches the idea:
 * - plot: one space short (counting the tick marks from the label it starts on, not the spaces), then one past;
 * - a jump back: Pip jumps the wrong way (adds instead of taking away); a jump forward: Pip lands one short (counts the
 *   start as hop 1), or on a jump of 1 goes the wrong way.
 * Integer lines only. Pip's try, and a fix one past the answer, both stay on the line. Runs after every gate; the key,
 * the judge and the misses are the item's own. The instruction (the ask) names Pip's try.
 */
export function stampPipTries(data: Pick<NumberLineData, 'challenges' | 'range' | 'numberType'>): void {
  const range = data.range;
  const onLine = (v: number) => v >= range.min && v <= range.max;
  const counts = { plot_point: 0, show_jump: 0 }, tries = { plot_point: 0, show_jump: 0 };
  for (const ch of data.challenges ?? []) {
    delete ch.pipStart;
    if (data.numberType !== 'integer' || (ch.type !== 'plot_point' && ch.type !== 'show_jump')) continue;
    const ops = ch.operations ?? [];
    if (ch.type === 'plot_point' ? ch.targetValues.length !== 1 : ops.length !== 1) continue;
    const kind = ch.type, n = ++counts[kind];
    if (n < 3 || n % 2 === 0) continue;
    let answer: number, choices: number[];
    if (kind === 'plot_point') {
      answer = ch.targetValues[0];
      choices = tries.plot_point % 2 === 0 ? [answer - 1, answer + 1] : [answer + 1, answer - 1];
    } else {
      const op = ops[0], sign = op.type === 'add' ? 1 : -1;
      answer = op.startValue + sign * op.changeValue;
      const wrongWay = op.startValue - sign * op.changeValue, oneShort = answer - sign;
      // A jump of 1 counted from the start lands on the start itself: Pip goes the wrong way instead.
      choices = op.type === 'subtract' || op.changeValue < 2 ? [wrongWay, oneShort] : [oneShort, wrongWay];
    }
    if (![answer, ...ops.flatMap(o => [o.startValue, o.changeValue])].every(Number.isInteger)) continue;
    // The fix one past the answer, on the far side from Pip, must be on the line too (the harness plays it as a wrong fix).
    const pip = choices.find(v => v !== answer && onLine(v) && onLine(answer + Math.sign(answer - v)));
    if (pip === undefined) continue;
    ch.pipStart = pip;
    tries[kind] += 1;
    if (kind === 'plot_point') {
      ch.instruction = `Pip tried to put a point at ${answer}. Check Pip's point and fix it so it is at ${answer}.`;
    } else {
      const op = ops[0];
      ch.instruction = `Pip tried this jump: start at ${op.startValue} and jump ${op.type === 'add' ? 'forward' : 'back'} `
        + `${op.changeValue}. Check where Pip landed and fix it.`;
    }
  }
}

export const generateNumberLine = async (ctx: GenerationContext): Promise<NumberLineData> => {
  const { topic } = ctx;
  const gradeLevel = ctx.gradeContext;
  const config: NumberLineConfig = { ...(ctx.raw as NumberLineConfig), intent: ctx.intent };
  // Resolve eval mode from the catalog (single source of truth).
  const evalConstraint = resolveEvalModeConstraint(
    'number-line',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );
  logEvalModeResolution('NumberLine', config?.targetEvalMode, evalConstraint);

  const allowedTypes = evalConstraint
    ? evalConstraint.allowedTypes
    : ['plot_point', 'show_jump', 'order_values', 'find_between'];

  // Within-mode support tier (config.difficulty). The STUDENT's tier DRIVES the
  // application below (gated only on the tier being present, resolved per-challenge
  // from each challenge's own type so a blended session gets difficulty too).
  // pinnedType is for the application LOG tone only.
  const supportTier = normalizeSupportTier(config?.difficulty);
  const pinnedType = (evalConstraint?.allowedTypes.length === 1
    ? evalConstraint.allowedTypes[0]
    : undefined) as ChallengeType | undefined;

  // The manifest does not emit numberRange (scope is pedagogy's, not the curator's).
  // When it is absent, infer the range from the lesson's OWN topic + intent so the
  // code-side pickers stop falling back to a blanket 0–20. Grade stays the ceiling;
  // a resolution failure leaves it undefined and the grade-band defaults stand.
  // One applicability decision before content generation. No observations or an
  // ineligible task makes no model call; failures abstain inside the planner.
  // The planned mode is the resolved catalog eval mode, never the raw pin: `a|b` and `mixed` name no skill.
  const adaptationTask = adaptationTaskFor(ctx, topic, { mode: plannedMode(evalConstraint), tier: supportTier ?? undefined });
  const remediationMovePromise = planAdaptation(ctx, { task: adaptationTask, capability: numberLineTeaching, eligible: eligibleNumberLineTeaching });

  let resolvedRange = config?.numberRange;
  let resolvedScope: ResolvedNumberLineScope | null = null;
  if (!resolvedRange) {
    const inferred = await resolveTopicNumberRange(topic, config?.intent, gradeLevel);
    if (inferred) {
      resolvedScope = inferred;
      resolvedRange = inferred.range;
      console.log(`[NumberLine] topic-resolved scope:`, inferred, `(topic="${topic}", intent="${config?.intent ?? ''}")`);
    }
  }

  // Canonical objective grade wins; the prose parser is only the fallback.
  const canonicalBand = numberLineGradeBandFromGrade(ctx.grade);
  const explicitGradeOneMagnitudeWindow = ctx.grade === '1'
    && !!resolvedRange
    && resolvedRange.max > 30
    && resolvedRange.max <= 120
    && (config.numberRange != null || resolvedScope?.hasExplicitRange === true);

  // The K-2 legibility clamp (contract C1) decides the line the child SEES, so decide it
  // before any sub-generator draws a value. Clamped only after generation, a 0-100 topic
  // drew 53-2 and 84+2 onto a 0-30 line the component then zoomed and snapped to 30
  // (2026-09-27: 7 of 8 jump items off the line). The late clamp below stays as a guard.
  const displayBand = canonicalBand ?? resolveGradeBand(gradeLevel);
  const displayRange = resolvedRange && displayBand === 'K-2'
    ? clampK2Range(resolvedRange, explicitGradeOneMagnitudeWindow ? 120 : 30) : resolvedRange;
  const focusRange = displayRange && resolvedScope?.focusRange
    && resolvedScope.focusRange.min >= displayRange.min && resolvedScope.focusRange.max <= displayRange.max
    ? resolvedScope.focusRange : undefined;

  const pool = createSubRangePool(displayRange, { sorted: true, unique: true, maxSpan: 25 });
  console.log(`[NumberLine] display:`, pool?.displayRange ?? 'none', `pool:`, pool?.numbers ?? 'none', `difficulty:`, config?.difficulty ?? 'none');

  const subConfig = {
    jumpOperation: resolvedScope?.jumpOperation,
    targetEvalMode: config?.targetEvalMode,
    numberRange: displayRange,
    focusRange,
    exactMissingNumber: ctx.grade === '1'
      && resolvedScope?.requiresExactMissingNumber === true,
    difficulty: config?.difficulty,
    grade: ctx.grade,
    objective: config?.intent || topic,
    canonicalGradeBand: canonicalBand ?? undefined,
    remediationMove: await remediationMovePromise,
  };

  // Dispatch per-mode sub-generators in parallel.
  const generators: Promise<SubResult>[] = [];

  if (allowedTypes.includes('plot_point')) {
    generators.push(generatePlotPointChallenges(topic, gradeLevel, subConfig));
  }
  if (allowedTypes.includes('show_jump')) {
    generators.push(generateShowJumpChallenges(topic, gradeLevel, subConfig));
  }
  if (allowedTypes.includes('order_values')) {
    generators.push(generateOrderValuesChallenges(topic, gradeLevel, subConfig));
  }
  if (allowedTypes.includes('find_between')) {
    generators.push(generateFindBetweenChallenges(topic, gradeLevel, subConfig));
  }
  if (allowedTypes.includes('build_hops')) {
    generators.push(generateBuildHopsChallenges(topic, gradeLevel, subConfig));
  }

  const subResults = await Promise.all(generators);

  const allChallenges = subResults.flatMap(r => r.challenges);
  const primary = subResults.find(r => r.challenges.length > 0) ?? subResults[0] ?? emptySubResult('plot');

  const data: NumberLineData = {
    title: primary.title || `Number Line: ${topic}`,
    description: primary.description || undefined,
    range: primary.range,
    gradeBand: primary.gradeBand,
    numberType: primary.numberType,
    interactionMode: primary.interactionMode,
    challenges: allChallenges,
    highlights: primary.highlights,
    operations: primary.operations,
    ...(subResults.find(r => r.learningAdaptation)?.learningAdaptation
      ? { learningAdaptation: subResults.find(r => r.learningAdaptation)!.learningAdaptation }
      : {}),
  };

  // ---------------------------------------------------------------------------
  // Validation & Defaults
  // ---------------------------------------------------------------------------

  if (data.gradeBand !== 'K-2' && data.gradeBand !== '3-5') {
    data.gradeBand = canonicalBand ?? resolveGradeBand(gradeLevel);
  }

  const validNumberTypes = ['integer', 'fraction', 'decimal', 'mixed'];
  if (!data.numberType || !validNumberTypes.includes(data.numberType)) {
    data.numberType = data.gradeBand === 'K-2' ? 'integer' : 'decimal';
  }

  const validModes = ['plot', 'jump', 'compare', 'order'];
  if (!data.interactionMode || !validModes.includes(data.interactionMode)) {
    data.interactionMode = 'plot';
  }

  if (!data.range || typeof data.range.min !== 'number' || typeof data.range.max !== 'number') {
    data.range = { min: 0, max: 10 };
  }
  if (data.range.min >= data.range.max) {
    data.range = { min: 0, max: data.gradeBand === 'K-2' ? 20 : 10 };
  }

  if (data.gradeBand === 'K-2') {
    data.numberType = 'integer';
    data.range.min = Math.max(-1, Math.round(data.range.min));
    data.range.max = explicitGradeOneMagnitudeWindow
      ? Math.min(120, Math.round(data.range.max))
      : Math.min(30, Math.round(data.range.max));
  }

  // Every value an item asks the child to place must be on the line that renders: the
  // component drops out-of-range values from its zoom and snaps a click to the edge, so an
  // off-line item cannot be answered. An item that fails this is dropped, never moved.
  const offLine = (data.challenges ?? []).filter(ch => challengeValues(ch).some(v => v < data.range.min || v > data.range.max));
  if (offLine.length) {
    console.warn(`[NumberLine] dropped ${offLine.length} item(s) off the ${data.range.min}-${data.range.max} line:`, offLine.map(ch => ch.id));
    data.challenges = (data.challenges ?? []).filter(ch => !offLine.includes(ch));
  }

  if (!data.challenges || data.challenges.length === 0) {
    const fallbackType = evalConstraint?.allowedTypes[0] ?? 'plot_point';
    console.log(`[NumberLine] No valid challenges — using ${fallbackType} fallback`);
    data.challenges = [buildFallbackChallenge(fallbackType, data.range)];
  }

  if (!Array.isArray(data.highlights)) {
    data.highlights = [];
  }
  if (!Array.isArray(data.operations)) {
    data.operations = [];
  }

  // ── Apply the support-tier scaffold deterministically AFTER all structural
  // fixups + the range clamps. Gated ONLY on a tier being present; each lever is
  // resolved from each challenge's OWN type and guarded to its modes. Code owns
  // the support STRUCTURE; the LLM only wrote the words + (already-clamped) numbers.
  // The number magnitudes, scope `range`, and snap precision are untouched here. ──
  if (supportTier) {
    // Persist the tier onto the data so the AI tutor's reveal level matches the
    // on-screen scaffold (set whenever a tier is present, blends included).
    data.supportTier = supportTier;

    // tickInterval (label coarseness) is a single line-level field. Drive it from
    // the coarseness of whichever non-jump challenge type is present (uniform in a
    // single-mode session; in a blend the coarsest non-null wins so labels never
    // imply a finer read than any challenge allows). show_jump leaves labels alone.
    // Base label interval: respect an LLM-set tickInterval if present, else fall
    // back to a unit tick for small spans and a ~10-segment default for wide ones.
    // (No magnitude change — this only governs how many ticks are LABELLED.)
    const span = Math.max(1, data.range.max - data.range.min);
    const baseInterval =
      typeof data.tickInterval === 'number' && data.tickInterval > 0
        ? data.tickInterval
        : Math.max(1, Math.round(span / 10));
    let coarseness: number | null = null;
    for (const ch of data.challenges) {
      const c = resolveSupportStructure(ch.type as ChallengeType, supportTier).labelCoarseness;
      if (c != null) coarseness = coarseness == null ? c : Math.max(coarseness, c);
    }
    if (coarseness != null) {
      // Coarser interval = sparser labels (hard); finer/default = denser (easy).
      data.tickInterval = Math.max(baseInterval, Math.round(baseInterval * coarseness));
    }

    // Benchmark anchors are written PER-CHALLENGE (ch.highlights) — NOT into the
    // line-level data.highlights — so an anchor built for one target never renders
    // during (or widens the auto-zoom of) another challenge. show_jump's worked
    // arc is likewise per-challenge/per-operation. buildAnchorsForChallenge
    // guarantees no anchor equals a target (leak guard) and all sit inside `range`.
    const anchorInterval = data.tickInterval ?? baseInterval;
    let anchorTotal = 0;
    for (const ch of data.challenges) {
      const sc = resolveSupportStructure(ch.type as ChallengeType, supportTier);
      // Each item carries its tier: the lever set reads it for when the build's model lever comes (`supportFact`).
      ch.supportTier = supportTier;
      // show_jump worked-arc lever (per challenge, per operation).
      if (ch.type === 'show_jump' && ch.operations?.length) {
        // Only the FIRST op may ever show the worked arc; chained (hard) ops never do.
        ch.operations = ch.operations.map((op, i) => ({
          ...op,
          showJumpArc: i === 0 ? sc.showJumpArc : false,
        }));
      }
      // Benchmark anchors (plot_point / find_between / order_values when easy).
      if (sc.showAnchors && (ch.type === 'plot_point' || ch.type === 'find_between' || ch.type === 'order_values')) {
        ch.highlights = buildAnchorsForChallenge(ch, data.range, anchorInterval);
        anchorTotal += ch.highlights.length;
      } else {
        ch.highlights = [];
      }
    }

    // Keep the backward-compat global operations array in sync with the first
    // challenge's (possibly arc-toggled) operations.
    data.operations = data.challenges[0]?.operations ?? data.operations;

    console.log(
      `[NumberLine] Support tier "${supportTier}" applied per-challenge `
      + `(${pinnedType ? `single-mode ${pinnedType}` : 'blended'}) → `
      + `tickInterval=${data.tickInterval ?? 'default'}, anchors=${anchorTotal}, `
      + `jumpArc=${data.challenges.some(c => c.operations?.[0]?.showJumpArc) ? 'on' : 'off'}`,
    );
  }

  // ── Pip's tries (USER 2026-12-27: elevate the old number tools), after every gate: a later plot or jump item opens
  // with Pip's wrong try on the line, and the child checks and fixes it. No number of the item changes. ──
  stampPipTries(data);

  const typeBreakdown = data.challenges.map(c => c.type).join(', ');
  console.log(`[NumberLine] Final: ${data.challenges.length} challenge(s) → [${typeBreakdown}]`);

  console.log('Number Line Generated:', {
    topic,
    gradeBand: data.gradeBand,
    mode: data.interactionMode,
    numberType: data.numberType,
    range: `${data.range.min}-${data.range.max}`,
    challengeCount: data.challenges.length,
    operationCount: data.operations?.length || 0,
  });

  return data;
};
