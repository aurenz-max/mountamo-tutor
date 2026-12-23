/**
 * ramp-lab -- code-owned challenge pool and force model.
 *
 * The arithmetic is the answer key, so the model only frames the session. Keeping
 * the pool beside the component lets the generator, UI, and contract tests all
 * consume the exact same model.
 */

export type RampChallengeMode =
  | 'compare_conditions'
  | 'find_threshold'
  | 'plan_fair_test'
  | 'explain_from_trials'
  | 'design_with_budget';

export type RampLoadType = 'box' | 'barrel' | 'wheel' | 'custom';
export type RampFrictionLevel = 'none' | 'low' | 'medium' | 'high';

export interface RampScenario {
  angle: number;
  loadWeight: number;
  loadType: RampLoadType;
  frictionLevel: RampFrictionLevel;
  label: string;
}

interface RampChallengeBase {
  id: string;
  title: string;
  mode: RampChallengeMode;
  brief: string;
  hint: string;
  explainOnSolve: string;
  /** The lesson's support tier, stamped on each item by the generator (when the model lever comes); absent on old payloads. */
  supportTier?: 'easy' | 'medium' | 'hard';
}

export interface CompareConditionsChallenge extends RampChallengeBase {
  mode: 'compare_conditions';
  scenarios: { a: RampScenario; b: RampScenario };
  changedVariable: 'angle' | 'surface' | 'load';
}

export interface FindThresholdChallenge extends RampChallengeBase {
  mode: 'find_threshold';
  scenario: RampScenario;
  forceStep: number;
}

export interface DesignWithBudgetChallenge extends RampChallengeBase {
  mode: 'design_with_budget';
  scenario: RampScenario;
  forceBudget: number;
  angleRange: { min: number; max: number };
  targetHeight: number;
}

export type RampChallenge =
  | CompareConditionsChallenge
  | FindThresholdChallenge
  | RampInvestigationChallenge
  | DesignWithBudgetChallenge;

export type InvestigationVariable = 'angle' | 'surface' | 'mass';
export interface RampInvestigationChallenge extends RampChallengeBase {
  mode: 'plan_fair_test' | 'explain_from_trials';
  variable: InvestigationVariable;
  scenarios: { a: RampScenario; b: RampScenario };
  /** The settings of setup B the learner may change; all three when absent (a `two_settings` practice plan has two). */
  editable?: InvestigationVariable[];
}

export interface RampTrial {
  side: 'a' | 'b';
  scenario: RampScenario;
  firstMovingForce: number;
  lastStillForce: number;
}

/** Record the actual setup tested; later edits cannot rewrite evidence. */
export function measureRampTrial(side: 'a' | 'b', setup: RampScenario): RampTrial {
  const firstMovingForce = minimumPushSetting(setup);
  return { side, scenario: { ...setup }, firstMovingForce, lastStillForce: firstMovingForce - 0.5 };
}

export function changedRampVariables(a: RampScenario, b: RampScenario): string[] {
  return (['angle', 'loadWeight', 'frictionLevel', 'loadType'] as const).filter(key => a[key] !== b[key]);
}

export function isFairRampTest(variable: InvestigationVariable, a: RampScenario, b: RampScenario): boolean {
  const expected = { angle: 'angle', surface: 'frictionLevel', mass: 'loadWeight' }[variable];
  const changed = changedRampVariables(a, b);
  return changed.length === 1 && changed[0] === expected;
}

export interface RampInvestigationResult {
  challengeId: string;
  mode: 'plan_fair_test' | 'explain_from_trials';
  solved: boolean;
  firstTryCorrect: boolean;
  planAttempts: Array<{ setup: RampScenario; fair: boolean }>;
  prediction: 'a' | 'b' | 'same';
  predictionCorrect: boolean;
  trials: RampTrial[];
  explanation?: {
    solved: boolean; corrections: number; score: number;
    /** Every judged attempt at the spoken explanation, right answers included. */
    learningResponses?: import('../../../evaluation/learningResponseEvidence').LearningResponseEvidence[];
  };
}

export const RAMP_FRICTION_COEFFICIENTS: Record<RampFrictionLevel, number> = {
  none: 0,
  low: 0.1,
  medium: 0.3,
  high: 0.5,
};

const GRAVITY = 9.8;

export const requiredPushForce = (
  scenario: Pick<RampScenario, 'angle' | 'loadWeight' | 'frictionLevel'>,
): number => {
  const radians = (scenario.angle * Math.PI) / 180;
  const gravityDownRamp = scenario.loadWeight * GRAVITY * Math.sin(radians);
  const normalForce = scenario.loadWeight * GRAVITY * Math.cos(radians);
  return gravityDownRamp + RAMP_FRICTION_COEFFICIENTS[scenario.frictionLevel] * normalForce;
};

/** Smallest slider value that actually moves the load (the physics uses >). */
export const minimumPushSetting = (
  scenario: Pick<RampScenario, 'angle' | 'loadWeight' | 'frictionLevel'>,
  step = 0.5,
): number => {
  const threshold = requiredPushForce(scenario);
  const setting = (Math.floor((threshold + 1e-9) / step) + 1) * step;
  return Number(setting.toFixed(4));
};

export const easierComparisonChoice = (
  challenge: CompareConditionsChallenge,
): 'a' | 'b' | 'same' => {
  const a = requiredPushForce(challenge.scenarios.a);
  const b = requiredPushForce(challenge.scenarios.b);
  if (Math.abs(a - b) < 0.05) return 'same';
  return a < b ? 'a' : 'b';
};

export const maxWorkableAngle = (
  scenario: Pick<RampScenario, 'loadWeight' | 'loadType' | 'frictionLevel' | 'label'>,
  forceBudget: number,
  angleRange: { min: number; max: number },
): number => {
  let answer = angleRange.min;
  for (let angle = angleRange.min; angle <= angleRange.max; angle += 1) {
    if (forceBudget > requiredPushForce({ ...scenario, angle })) answer = angle;
  }
  return answer;
};

const scenario = (
  label: string,
  angle: number,
  loadWeight: number,
  loadType: RampLoadType,
  frictionLevel: RampFrictionLevel,
): RampScenario => ({ label, angle, loadWeight, loadType, frictionLevel });

const designChallenge = (
  id: string,
  title: string,
  loadWeight: number,
  loadType: RampLoadType,
  frictionLevel: RampFrictionLevel,
  answerAngle: number,
  targetHeight: number,
  brief: string,
  hint: string,
  explainOnSolve: string,
): DesignWithBudgetChallenge => {
  const base = scenario('Your design', Math.min(answerAngle + 9, 50), loadWeight, loadType, frictionLevel);
  // A midpoint between adjacent thresholds makes answerAngle the unique steepest
  // whole-degree solution, without hand-authored answer arithmetic.
  const atAnswer = requiredPushForce({ ...base, angle: answerAngle });
  const atNext = requiredPushForce({ ...base, angle: answerAngle + 1 });
  const forceBudget = Number(((atAnswer + atNext) / 2).toFixed(2));
  return {
    id,
    title,
    mode: 'design_with_budget',
    scenario: base,
    forceBudget,
    angleRange: { min: 10, max: 50 },
    targetHeight,
    brief,
    hint,
    explainOnSolve,
  };
};

const CHALLENGE_POOL: RampChallenge[] = [
  ...buildRampInvestigations(),
  // compare_conditions: matched pairs change exactly one causal variable.
  {
    // 'load' changes the weight only. A wheel/box pair cannot be fair here: the force
    // model has no rolling term, so a wheel only differs through frictionLevel and the
    // pair changed two things (RL-C1).
    id: 'compare-light-heavy',
    title: 'Light or Heavy?',
    mode: 'compare_conditions',
    changedVariable: 'load',
    scenarios: {
      a: scenario('Heavy box', 25, 6, 'box', 'medium'),
      b: scenario('Light box', 25, 2, 'box', 'medium'),
    },
    brief: 'Same box, same ramp, same slope. Only the weight is different. Which one needs less push?',
    hint: 'Think about which box is harder to lift.',
    explainOnSolve: 'The lighter box has less gravity pulling it down the ramp and less friction, so it needs less push.',
  },
  {
    id: 'compare-steep-gentle',
    title: 'Steep or Gentle?',
    mode: 'compare_conditions',
    changedVariable: 'angle',
    scenarios: {
      a: scenario('Steep ramp', 42, 5, 'box', 'medium'),
      b: scenario('Gentle ramp', 20, 5, 'box', 'medium'),
    },
    brief: 'Everything is identical except the ramp angle. Which setup needs less push?',
    hint: 'Ask how much gravity points back down each ramp.',
    explainOnSolve: 'On the gentler ramp, a smaller part of gravity pulls the load downhill, so the required push is lower.',
  },
  {
    id: 'compare-rough-smooth',
    title: 'Rough or Smooth?',
    mode: 'compare_conditions',
    changedVariable: 'surface',
    scenarios: {
      a: scenario('Rough surface', 30, 4, 'box', 'high'),
      b: scenario('Smooth surface', 30, 4, 'box', 'low'),
    },
    brief: 'The box, weight, and angle stay fixed. Which surface needs less push?',
    hint: 'Friction pushes against sliding motion.',
    explainOnSolve: 'The smooth surface produces less friction, leaving more of the applied force available to move the box.',
  },
  {
    id: 'compare-angle-reversed',
    title: 'Choose the Easier Route',
    mode: 'compare_conditions',
    changedVariable: 'angle',
    scenarios: {
      a: scenario('Gentle route', 18, 6, 'barrel', 'low'),
      b: scenario('Steep route', 38, 6, 'barrel', 'low'),
    },
    brief: 'The barrel and surface are unchanged. Which route needs less push?',
    hint: 'Compare the slopes, not the drawing labels or positions.',
    explainOnSolve: 'The gentler route reduces the downhill component of gravity, so it needs less input force.',
  },

  // find_threshold: measurement by controlled iteration, never max-the-slider.
  {
    id: 'threshold-wheel-gentle',
    title: 'Find the First Moving Force',
    mode: 'find_threshold',
    scenario: scenario('Light wheel', 18, 3, 'wheel', 'low'),
    forceStep: 0.5,
    brief: 'Find the smallest push setting that makes the wheel climb. Test carefully -- a larger force works, but is not the answer.',
    hint: 'Start low, then narrow the gap between a force that fails and one that works.',
    explainOnSolve: 'You found the threshold: the first slider step where push becomes greater than gravity plus friction.',
  },
  {
    id: 'threshold-box-medium',
    title: 'Measure the Threshold',
    mode: 'find_threshold',
    scenario: scenario('Crate on a ramp', 30, 5, 'box', 'medium'),
    forceStep: 0.5,
    brief: 'Find the least push that starts this crate moving uphill.',
    hint: 'Use failed tests as evidence. Increase by smaller amounts when you get close.',
    explainOnSolve: 'At the threshold, your push just exceeds the two forces opposing motion: downhill gravity and friction.',
  },
  {
    id: 'threshold-barrel-steep',
    title: 'Test a Steeper Ramp',
    mode: 'find_threshold',
    scenario: scenario('Barrel on a steep ramp', 40, 4, 'barrel', 'low'),
    forceStep: 0.5,
    brief: 'Measure the smallest push that will move the barrel up this steeper ramp.',
    hint: 'A steep ramp sends more of gravity down the ramp, even when friction is low.',
    explainOnSolve: 'The steeper angle raised the threshold because more of the barrel\'s weight acted downhill.',
  },
  {
    id: 'threshold-rough-crate',
    title: 'Test a Rough Surface',
    mode: 'find_threshold',
    scenario: scenario('Crate on a rough ramp', 24, 4, 'box', 'high'),
    forceStep: 0.5,
    brief: 'Find the minimum push for this rough-surface setup.',
    hint: 'Both the slope and the rough surface oppose your push.',
    explainOnSolve: 'This threshold includes both downhill gravity and the larger friction force from the rough surface.',
  },

  // design_with_budget: fixed dock height; shallower means a longer ramp.
  designChallenge(
    'design-loading-dock',
    'Loading Dock Limit',
    5,
    'box',
    'medium',
    24,
    3,
    'Build the steepest whole-degree ramp this push budget can handle. The dock height must stay fixed.',
    'If the load cannot climb, make the ramp gentler. If it can, see whether one more degree still works.',
    'You found the boundary design: any steeper would exceed the force budget, while any gentler would use more ramp length than necessary.',
  ),
  designChallenge(
    'design-wheelchair-ramp',
    'Smooth Access Ramp',
    4,
    'wheel',
    'low',
    30,
    3,
    'Use the available push to make the steepest workable ramp to the fixed platform.',
    'Search for the boundary between works and does not work, then choose the steepest working angle.',
    'The design balances two constraints: enough push to climb and no extra ramp length beyond what the budget requires.',
  ),
  designChallenge(
    'design-rough-site',
    'Rough-Site Ramp',
    6,
    'box',
    'high',
    19,
    3.5,
    'The site surface is rough. Find the steepest ramp that still reaches the platform within the force budget.',
    'Roughness uses part of the force budget before the load even fights the slope.',
    'Because friction consumed more of the budget, this design needed a gentler, longer ramp.',
  ),
  designChallenge(
    'design-barrel-route',
    'Barrel Delivery Route',
    5,
    'barrel',
    'low',
    36,
    4,
    'Choose the steepest whole-degree route the crew can use without exceeding its push limit.',
    'Try a working angle, then increase one degree at a time until the next step fails.',
    'The last working angle is the efficient boundary: it reaches the same height with the shortest feasible ramp.',
  ),
];

export const selectRampChallenges = (
  modes: readonly string[],
  count = 4,
  variable?: InvestigationVariable,
): RampChallenge[] => {
  const wanted = new Set(modes);
  const selected = CHALLENGE_POOL.filter((challenge) => wanted.has(challenge.mode)
    && (!variable || !('variable' in challenge) || challenge.variable === variable));
  // Round-robin a blend; taking the first N pool entries starves later modes.
  const buckets = Array.from(wanted).map(mode => selected.filter(ch => ch.mode === mode));
  const result: RampChallenge[] = [];
  for (let i = 0; result.length < count; i += 1) {
    let added = false;
    for (const bucket of buckets) {
      if (bucket[i] && result.length < count) { result.push(bucket[i]); added = true; }
    }
    if (!added) break;
  }
  return result;
};

/** Mixed sessions rotate task identities before repeating any one mode. */
export const selectMixedRampChallenges = (count = 6): RampChallenge[] => {
  const order: RampChallengeMode[] = [
    'compare_conditions',
    'find_threshold',
    'plan_fair_test',
    'design_with_budget',
    'explain_from_trials',
  ];
  const buckets = order.map((mode) => CHALLENGE_POOL.filter((challenge) => challenge.mode === mode));
  const selected: RampChallenge[] = [];
  for (let round = 0; selected.length < count; round += 1) {
    let added = false;
    for (const bucket of buckets) {
      if (round < bucket.length && selected.length < count) {
        selected.push(bucket[round]);
        added = true;
      }
    }
    if (!added) break;
  }
  return selected;
};

export const DEFAULT_RAMP_CHALLENGES = selectRampChallenges(
  ['compare_conditions', 'find_threshold', 'design_with_budget'], 6,
);

function buildRampInvestigations(): RampInvestigationChallenge[] {
  const cases: Array<{ variable: InvestigationVariable; a: RampScenario; b: RampScenario }> = [
    { variable: 'surface', a: scenario('Setup A', 25, 4, 'box', 'low'), b: scenario('Setup B', 25, 4, 'box', 'high') },
    { variable: 'angle', a: scenario('Setup A', 35, 4, 'box', 'medium'), b: scenario('Setup B', 15, 4, 'box', 'medium') },
    { variable: 'mass', a: scenario('Setup A', 25, 2, 'box', 'medium'), b: scenario('Setup B', 25, 6, 'box', 'medium') },
    { variable: 'surface', a: scenario('Setup A', 15, 6, 'box', 'high'), b: scenario('Setup B', 15, 6, 'box', 'low') },
    { variable: 'angle', a: scenario('Setup A', 15, 2, 'box', 'low'), b: scenario('Setup B', 35, 2, 'box', 'low') },
    { variable: 'mass', a: scenario('Setup A', 35, 6, 'box', 'low'), b: scenario('Setup B', 35, 2, 'box', 'low') },
  ];
  const expanded = cases.flatMap(entry => [entry, ...[1, 2].map(variation => {
    const tweak = variation === 1
      ? entry.variable === 'mass' ? { angle: entry.a.angle === 25 ? 35 : 25 } : { loadWeight: entry.a.loadWeight === 4 ? 2 : 4 }
      : entry.variable === 'surface' ? { angle: entry.a.angle === 25 ? 35 : 25 } : { frictionLevel: (entry.a.frictionLevel === 'low' ? 'medium' : 'low') as RampFrictionLevel };
    return { ...entry, a: { ...entry.a, ...tweak }, b: { ...entry.b, ...tweak } };
  })]);
  return (['plan_fair_test', 'explain_from_trials'] as const).flatMap(mode => expanded.map(({ variable, a, b }, i) => ({
    id: `${mode}-${variable}-${i}`, mode, variable,
    title: mode === 'plan_fair_test' ? 'Plan your investigation' : 'What does your evidence show?',
    brief: `Investigate how ${variable === 'mass' ? 'the mass of the box' : variable === 'angle' ? 'the ramp angle' : 'the ramp surface'} affects the push needed to start the box moving uphill.`,
    hint: mode === 'plan_fair_test' ? 'A fair test changes one thing. Compare every setting before committing.' : 'Use both trial records. Tell what changed and compare the measured push.',
    explainOnSolve: 'A controlled comparison connects a change in one condition to the measured result.',
    scenarios: { a, b: mode === 'plan_fair_test' ? { ...a, label: 'Setup B' } : b },
  })));
}
