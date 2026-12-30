/**
 * Lumina Primitive Evaluation System
 *
 * Standardized types for capturing and tracking student performance
 * across all interactive primitives.
 */

import type { ComponentId } from '../types';
import type { ReadingRecord } from '../primitives/visual-primitives/literacy/readingRecord';
import type { ComponentTally } from '../service/componentMastery/contract';
import type { ProblemTry } from '../primitives/visual-primitives/core/agent-canvas/problemTries';

// =============================================================================
// Lesson Context (for curriculum mapping)
// =============================================================================

/**
 * Context from the Lumina lesson manifest, sent with evaluation results so the
 * backend can resolve generic primitives (e.g. compare-contrast) to specific
 * curriculum subskills.
 */
export type IdSource = 'curriculum' | 'planner' | 'diagnostic' | 'free-form';

export interface LessonContext {
  topic?: string;
  gradeLevel?: string;
  componentIntent?: string;
  primitiveType?: string;
  objectiveText?: string;
  /** When the lesson was initiated from a specific curriculum entry, this is the
   *  real subject (e.g. "Reading") so the backend can skip AI curriculum mapping. */
  curriculumSubject?: string;
  /** Provenance of the skill/subskill IDs on this submission.
   *  "curriculum" / "planner" / "diagnostic" = authoritative IDs from the curriculum graph.
   *  "free-form" = no curriculum IDs available — backend should use CurriculumMappingService. */
  idSource?: IdSource;
  /** The activity practises a skill of its own (a play game): the backend credits no curriculum subskill for it. */
  ownSkill?: true;
  /** Scope-matched remediation identity. Diagnosis text never enters submissions. */
  remediationForPrimitiveType?: string;
  remediationForSkillId?: string;
}

// =============================================================================
// Core Evaluation Result
// =============================================================================

/**
 * Universal evaluation result produced by all interactive primitives.
 * This is the primary data structure sent to the backend for tracking.
 */
export interface PrimitiveEvaluationResult<TMetrics extends PrimitiveMetrics = PrimitiveMetrics> {
  // Identity
  primitiveType: ComponentId;
  instanceId: string;
  attemptId: string;
  /** What the child actually played, when the primitive hosts many activities (agent-canvas: the canvas). Shown in
   *  place of the primitive's name and stored on the attempt as `activity_id` / `activity_title`. */
  activityId?: string;
  activityTitle?: string;

  // Timing
  startedAt: string;      // ISO timestamp
  completedAt: string;    // ISO timestamp
  durationMs: number;

  // Outcome
  success: boolean;
  score: number;          // Normalized 0-100
  partialCredit?: number; // For multi-objective tasks (0-100)

  // Primitive-specific metrics
  metrics: TMetrics;

  // Learning context
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;

  // Lesson context for curriculum mapping
  lessonContext?: LessonContext;

  // Eval source tagging (PRD 6.1): "lesson" for lesson-mode evals, "practice" for practice-mode
  source?: 'lesson' | 'practice';

  // Student work artifact (serializable state for replay)
  studentWork?: unknown;

  // Misconception Loop S1 — optional evidence packet a primitive supplies on a
  // failure so the shared distiller can diagnose it. DATA only; primitives never
  // diagnose. Absent = invisible to the loop (Tier C). Populated in Phase 1.
  // See evaluation/diagnosis/types.ts and docs/PRD_MISCONCEPTION_LOOP.md.
  diagnosisEvidence?: import('./diagnosis/types').DiagnosisEvidence;
}

// =============================================================================
// Primitive-Specific Metrics (Discriminated Union)
// =============================================================================

/**
 * Base interface for all primitive metrics.
 * Each primitive type extends this with its specific measurements.
 */
export interface BasePrimitiveMetrics {
  type: string;

  // Evaluation mode for IRT difficulty calibration (e.g., 'subitize', 'plot', 'build').
  // Multi-phase primitives set this to the challenge type; single-mode primitives
  // can omit (defaults to 'default' on the backend).
  evalMode?: string;

  // What this session observed about the small parts under its subskill (a printed word read aloud counts toward
  // its letter-sound pairs), in each kind's own unit. The submit path expands it into `component_evidence`
  // (`service/componentMastery/contract.ts`). Any primitive may set it; none has to.
  componentTallies?: ComponentTally[];

  // AI assistance metadata (optional - only present if AI was enabled)
  aiAssistance?: {
    enabled: boolean;
    hintsUsed: {
      level1: number;
      level2: number;
      level3: number;
    };
    totalInteractions: number;      // Total messages exchanged (hints + questions)
    conversationTurns: number;       // Back-and-forth exchanges
    voiceInteractions: number;       // Voice-only interactions
    timeWithAI: number;              // Total milliseconds interacting with AI
  };
}

// -----------------------------------------------------------------------------
// Engineering Primitives
// -----------------------------------------------------------------------------

export interface TowerStackerMetrics extends BasePrimitiveMetrics {
  type: 'tower-stacker';
  /** The eval mode the session was pinned to, or 'mixed'. */
  challengeType: string;
  totalTowers: number;
  towersBuilt: number;
  accuracy: number;
  attemptsCount: number;
  firstTryCount: number;
}

export interface BridgeBuilderMetrics extends BasePrimitiveMetrics {
  type: 'bridge-builder';

  // Goal achievement
  bridgeConnected: boolean;       // Path exists from left to right anchor
  loadTestPassed: boolean;        // Did the bridge survive the load test

  // Load testing
  loadType: 'car' | 'truck' | 'train' | 'point_load';
  loadWeight: number;             // Applied load (1-100)
  maxStressObserved: number;      // Highest stress on any member (0-100)
  failedMembers: number;          // Number of members that broke

  // Efficiency
  membersUsed: number;            // Total members placed
  membersBudget?: number;         // Budget limit (if applicable)
  budgetEfficiency: number;       // 1 - (membersUsed / budget), or 1 if no budget

  // Structural composition
  beamCount: number;
  cableCount: number;
  supportCount: number;
  jointCount: number;             // Non-anchor joints added

  // Structural analysis
  triangleCount: number;          // Approximation of triangulation (stability indicator)
  averageStress: number;          // Average stress across all members (0-100)
  structuralIntegrity: number;    // 100 - averageStress

  // Final state for replay
  finalJoints: Array<{ id: string; x: number; y: number; isAnchor: boolean }>;
  finalMembers: Array<{ id: string; type: string; startJointId: string; endJointId: string }>;
}

/** Lever Lab open builds (build_balance / build_lift). The sandbox submits nothing. */
export interface LeverLabMetrics extends BasePrimitiveMetrics {
  type: 'lever-lab';
  evalMode: string;
  /** Mean item score: 100 first try, 67 after one miss, 33 after more. */
  accuracy: number;
  challengesTotal: number;
  challengesSolved: number;
  firstTryCorrect: number;
  totalAttempts: number;
  /** Misses by kind (left_down, right_down, same_side, too_weak, same_way). */
  misses: Record<string, number>;
}

export interface PulleySystemMetrics extends BasePrimitiveMetrics {
  type: 'pulley-system';

  // Goal achievement
  targetMechanicalAdvantage: number;
  achievedMechanicalAdvantage: number;
  goalMet: boolean;

  // System configuration
  pulleyCount: number;
  isMovablePulley: boolean;
  ropeConfiguration: string;

  // Efficiency
  idealEffort: number;
  actualEffort: number;
  systemEfficiency: number;
}

export interface GearTrainMetrics extends BasePrimitiveMetrics {
  type: 'gear-train-builder';
  /** The eval mode the session was pinned to, or 'mixed'. */
  challengeType: string;
  totalTrains: number;
  trainsBuilt: number;
  accuracy: number;
  attemptsCount: number;
  firstTryCount: number;
}

export interface RampLabMetrics extends BasePrimitiveMetrics {
  type: 'ramp-lab';

  // Experiment results
  rampAngle: number;
  objectMass: number;
  frictionCoefficient: number;

  // Predictions vs actual
  predictedAcceleration: number;
  actualAcceleration: number;
  predictionAccuracy: number;   // 0-100

  // Concept exploration
  experimentCount: number;
  variablesExplored: string[];  // ['angle', 'mass', 'friction']

  // Focused challenge session
  challengesSolved?: number;
  challengesTotal?: number;
  checksMade?: number;
  firstTryCorrect?: number;
}

export interface ShapeStrengthTesterMetrics extends BasePrimitiveMetrics {
  type: 'shape-strength-tester';

  // Discovery achievement
  shapesTested: number;         // Unique shapes tested
  totalTests: number;           // Total test runs
  triangleDiscovered: boolean;  // Did student discover triangles are strong?
  bracingUsed: boolean;         // Did student add diagonal bracing?

  // Load testing
  maxLoadAchieved: number;      // Highest load achieved across all tests

  // Challenge completion
  targetShapeMet: boolean;      // If target shape specified, was it tested?
  targetLoadMet: boolean;       // If target load specified, was it achieved?

  // Test history for analysis
  testResults: Array<{
    shapeType: string;
    load: number;
    deformation: number;
    survived: boolean;
    withBracing: boolean;
  }>;
}

export interface FoundationBuilderMetrics extends BasePrimitiveMetrics {
  type: 'foundation-builder';

  // Soil and loading
  soilType: string;             // Soil type tested (rock, gravel, sand, clay, mud)
  buildingLoad: number;         // Building weight in kN
  soilCapacity: number;         // Bearing capacity of soil (kN/m²)

  // Foundation design
  footingArea: number;          // Footing area designed (m²)
  pressure: number;             // Calculated pressure (kN/m²)
  foundationType: string;       // Foundation type used (spread, strip, slab, piles)

  // Test results
  foundationPassed: boolean;    // Did foundation support the building?
  settlementAmount: number;     // Settlement observed (0 if passed, >0 if failed)
  safetyFactor: number;         // Ratio of capacity to actual pressure (>1 is good)

  // Design process
  designsAttempted: number;     // Number of designs tested
  successfulDesigns: number;    // Number of designs that passed

  // Challenge completion
  targetHeightMet: boolean;     // If target height specified, was it achieved?
  targetAreaMet: boolean;       // If target area specified, was it achieved?
  efficiency: number;           // How close to optimal area (0 = perfect, higher = less efficient)
}

export interface ExcavatorArmSimulatorMetrics extends BasePrimitiveMetrics {
  type: 'excavator-arm-simulator';

  // Goal achievement
  targetAmount: number;         // Target amount of material to excavate
  excavatedAmount: number;      // Actual amount excavated
  goalMet: boolean;             // Did student meet the excavation goal?

  // Efficiency
  digOperations: number;        // Number of dig operations performed
  dumpOperations: number;       // Number of dump operations performed
  efficiency: number;           // Excavated amount per dig operation

  // Control mastery
  boomAngleRange: number;       // Range of boom angles available
  stickAngleRange: number;      // Range of stick angles available
  bucketAngleRange: number;     // Range of bucket angles available

  // Final state
  finalBoomAngle: number;       // Final boom angle in degrees
  finalStickAngle: number;      // Final stick angle in degrees
  finalBucketAngle: number;     // Final bucket angle in degrees

  // Dig-site job board (engine-judged mission ladder; optional for compat)
  missionsSolved?: number;      // Jobs solved on the dig-site job board
  missionsTotal?: number;       // Total jobs on the board
  pipeStrikes?: number;         // Buried-pipe strikes (precision faults)
  spilledUnits?: number;        // Units dumped outside the truck bed
}

export interface DumpTruckLoaderMetrics extends BasePrimitiveMetrics {
  type: 'dump-truck-loader';

  // Goal achievement
  targetLoads: number;          // Target number of loads to complete
  loadsCompleted: number;       // Actual loads completed
  totalMaterialMoved: number;   // Total material transported
  sourceSize: number;           // Total material available to move
  goalMet: boolean;             // Did student complete the challenge?

  // Capacity management
  truckCapacity: number;        // Maximum weight capacity
  bedVolume: number;            // Maximum volume capacity
  materialType: string;         // Type of material ('dirt', 'gravel', 'sand', 'debris')
  averageLoadSize: number;      // Average material per load

  // Efficiency
  efficiency: number;           // Material moved per operation
  overloadAttempts: number;     // Number of times student tried to overload
  operationCount: number;       // Total loading operations

  // Time
  timeElapsed: number;          // Time taken in seconds

  // Job-board mode: density/capacity jobs the student solved
  jobsSolved?: number;
  jobsTotal?: number;
}

export interface BlueprintCanvasMetrics extends BasePrimitiveMetrics {
  type: 'blueprint-canvas';

  // Drawing information
  viewType: 'plan' | 'elevation' | 'section';
  gridSize: [number, number];

  // Goal achievement
  elementsDrawn: number;
  targetElementCount: number;
  targetMet: boolean;

  // Process metrics
  timeSpent: number;                // Total time spent drawing (ms)
  measurementsAdded: boolean;       // Whether measurements were shown
  gridUsed: boolean;                // Whether snap-to-grid was enabled

  // Quality
  completionScore: number;          // 0-100 based on target achievement
}

export interface ConstructionSequencePlannerMetrics extends BasePrimitiveMetrics {
  type: 'construction-sequence-planner';

  // Overall completion
  allPhasesCompleted: boolean;       // Did student complete all three phases
  finalSuccess: boolean;             // Did they correctly sequence all tasks

  // Phase completion tracking
  explorePhaseCompleted: boolean;    // Phase 1: Identified first task
  practicePhaseCompleted: boolean;   // Phase 2: Ordered initial sequence
  applyPhaseCompleted: boolean;      // Phase 3: Completed full sequence

  // Phase 1: Explore (Identify First Task)
  firstTaskQuestion: string;         // The question asked
  correctFirstTask: string;          // Correct first task
  studentFirstTask: string | null;   // Student's selection
  firstTaskCorrect: boolean;         // Did they identify it correctly
  exploreAttempts: number;           // Number of attempts in explore phase

  // Phase 2: Practice (Order 3-4 tasks with dependencies)
  practiceTasks: number;             // Number of tasks in practice sequence
  practiceSequenceCorrect: boolean;  // Was the practice sequence valid
  dependencyViolations: number;      // Number of dependency errors in practice
  practiceAttempts: number;          // Attempts in practice phase

  // Phase 3: Apply (Full Task Sequencing)
  totalTasks: number;                // Total construction tasks to sequence
  correctlyOrderedTasks: number;     // Tasks in valid positions
  sequenceAccuracy: number;          // 0-100: correctly ordered / total
  totalDependencyViolations: number; // Dependency rules violated
  criticalPathIdentified: boolean;   // For grades 3-5: Did they find critical path

  // Sequencing approach
  usedDependencyArrows: boolean;     // Did they draw dependency connections
  parallelTasksIdentified: number;   // Tasks recognized as parallelizable
  sequentialTasksCorrect: number;    // Sequential dependencies handled correctly

  // Interaction tracking
  totalAttempts: number;             // Total submission attempts
  tasksRearranged: number;           // Number of times tasks were reordered
  animationUsed: boolean;            // Did they run the sequence animation

  // Final sequence for replay
  studentSequence: string[];         // Task IDs in student's final order
  correctSequence: string[];         // Task IDs in a valid correct order
  dependenciesDrawn: Array<{         // Dependencies student identified
    fromTask: string;
    toTask: string;
  }>;

  // Efficiency
  solvedOnFirstTry: boolean;         // Got sequence right first time
  hintsUsed: number;                 // Number of hints requested
}

// -----------------------------------------------------------------------------
// Assessment Primitives (Problem Types)
// -----------------------------------------------------------------------------

export interface MultipleChoiceMetrics extends BasePrimitiveMetrics {
  type: 'multiple-choice';

  isCorrect: boolean;
  selectedOptionId: string;
  correctOptionId: string;
  attemptCount: number;
  timeToFirstAnswer: number;    // ms
  changedAnswer: boolean;
}

export interface FillInBlanksMetrics extends BasePrimitiveMetrics {
  type: 'fill-in-blanks';

  totalBlanks: number;
  correctBlanks: number;
  incorrectBlanks: number;
  accuracy: number;             // correctBlanks / totalBlanks

  // Per-blank details
  blankResults: Array<{
    blankId: string;
    selectedAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
  }>;
}

export interface MatchingActivityMetrics extends BasePrimitiveMetrics {
  type: 'matching-activity';

  totalPairs: number;
  correctPairs: number;
  incorrectPairs: number;
  accuracy: number;

  // Matching details
  matchResults: Array<{
    itemId: string;
    selectedMatchId: string;
    correctMatchId: string;
    isCorrect: boolean;
  }>;
}

export interface SequencingActivityMetrics extends BasePrimitiveMetrics {
  type: 'sequencing-activity';

  totalItems: number;
  correctlyPlaced: number;
  sequenceAccuracy: number;     // Percentage of items in correct position

  studentSequence: string[];    // IDs in student's order
  correctSequence: string[];    // IDs in correct order
}

export interface CategorizationActivityMetrics extends BasePrimitiveMetrics {
  type: 'categorization-activity';

  totalItems: number;
  correctlyCategorized: number;
  accuracy: number;

  categoryResults: Array<{
    categoryId: string;
    categoryName: string;
    itemsPlaced: string[];
    correctItems: string[];
    precision: number;          // Correct in category / Total in category
  }>;
}

export interface TrueFalseMetrics extends BasePrimitiveMetrics {
  type: 'true-false';

  isCorrect: boolean;
  selectedAnswer: boolean;
  correctAnswer: boolean;
  confidence?: number;          // If confidence tracking is enabled
}

/**
 * One PROBLEM of a judged (DI) knowledge-check run — the spoken modality's
 * per-problem submission (qa/di/BACKLOG.md item 23 slice 2). A problem expands
 * into one or more judged items (a sort is one ask per item, a match one per
 * pair); this aggregates that problem's items. There is no `selectedAnswer`
 * shape here on purpose: the child answered OUT LOUD and the tutor judged the
 * audio, so fabricating a tap-shaped answer field would be dishonest data.
 */
export interface KnowledgeCheckJudgedMetrics extends BasePrimitiveMetrics {
  type: 'knowledge-check-judged';

  /** The problem type this submission covers (multiple_choice, sort, …). */
  problemType: string;
  /** The problem's own difficulty tier as generated (easy / medium / hard), for per-problem analysis. */
  difficulty?: 'easy' | 'medium' | 'hard';
  /** Judged item kinds this problem expanded into (choice, sort, blank, …). */
  itemKinds: string[];
  itemsTotal: number;
  itemsSolved: number;
  /** Tutor corrections spent across this problem's items. */
  corrections: number;
  /** Mean per-item score (100 / 67 / 33 / 0 by corrections). */
  accuracy: number;
  /** Items solved with zero corrections — solved ALONE. */
  firstTryCount: number;
}

export interface ShortAnswerMetrics extends BasePrimitiveMetrics {
  type: 'short-answer';

  studentResponse: string;
  wordCount: number;

  // AI evaluation (filled by backend)
  aiScore?: number;
  aiFeedback?: string;
  keyConceptsCovered?: string[];
  misconceptionsIdentified?: string[];
}

export interface ComparisonPanelMetrics extends BasePrimitiveMetrics {
  type: 'comparison-panel';

  // Content exploration
  item1Explored: boolean;           // Did student click on item 1
  item2Explored: boolean;           // Did student click on item 2
  bothItemsExplored: boolean;       // Required to unlock first gate

  // Gate performance
  totalGates: number;               // Number of comprehension gates
  gatesCompleted: number;           // Gates successfully passed
  gateAttempts: number;             // Total attempts across all gates

  // Per-gate results
  gateResults: Array<{
    gateIndex: number;              // 0-based index
    question: string;               // The gate question
    correctAnswer: boolean;         // What the correct answer was
    studentAnswer: boolean;         // What student answered
    isCorrect: boolean;             // Did they get it right
    attemptNumber: number;          // Which attempt for this gate (1-based)
    timeToAnswer: number;           // ms from gate appearance to submission
  }>;

  // Comprehension quality
  firstAttemptSuccessRate: number;  // Percentage of gates passed on first try (0-100)
  overallAccuracy: number;          // Percentage of correct answers (0-100)

  // Content engagement
  timeSpentExploring: number;       // ms spent before first gate attempt
  sectionsRevealed: number;         // How many sections unlocked (max = totalGates + 1)

  /** Under the lesson director: each tap on a "which one?" check (or a yes/no on a statement), in order. */
  frameAnswers?: Array<{ ask: string; answer: string; tapped: string; isCorrect: boolean; attemptNumber: number }>;
}

/** Flashcard deck: the child answers each card before it turns over (PRINCIPLES.md principle 1). */
export interface FlashcardDeckMetrics extends BasePrimitiveMetrics {
  type: 'flashcard-deck';
  totalCards: number;
  /** Cards answered right the first time they were shown. */
  firstTryCorrect: number;
  /** Cards missed the first time; each comes back once at the end of the deck. */
  missedCards: number;
  /** Of the missed cards, how many were right when they came back. */
  rightOnReturn: number;
  /** Every answer, in the order given. */
  answers: Array<{ cardId: string; term: string; chosenId: string; correct: boolean; attempt: number }>;
}

/** Scale spectrum: the child places each item on the bar before its true position shows (PRINCIPLES.md principle 1). */
export interface ScaleSpectrumMetrics extends BasePrimitiveMetrics {
  type: 'scale-spectrum';
  totalItems: number;
  /** Items placed within their tolerance (the item's own, held to 10-20 points of 100). */
  withinTolerance: number;
  /** Mean distance between placed and true position, in points of 100. */
  meanDistance: number;
  /** Every placement, in the order the child made them. */
  placements: Array<{
    itemId: number; title: string; placed: number; truePosition: number;
    distance: number; tolerance: number; within: boolean;
  }>;
}

/** Concept card grid: after opening the cards, the child taps which card each clue belongs to (principle 1). */
export interface ConceptCardGridMetrics extends BasePrimitiveMetrics {
  type: 'concept-card-grid';
  totalCards: number;
  /** Cards the child opened before the round. */
  cardsOpened: number;
  /** Clues asked in the round (one per card that has a usable clue). */
  cluesAsked: number;
  /** Clues answered with the right card. */
  correct: number;
  /** Every tap, in order; `clueFrom` names the part of the card the clue came from. */
  answers: Array<{ cardIndex: number; title: string; chosenIndex: number; correct: boolean; clueFrom: 'definition' | 'curiosity' | 'component' }>;
}

/** Annotated example as a faded worked example: the child picks each hidden last step from the example's own steps. */
export interface AnnotatedExampleMetrics extends BasePrimitiveMetrics {
  type: 'annotated-example';
  totalSteps: number;
  /** Steps hidden until the child picked them (the last one, or the last two from five steps). */
  fadedSteps: number;
  /** Faded steps picked right. */
  correct: number;
  picks: Array<{ stepIndex: number; stepTitle: string; chosenStepIndex: number; correct: boolean }>;
  /** Step questions answered (typed or picked; written by the generator, or built by code from the last move). */
  questions?: number;
  questionsCorrect?: number;
  answers?: Array<{ stepIndex: number; prompt: string; answer: string; expected: string; correct: boolean }>;
}

// --- Profile acts (PRINCIPLES.md principle 1): species profile, machine profile, organism card ---

/** Size it up: the child dragged the thing to the size they thought, before the profile showed its real size. */
export interface SizeGuessRecord {
  /** Which size the profile gives and the child judged. */
  dimension: 'height' | 'length';
  guessMetres: number;
  trueMetres: number;
  /** guess / true: 2 means the child made it twice as big. */
  ratio: number;
  /** Within a factor of `tolerance` either way. */
  withinTolerance: boolean;
  tolerance: number;
  /** `measure`: the profile gave a number and unit; `comparison`: "as tall as a door", read by code. */
  sizeSource: 'measure' | 'comparison';
  /** The profile's own words for the size. */
  sizeText: string;
}

export interface SpeciesProfileMetrics extends BasePrimitiveMetrics, SizeGuessRecord {
  type: 'species-profile';
  commonName: string;
}

export interface MachineProfileMetrics extends BasePrimitiveMetrics, SizeGuessRecord {
  type: 'machine-profile';
  machineName: string;
}

/** Put it home: the child dragged the organism to its home, then its food, each from three, before the card said. */
export interface OrganismCardMetrics extends BasePrimitiveMetrics {
  type: 'organism-card';
  organismName: string;
  questions: number;
  correct: number;
  answers: Array<{ kind: 'home' | 'food'; answerId: string; chosenId: string; correct: boolean; how: 'drag' | 'tap'; fieldText: string }>;
}

export interface FeatureExhibitMetrics extends BasePrimitiveMetrics {
  type: 'feature-exhibit';

  // Overall completion
  allPhasesCompleted: boolean;      // Did student complete all three phases
  finalSuccess: boolean;            // Did they successfully complete Phase 3

  // Phase completion tracking
  explorePhaseCompleted: boolean;   // Phase 1: True/False completed
  practicePhaseCompleted: boolean;  // Phase 2: Evidence matching completed
  applyPhaseCompleted: boolean;     // Phase 3: Synthesis question completed

  // Phase 1: Explore (True/False) performance
  exploreQuestion: string;          // The true/false statement
  exploreCorrectAnswer: boolean;    // Correct answer
  exploreStudentAnswer: boolean | null; // Student's answer
  exploreIsCorrect: boolean;        // Did they get it right
  exploreAttempts: number;          // Number of attempts (should be 1 with no retry)

  // Phase 2: Practice (Evidence Matching) performance
  totalClaims: number;              // Number of claims to match (typically 2-3)
  correctMatches: number;           // Number of correct matches made
  evidenceMatchingAccuracy: number; // 0-100: correctMatches / totalClaims
  matchAttempts: number;            // Number of times they submitted matches

  // Per-claim matching results
  claimMatchResults: Array<{
    claimIndex: number;
    claimText: string;
    correctSectionIndex: number;
    studentSectionIndex: number | null;
    isCorrect: boolean;
  }>;

  // Phase 3: Apply (Multiple Choice Synthesis) performance
  synthesisQuestion: string;        // The synthesis question asked
  synthesisCorrectOptionId: string; // ID of correct answer
  synthesisStudentOptionId: string | null; // Student's selected option
  synthesisIsCorrect: boolean;      // Did they get it right
  synthesisAttempts: number;        // Number of attempts (should be 1)
  timeToAnswerSynthesis: number;    // ms from question display to answer

  // Overall performance metrics
  totalAttempts: number;            // Sum of attempts across all phases
  overallAccuracy: number;          // 0-100: weighted average of phase performance
  comprehensionScore: number;       // 0-100: quality of understanding demonstrated

  // Engagement metrics
  totalTimeSpent: number;           // ms spent on entire exhibit
  sectionsRead: number;             // Number of sections navigated through
  relatedTermsExplored: number;     // Number of related term buttons clicked

  // Reading behavior
  pagesNavigated: number;           // Total page turns in the exhibit
  timePerSection: number[];         // ms spent on each section page

  // Efficiency
  completedWithoutErrors: boolean;  // True if all phases correct on first try
  phaseProgressionSmooth: boolean;  // True if completed phases in order without reset
}

// -----------------------------------------------------------------------------
// Math Visualization Primitives
// -----------------------------------------------------------------------------

export interface BalanceScaleMetrics extends BasePrimitiveMetrics {
  type: 'balance-scale';
  challengeType: 'equality' | 'equality_hard' | 'one_step' | 'one_step_hard' | 'two_step_intro' | 'two_step';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // Challenges scoring 100 (first-try correct)
  hintsViewed: number;            // Challenges where student viewed the answer
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface BaseTenBlocksMetrics extends BasePrimitiveMetrics {
  type: 'base-ten-blocks';

  representationAccuracy: number;    // 0-100, how accurately student built the target
  regroupingCorrect: boolean;        // Whether student successfully regrouped
  regroupCount: number;              // Total regroups performed
  placeValuesUsed: string[];         // Which place value columns were used
  decimalModeUsed: boolean;          // Whether decimal places were involved
  challengesCompleted: number;
  totalChallenges: number;
  attemptsCount: number;
}

export interface FractionCirclesMetrics extends BasePrimitiveMetrics {
  touchFractionAccuracy?: number;
  /** build_equal (open build: an equal fraction, the learner's own cut). */
  buildEqualAccuracy?: number;
  type: 'fraction-circles';
  totalChallenges: number;
  correctCount: number;
  accuracy: number;
  identifyAccuracy: number;
  buildAccuracy: number;
  compareAccuracy: number;
  equivalentAccuracy: number;
  attemptsCount: number;
}

export interface ComparisonBuilderMetrics extends BasePrimitiveMetrics {
  type: 'comparison-builder';
  overallAccuracy: number;
  compareGroupsAccuracy: number;
  compareNumbersAccuracy: number;
  orderAccuracy: number;
  oneMoreOneLessAccuracy: number;
  symbolsCorrect: number;
  symbolsTotal: number;
  attemptsCount: number;
}

export interface NumberLineMetrics extends BasePrimitiveMetrics {
  type: 'number-line';

  targetValue: number;
  placedValue: number;
  error: number;                // Absolute difference
  accuracy: number;             // 0-100 based on proximity

  // Scale understanding
  scaleMin: number;
  scaleMax: number;
  scaleType: 'integer' | 'decimal' | 'fraction';

  // Multi-challenge aggregate metrics
  challengesCompleted?: number;
  totalChallenges?: number;
  averageAccuracy?: number;
  totalAttempts?: number;
  interactionMode?: 'plot' | 'jump' | 'compare' | 'order';
  gradeBand?: 'K-2' | '3-5';
}

export interface DoubleNumberLineMetrics extends BasePrimitiveMetrics {
  type: 'double-number-line';
  challengeType: 'equivalent_ratios' | 'find_missing' | 'unit_rate';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // Challenges scoring 100 (first-try correct)
  hintsViewed: number;            // Challenges where the student opened a hint
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface PercentBarMetrics extends BasePrimitiveMetrics {
  type: 'percent-bar';
  challengeType: 'direct' | 'subtraction' | 'addition' | 'comparison' | 'part_of' | 'whole_of';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // Challenges scoring 100 (first-try correct within tolerance)
  hintsViewed: number;            // Challenges where the student opened a hint
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface FractionBarMetrics extends BasePrimitiveMetrics {
  type: 'fraction-bar';
  challengeType: 'identify' | 'build' | 'larger_denominators' | 'compare' | 'add_subtract' | 'build_equal';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface AreaModelMetrics extends BasePrimitiveMetrics {
  type: 'area-model';

  /** Eval mode pinned for this session (all challenges share one mode). */
  challengeType: 'build_model' | 'find_area' | 'perimeter' | 'multiply' | 'factor';

  // Session-level aggregates (one ChallengeResult per area-model problem)
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;              // Total tries across all challenges
  firstTryCount: number;              // Challenges scoring 100 (perfect first attempt)
  hintsViewed: number;                // Challenges where the student opened a hint
  overallAccuracy: number;            // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface CoordinateGraphMetrics extends BasePrimitiveMetrics {
  type: 'coordinate-graph';
  totalCorrect: number;
  totalChallenges: number;
  challengeTypes: string[];
  averageAttempts: number;
  durationMs: number;
}

// -----------------------------------------------------------------------------
// Exploration Primitives
// -----------------------------------------------------------------------------

export interface FunctionMachineMetrics extends BasePrimitiveMetrics {
  type: 'function-machine';
  challengeType: 'observe' | 'predict' | 'discover_rule' | 'create_rule' | 'make_rule';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // Challenges scoring 100 (first-try correct)
  hintsViewed: number;            // Challenges where the student had multiple attempts
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface PlaceValueChartMetrics extends BasePrimitiveMetrics {
  type: 'place-value-chart';

  /** Eval mode pinned for this session (all challenges share one mode). */
  challengeType: 'identify' | 'build' | 'compare' | 'expanded_form';

  // Session-level aggregates (one ChallengeResult per place-value problem)
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;              // Total tries across all challenges (sum of per-phase attempts per challenge)
  firstTryCount: number;              // Challenges scoring 100 (all three phases first try)
  hintsViewed: number;                // Challenges where the student opened a hint
  overallAccuracy: number;            // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface FactorTreeMetrics extends BasePrimitiveMetrics {
  type: 'factor-tree';

  // Goal achievement
  targetNumber: number;           // The rootValue being factored
  factorizationComplete: boolean; // All leaves are prime
  finalFactorization: string;     // e.g., "2^3 × 3"

  // Correctness
  allFactorsValid: boolean;       // Every split was mathematically correct
  invalidSplitAttempts: number;   // Number of incorrect factor pairs entered

  // Prime factorization understanding
  totalPrimeFactors: number;      // Count of prime leaves (e.g., 4 for 2×2×2×3)
  uniquePrimes: number[];         // Distinct primes found (e.g., [2, 3])
  factorDistribution: Record<number, number>; // e.g., {2: 3, 3: 1} for 2^3 × 3

  // Strategy and approach
  totalSplits: number;            // Number of nodes split
  optimalSplits: number;          // Minimum splits needed
  efficiency: number;             // optimalSplits / totalSplits (1.0 = perfect)
  usedLargestFactorFirst: boolean; // Good strategy indicator

  // Interaction patterns
  hintsUsed: number;              // How many suggested factor pairs clicked
  manualInputs: number;           // How many times typed factors manually
  resetCount: number;             // Times tree was reset

  // Final tree state for replay
  treeDepth: number;              // Maximum depth of the tree
}

export interface BarModelMetrics extends BasePrimitiveMetrics {
  type: 'bar-model';

  // The practiced mode, or mixed for sessions containing distinct tasks.
  evalMode:
    | 'build_one_to_one'
    | 'predict_then_collect'
    | 'read_one_to_one'
    | 'match_to_bar'
    | 'say_what_it_shows'
    | 'compare_two_graphs'
    | 'mixed'
    | 'most_least'
    | 'compare_bars'
    | 'read_scale'
    | 'picture_graph'
    | 'scaled_bar_graph'
    | 'graph_word_problem'
    | 'build_graph'
    | 'make_graph';
  graphStyle: 'bar' | 'scaled_bar' | 'picture';

  // Session aggregates
  totalChallenges: number;
  correctCount: number;            // Challenges resolved correctly
  attemptsCount: number;           // Total attempts across all challenges (incl. wrong tries)
  firstTryCount: number;           // Challenges solved on attempt 1
  hintsViewed: number;             // Number of challenges where the student saw a hint (wrong tries)

  // Aggregate quality
  overallAccuracy: number;         // 0-100 — average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface FastFactMetrics extends BasePrimitiveMetrics {
  type: 'fast-fact';
  subject: string;
  accuracy: number;                   // 0-100
  averageResponseTime: number;        // ms
  fastAnswerCount: number;
  bestStreak: number;
  attemptsCount: number;
  challengesTotal: number;
  challengesCorrect: number;
}

export interface HundredsChartMetrics extends BasePrimitiveMetrics {
  type: 'hundreds-chart';
  totalChallenges: number;
  correctCount: number;
  accuracy: number;
  averageAttempts: number;
}

export interface StrategyPickerMetrics extends BasePrimitiveMetrics {
  type: 'strategy-picker';
  accuracy: number;
  strategiesUsed: string[];
  strategyFlexibility: boolean;
  comparisonCompleted: boolean;
  attemptsCount: number;
}

export interface EquationBuilderMetrics extends BasePrimitiveMetrics {
  type: 'equation-builder';
  totalChallenges: number;
  correctCount: number;
  totalAttempts: number;
  averageAttemptsPerChallenge: number;
  challengeBreakdown: Array<{
    challengeId: string;
    correct: boolean;
    attempts: number;
  }>;
}

export interface ParameterExplorerMetrics extends BasePrimitiveMetrics {
  type: 'parameter-explorer';
  predictionsCorrect: number;
  predictionsTotal: number;
  parametersExplored: string[];
  observationsTriggered: number;
  usedHoldAndVary: boolean;
  explorationTime: number;
}

export interface EquationWorkspaceMetrics extends BasePrimitiveMetrics {
  type: 'equation-workspace';
  stepsCompleted: number;
  stepsRequired: number;
  incorrectOperations: number;
  hintsUsed: number;
  solved: boolean;
  solveTime: number;
}

export interface FunctionSketchMetrics extends BasePrimitiveMetrics {
  type: 'function-sketch';
  challengeType: 'identify-features' | 'classify-shape' | 'sketch-match' | 'compare-functions';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // attempts === 1 && correct
  hintsViewed: number;            // attempts > 1 (saw a wrong-answer hint)
  overallAccuracy: number;        // 0-100, decayed by attempts
  averageAttemptsPerChallenge: number;
}

export interface PracticeProblemMetrics extends BasePrimitiveMetrics {
  type: 'practice-problem';
  /** Final judge verdict — drives success / score. */
  verdict: 'correct' | 'partial' | 'incorrect';
  /** Difficulty band of the problem (mirrors evalMode tier). */
  difficulty?: 'easy' | 'medium' | 'hard';
  /** Number of canvas strokes the student drew before pressing Done. */
  strokeCount: number;
  /** Number of transcribed lines the judge saw. */
  transcribedLineCount: number;
  /** Total canonical steps in the worked solution. */
  canonicalStepCount: number;
  /** Lines the judge classified as 'aligned' with a canonical step. */
  alignedSteps: number;
  /** Lines the judge classified as 'shortcut' (collapsed multiple canonical steps). */
  shortcutSteps: number;
  /** Lines flagged as outright errors. */
  errorSteps: number;
  /** Lines unmatched to any canonical step (extra / digressions). */
  extraSteps: number;
  /** Final answer extracted by the judge from the student's work. */
  finalAnswer: string;
  /** Canonical answer per the worked solution. */
  canonicalAnswer: string;
  /** Number of attempts on this problem (currently always 1). */
  attempts: number;
  /** Wall-clock time from primitive mount to Done. */
  timeOnTaskMs: number;
}

export interface FormulaCardMetrics extends BasePrimitiveMetrics {
  type: 'formula-card';

  // Content exploration
  parametersExplored: number;         // How many parameter cards clicked
  totalParameters: number;
  relationshipsViewed: boolean;       // Scrolled to relationships section
  examplesViewed: boolean;            // Scrolled to examples section

  // Gate performance
  totalGates: number;                 // Number of comprehension gates (2-3)
  gatesCompleted: number;             // Gates successfully passed
  gateAttempts: number;               // Total attempts across all gates

  // Per-gate results
  gateResults: Array<{
    gateIndex: number;                // 0-based index
    question: string;                 // The gate question
    questionType: 'parameter-unit' | 'relationship' | 'application' | 'example';
    correctAnswer: string;            // Correct answer text
    studentAnswer: string;            // Student's answer text
    isCorrect: boolean;               // Did they get it right
    attemptNumber: number;            // Which attempt for this gate (1-based)
    timeToAnswer: number;             // ms from gate appearance to submission
  }>;

  // Comprehension quality
  firstAttemptSuccessRate: number;    // Percentage of gates passed on first try (0-100)
  overallAccuracy: number;            // Percentage of correct answers (0-100)

  // Content engagement
  timeSpentExploring: number;         // ms spent before first gate attempt
  formulaTitle: string;               // For analytics
}

export interface FormulaLabMetrics extends BasePrimitiveMetrics {
  type: 'formula-lab';
  challengeType: 'free-explore' | 'predict-direction' | 'predict-magnitude' | 'construct-formula' | 'transfer-apply';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface ArrayGridMetrics extends BasePrimitiveMetrics {
  type: 'array-grid';
  challengeType: 'build_array' | 'count_array' | 'multiply_array' | 'make_array';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // Challenges scoring 100 (first-try correct)
  hintsViewed: number;            // Challenges where the student saw a hint
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface RatioTableMetrics extends BasePrimitiveMetrics {
  type: 'ratio-table';

  // Overall achievement
  goalMet: boolean;                   // All challenges correct
  overallAccuracy: number;            // 0-100
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;              // Total attempts across all challenges

  // Precision & scaffolding
  averagePrecision: number;           // 0-100, how close answers were on average
  hintsRequested: number;             // Total hints used across all challenges

  // Per-type scores (undefined if no challenges of that type)
  missingValueScore?: number;         // 0-100
  findMultiplierScore?: number;       // 0-100
  buildRatioScore?: number;           // 0-100
  unitRateScore?: number;             // 0-100
}

export interface TapeDiagramMetrics extends BasePrimitiveMetrics {
  type: 'tape-diagram';

  /** Eval mode pinned for this session (all challenges share one mode) */
  challengeType: 'represent' | 'solve_part_whole' | 'solve_comparison' | 'multi_step' | 'two_step_compare';

  // Session-level aggregates (one ChallengeResult per tape-diagram problem)
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;              // Total tries across all challenges
  firstTryCount: number;              // attempts === 1 && correct
  hintsViewed: number;                // Challenges where the hint panel was opened
  overallAccuracy: number;            // 0-100, decayed by attempts (see perChallengeScore in component)
  averageAttemptsPerChallenge: number;
}

// -----------------------------------------------------------------------------
// Visual Annotation Primitives
// -----------------------------------------------------------------------------

export interface ImagePanelMetrics extends BasePrimitiveMetrics {
  type: 'image-panel';

  // Goal achievement
  allAnnotationsPlaced: boolean;       // Did student place all annotations
  finalSuccess: boolean;               // All annotations correctly placed

  // Annotation accuracy
  totalAnnotations: number;
  correctAnnotations: number;
  incorrectAnnotations: number;
  unplacedAnnotations: number;
  annotationAccuracy: number;          // 0-100

  // Per-annotation detailed results
  annotationResults: Array<{
    annotationId: string;
    label: string;
    isKey: boolean;
    expectedRegion?: string;
    studentPosition: { x: number; y: number } | null;
    placementCorrect: boolean;
    proximityScore: number;            // 0-100
  }>;

  // Overall performance
  averageProximityScore: number;

  // LLM evaluation metadata
  llmEvaluationUsed: boolean;
  llmConfidence?: number;
  llmFeedback?: string;
}

// -----------------------------------------------------------------------------
// Media Primitives
// -----------------------------------------------------------------------------

export interface MediaPlayerMetrics extends BasePrimitiveMetrics {
  type: 'media-player';

  // Overall completion
  totalSegments: number;
  segmentsCompleted: number;        // How many segments watched AND answered
  allSegmentsCompleted: boolean;

  // Knowledge check performance
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  knowledgeCheckAccuracy: number;   // 0-100

  // Per-segment detailed results
  segmentResults: Array<{
    segmentIndex: number;
    segmentTitle: string;
    audioPlayed: boolean;           // Did student listen to audio?
    questionAnswered: boolean;
    question: string;
    correctAnswer: string;
    studentAnswer: string | null;
    isCorrect: boolean;
    attempts: number;               // How many tries (1-3)
    maxAttemptsReached: boolean;    // Hit 3 attempts without correct answer
    skippedAfterMaxAttempts: boolean; // Clicked skip after seeing answer
    timeToAnswer?: number;          // ms from segment start to final answer/skip
  }>;

  // Engagement metrics
  totalAttempts: number;            // Sum of all question attempts
  firstAttemptSuccessRate: number;  // % answered correctly on first try
  averageAttemptsPerQuestion: number;

  // Learning quality indicators
  passedWithoutErrors: boolean;     // True if all first-attempt correct
  skippedSegments: number;          // Number of segments skipped after max attempts
}

export interface MarbleRunParkMetrics extends BasePrimitiveMetrics {
  type: 'marble-run-park';
  challengeType: 'make_the_loop';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** Marble runs across the session: how much the learner tested before settling. Recorded, never part of the score. */
  runsCount: number;
}

export interface WaveTankMetrics extends BasePrimitiveMetrics {
  type: 'wave-tank';
  challengeType: 'knock_it_down';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** Waves sent across the session: how much the learner tested before settling. Recorded, never part of the score. */
  wavesCount: number;
}

export interface VolcanoIslandMetrics extends BasePrimitiveMetrics {
  type: 'volcano-island';
  challengeType: 'kitchen_volcano' | 'runny_or_sticky' | 'layers_over_time' | 'save_the_village' | 'cool_the_rock';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** Guesses (made before the eruptions) that matched what the foam did. Recorded, never part of the score. */
  guessesMatched: number;
}

export interface CircuitWorkbenchMetrics extends BasePrimitiveMetrics {
  type: 'circuit-workbench';
  challengeType: 'light_it' | 'find_the_break' | 'conductor_test' | 'magnet_test' | 'magnet_poles' | 'magnet_distance' | 'electromagnet' | 'add_a_switch' | 'build_device' | 'two_bulbs';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** Guesses (made before the battery went in) that matched what lit. Recorded, never part of the score. */
  guessesMatched: number;
}

// -----------------------------------------------------------------------------
// Biology Primitives
// -----------------------------------------------------------------------------

export interface ClassificationSorterMetrics extends BasePrimitiveMetrics {
  type: 'classification-sorter';

  // Classification task
  sortingRule: string;                // The classification principle being applied

  // Overall performance
  totalItems: number;
  totalCorrectFirstAttempt: number;   // Items sorted correctly on first try
  totalCorrect: number;                // Total items sorted correctly (any attempt)
  allCorrect: boolean;

  // Detailed attempt tracking
  attempts: Array<{
    itemId: string;
    placedCategoryId: string;
    correctCategoryId: string;
    isCorrect: boolean;
    attemptNumber: number;
    timeMs: number;                   // Time when placed (ms since start)
  }>;

  // Category-level analysis
  categoryAccuracy: Record<string, number>; // categoryId -> accuracy percentage
}

export interface LifeCycleSequencerMetrics extends BasePrimitiveMetrics {
  type: 'life-cycle-sequencer';

  // Cycle information
  cycleType: 'linear' | 'circular';   // Type of sequence (developmental vs repeating)

  // Overall performance
  totalStages: number;
  totalCorrectFirstAttempt: number;   // Stages placed correctly on first check
  completionTimeMs: number;
  allStagesCorrect: boolean;

  // Detailed attempt tracking
  stageAttempts: Array<{
    stageId: string;
    placedPosition: number;           // Where student placed it (0-indexed)
    correctPosition: number;          // Correct position (0-indexed)
    isCorrect: boolean;
  }>;

  // Learning progression
  attemptsBeforeSuccess: number;      // How many times student checked before getting all correct
}

// -----------------------------------------------------------------------------
// Astronomy Primitives
// -----------------------------------------------------------------------------

export interface ScaleComparatorMetrics extends BasePrimitiveMetrics {
  type: 'scale-comparator';

  // Exploration tracking
  comparisonsViewed: number;      // How many object pairs compared
  objectsExplored: number;        // Number of unique objects viewed
  modesUsed: string[];            // ['comparison', 'scale-model', 'walk']

  // Feature usage
  scaleModelBuilt: boolean;       // Did they use the scale model builder
  walkModeUsed: boolean;          // Did they explore walk-through mode
  referenceObjectsToggled: number; // Number of times reference objects shown/hidden

  // Engagement
  timeSpent: number;              // Total seconds in primitive
  zoomInteractions: number;       // How many times they zoomed in/out
}

export interface DayNightSeasonsMetrics extends BasePrimitiveMetrics {
  type: 'day-night-seasons';

  // Learning focus
  focusMode: 'day-night' | 'seasons' | 'both';

  // Understanding assessment
  questionsAnswered: number;      // Number of questions attempted
  totalQuestions: number;         // Total questions available
  understandingScore: number;     // Percentage score on questions (0-100)

  // Exploration tracking
  locationsExplored: number;      // Number of different latitude locations viewed
  animationsViewed: boolean;      // Did they watch rotation/orbit animations

  // Concept mastery
  conceptsMastered: boolean;      // Did they demonstrate understanding of key concepts
}

export interface MoonPhasesLabMetrics extends BasePrimitiveMetrics {
  type: 'moon-phases-lab';

  // Exploration tracking
  phasesExplored: number;         // Number of unique phases viewed (0-8)
  totalPhases: number;            // Total phases (8)

  // Challenge completion (if applicable)
  challengeCompleted: boolean;    // Did they find the target phase

  // Engagement
  animationWatched: boolean;      // Did they watch the lunar cycle animation
  viewModesUsed: string[];        // Which view modes they used

  // Understanding
  comprehensionScore: number;     // 0-100 based on exploration and challenge
}

export interface RocketBuilderMetrics extends BasePrimitiveMetrics {
  type: 'rocket-builder';

  // Rebuilt 2026-10-16: code-built prediction items (can_it_lift, add_to_lift, on_budget, reach_target).
  challengeType: 'can_it_lift' | 'add_to_lift' | 'on_budget' | 'reach_target';
  itemsTotal: number;             // Items in the session
  itemsCorrect: number;           // Items answered correctly (any try)
  firstTryCorrect: number;        // Items answered correctly on the first try (the scored ones)
  launchAttempts: number;         // Checked answers (attempts) across the session
}

export interface OrbitMechanicsLabMetrics extends BasePrimitiveMetrics {
  type: 'orbit-mechanics-lab';

  // Challenge information
  challengeType: 'pick_speed' | 'orbit_speed' | 'predict_burn' | 'circularize' | 'reach_altitude' | 'rendezvous' | 'change_orbit' | 'reach_orbit' | 'free_exploration';
  challengeCompleted: boolean;    // Did student complete the challenge

  // Attempt tracking
  launchAttempts: number;         // Number of launch attempts
  burnsPerformed: number;         // Total orbital burns performed
  maxBurnsAllowed?: number;       // Maximum burns allowed (if constrained)

  // Final orbital state
  finalOrbitEccentricity: number; // Final orbit shape (0 = circular, <1 = elliptical, >=1 = escape)
  finalOrbitApogee: number;       // Final highest point (km)
  finalOrbitPerigee: number;      // Final lowest point (km)
  achievedStableOrbit: boolean;   // Did they achieve a stable (non-crashing) orbit

  // Rocket physics metrics (connects to RocketBuilder)
  totalMassKg?: number;           // Rocket mass at launch
  totalThrustKN?: number;         // Selected thrust
  thrustToWeightRatio?: number;   // TWR at launch
  propellantUsedKg?: number;      // Fuel consumed

  // Challenge-specific metrics
  targetAltitudeReached?: boolean;  // For reach_altitude challenges
  orbitCircularized?: boolean;      // For circularize challenges (e < 0.1)
  rendezvousAchieved?: boolean;     // For rendezvous challenges
  targetOrbitAchieved?: boolean;    // For change_orbit challenges
  reachedOrbit?: boolean;           // For reach_orbit challenges

  // Efficiency metrics (for advanced grades)
  deltaVUsed?: number;            // Total velocity change used
  optimalDeltaV?: number;         // Theoretical optimal delta-v
  efficiency?: number;            // deltaVUsed / optimalDeltaV (lower is better)
}

export interface MissionPlannerMetrics extends BasePrimitiveMetrics {
  type: 'mission-planner';

  // Rebuilt 2026-10-16: code-built choices at grades 2-5 (the K-1 story submits nothing).
  challengeType: 'farther_closer' | 'pick_window' | 'pack_days' | 'assist_tradeoff';
  itemsTotal: number;             // Items in the session
  itemsCorrect: number;           // Items answered correctly (any try)
  firstTryCorrect: number;        // Items answered correctly on the first try (the scored ones)
  checkedAnswers: number;         // Checked answers (attempts) across the session
}

export interface TelescopeSimulatorMetrics extends BasePrimitiveMetrics {
  type: 'telescope-simulator';

  // Target finding performance
  targetObjectsTotal: number;       // Number of objects student must find
  targetObjectsFound: number;       // Number of targets successfully found
  allTargetsFound: boolean;         // Whether all targets were located

  // Observation logging
  observationsLogged: number;       // Number of journal entries created

  // Focus quality (for manual focus mode)
  focusAccuracy: number;            // Average focus quality 0-100
  focusMode: 'auto' | 'manual';     // Which focus mode was used
  manualFocusAttempts?: number;     // Number of focus adjustments (manual mode)

  // Exploration breadth
  objectsExplored: number;          // Total unique objects clicked/examined
  viewModesUsed: string[];          // View modes used (visible, infrared, radio)
  telescopeTypesUsed: string[];     // Telescope types used (binoculars, small, large, space)
  magnificationRange: [number, number]; // Min and max magnification used

  // Engagement
  timeSpent: number;                // Time spent in ms
  panDistance: number;              // Approximate pixels panned (exploration measure)
}

export interface LightShadowLabMetrics extends BasePrimitiveMetrics {
  type: 'light-shadow-lab';
  challengesCompleted: number;
  challengesCorrect: number;
  totalAttempts: number;
  accuracy: number; // 0-100
  averageAttemptsPerChallenge: number;
}

export interface ConstellationBuilderMetrics extends BasePrimitiveMetrics {
  type: 'constellation-builder';
  totalChallenges: number;
  correctChallenges: number;
  totalAttempts: number;
  accuracy: number;
  averageScore: number;
  durationMs: number;
}

export interface SolarSystemExplorerMetrics extends BasePrimitiveMetrics {
  type: 'solar-system-explorer';
  totalChallenges: number;
  correctChallenges: number;
  totalAttempts: number;
  accuracy: number;
  /** Distinct bodies the student tapped open during the session (research effort). */
  bodiesExplored: number;
  durationMs: number;
}

export interface PlanetaryExplorerMetrics extends BasePrimitiveMetrics {
  type: 'planetary-explorer';
  totalQuestions: number;
  correctAnswers: number;
  accuracy: number;
  planetsExplored: number;
  perPlanetScores: Record<string, number>;
  statsExplored: number;
  durationMs: number;
}

// -----------------------------------------------------------------------------
// Physics Primitives
// -----------------------------------------------------------------------------

export interface MotionDiagramMetrics extends BasePrimitiveMetrics {
  type: 'motion-diagram';

  // Motion identification
  motionType: 'uniform' | 'accelerated' | 'projectile' | 'circular' | 'custom';
  targetMotionType?: 'uniform' | 'accelerated' | 'projectile' | 'circular';
  motionTypeCorrect: boolean;     // If target specified, did student identify correctly?

  // Position markers
  markersPlaced: number;           // Number of position markers placed/analyzed
  markerCount: number;             // Target/expected number of markers

  // Vector analysis
  velocityVectorsShown: number;    // Number of velocity vectors displayed
  accelerationVectorsShown: number; // Number of acceleration vectors displayed
  averageVelocity: number;         // Average velocity magnitude (arbitrary units)
  averageAcceleration: number;     // Average acceleration magnitude (arbitrary units)
  uniformMotion: boolean;          // Is motion uniform (acceleration near zero)?

  // Interactive parameters
  timeInterval: number;            // Time between markers in seconds
  vectorsPlaced: number;           // Number of vectors student placed (evaluation mode)
  vectorsCorrect: boolean;         // If target specified, did student place correct vectors?
}

export interface SoundWaveExplorerMetrics extends BasePrimitiveMetrics {
  type: 'sound-wave-explorer';
  evalMode?: string;
  challengesCompleted: number;
  challengesCorrect: number;
  totalAttempts: number;
  accuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface PushPullArenaMetrics extends BasePrimitiveMetrics {
  type: 'push-pull-arena';
  evalMode?: string;
  challengesCompleted: number;
  challengesCorrect: number;
  totalAttempts: number;
  accuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface RaceTrackLabMetrics extends BasePrimitiveMetrics {
  type: 'race-track-lab';
  evalMode?: string;
  challengesCompleted: number;
  challengesCorrect: number;
  totalAttempts: number;
  accuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface GravityDropTowerMetrics extends BasePrimitiveMetrics {
  type: 'gravity-drop-tower';
  evalMode?: string;
  challengesCompleted: number;
  challengesCorrect: number;
  totalAttempts: number;
  accuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface BuoyancyHarborMetrics extends BasePrimitiveMetrics {
  type: 'buoyancy-harbor';
  challengeType: 'drop_test' | 'find_the_rule' | 'make_it_float' | 'build_boat' | 'cargo_two_designs' | 'salt_water';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** Tests whose guess (made before the drop) matched what the thing did. Session-level prediction practice,
   *  recorded but never part of the score. */
  guessesMatched: number;
  /** Boat tests run in the tank (each launch that sank or was taken out). */
  boatTests?: number;
}

// -----------------------------------------------------------------------------
// Biology Primitives
// -----------------------------------------------------------------------------

export interface HabitatDioramaMetrics extends BasePrimitiveMetrics {
  type: 'habitat-diorama';
  totalChallenges: number;
  correctChallenges: number;
  totalAttempts: number;
  accuracy: number;
  spokenChallenges: number;
  modelChallenges: number;
  durationMs: number;
}

export interface ProcessAnimatorMetrics extends BasePrimitiveMetrics {
  type: 'bio-process-animator';

  // Process identification
  processName: string;
  scale: 'molecular' | 'cellular' | 'organ' | 'organism' | 'ecosystem';

  // Scope
  totalStages: number;
  totalCheckpoints: number;

  // Checkpoint performance
  checkpointResponses: Array<{
    checkpointIndex: number;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    timeMs: number;
  }>;

  // Completion
  completedFullAnimation: boolean;
  replayCount: number;

  // Overall performance
  allCheckpointsCorrect: boolean;
}

export interface CompareContrastMetrics extends BasePrimitiveMetrics {
  type: 'bio-compare-contrast';

  // Mode and scope
  mode: 'side-by-side' | 'venn-interactive';
  totalAttributes: number;

  // Performance (venn-interactive mode only)
  correctPlacements: number;
  accuracy: number;             // 0-100 percentage correct

  // Detailed placements (venn-interactive mode)
  placements: Array<{
    attributeValue: string;
    placedRegion: string;       // 'A-only' | 'B-only' | 'shared' | 'unplaced'
    correctRegion: string;      // 'A-only' | 'B-only' | 'shared'
    isCorrect: boolean;
  }>;
}

export interface MicroscopeViewerMetrics extends BasePrimitiveMetrics {
  type: 'microscope-viewer';

  // Specimen info
  specimenName: string;
  specimenType: string;

  // Exploration
  totalZoomLevels: number;
  zoomLevelsExplored: number;

  // Labeling performance
  totalStructures: number;
  correctlyLabeled: number;
  labelingAttempts: Array<{
    structureId: string;
    studentLabel: string;
    correctLabel: string;
    isCorrect: boolean;
  }>;
  labelAccuracy: number;               // 0-100

  // Observation responses
  observationResponses: Array<{
    zoomLevel: string;
    prompt: string;
    studentResponse: string;
  }>;
  observationsSubmitted: number;
}

export interface AdaptationInvestigatorMetrics extends BasePrimitiveMetrics {
  type: 'adaptation-investigator';

  // Organism and adaptation info
  organism: string;
  adaptationType: 'structural' | 'behavioral' | 'physiological';
  gradeBand: '2-4' | '5-6' | '7-8';

  // Exploration tracking
  panelsExplored: number;             // 0-3: how many panels clicked
  allPanelsExplored: boolean;         // Did they explore trait, environment, and connection

  // What If? scenario performance
  totalWhatIfScenarios: number;
  correctWhatIfResponses: number;
  whatIfAccuracy: number;             // 0-100 percentage

  // Per-scenario results
  whatIfResponses: Array<{
    scenarioIndex: number;
    studentAnswer: boolean | null;    // true = "still useful", false = "not useful"
    correctAnswer: boolean;
    isCorrect: boolean;
  }>;

  // Engagement
  misconceptionViewed: boolean;       // Did they open the misconception section

  // Overall
  allCorrect: boolean;
}

export type CellZone =
  | 'center'
  | 'peripheral'
  | 'near-nucleus'
  | 'membrane-associated'
  | 'large-central'
  | 'scattered';

export type QuantityLevel = 'few' | 'some' | 'many' | 'lots';

export interface CellBuilderMetrics extends BasePrimitiveMetrics {
  type: 'cell-builder';

  // Cell information
  cellType: 'animal' | 'plant' | 'prokaryotic' | 'fungal';
  cellContext: string;            // "muscle cell", "nerve cell", "generic animal cell"
  gradeBand: '4-5' | '6-8';

  // Phase completion
  phase1Completed: boolean;       // Sort phase
  phase2Completed: boolean;       // Place phase
  phase3Completed: boolean;       // Function match phase
  allPhasesCompleted: boolean;

  // Phase 1: Sort (Belongs vs Doesn't Belong)
  totalOrganelles: number;        // Total organelles including distractors
  validOrganelles: number;        // Organelles that belong
  distractorOrganelles: number;   // Organelles that don't belong
  correctlySorted: number;        // Correctly classified (both accepted valid + rejected distractors)
  sortAccuracy: number;           // 0-100
  sortResults: Array<{
    organelleId: string;
    belongsInCell: boolean;       // Ground truth
    studentSaidBelongs: boolean;  // Student's answer
    isCorrect: boolean;
  }>;

  // Phase 2: Place (Zone-Based Placement)
  totalToPlace: number;           // Number of organelles to place
  correctZonePlacements: number;  // Placed in correct zone
  incorrectZonePlacements: number;
  unplacedOrganelles: number;
  zoneAccuracy: number;           // 0-100
  zonePlacements: Array<{
    organelleId: string;
    correctZone: CellZone;
    placedZone: CellZone | null;
    isCorrect: boolean;
  }>;

  // Quantity reasoning (for specialized cells)
  quantityQuestionsTotal: number;
  quantityQuestionsCorrect: number;
  quantityAccuracy: number;       // 0-100
  quantityResults: Array<{
    organelleId: string;
    expectedQuantity: QuantityLevel;
    studentQuantity: QuantityLevel | null;
    isCorrect: boolean;
  }>;

  // Phase 3: Function Matching
  totalFunctionMatches: number;
  correctFunctionMatches: number;
  functionMatchAccuracy: number;  // 0-100
  functionMatchResults: Array<{
    organelleId: string;
    selectedFunctionId: string | null;
    correctFunctionId: string;
    isCorrect: boolean;
  }>;

  // Overall
  allCorrect: boolean;
  accuracy: number;               // 0-100, weighted across phases (sort 30%, place 40%, match 30%)
}

export interface FoodWebBuilderMetrics extends BasePrimitiveMetrics {
  type: 'food-web-builder';
  /** The session's eval mode. On `build_chain` the connection counts below count chains (one per target). */
  challengeType?: 'complete_web' | 'build_chain';
  /** build_chain: chains built right, all attempts, chains right on the first try. */
  chainsBuilt?: number;
  attemptsCount?: number;
  firstTryCount?: number;

  // Web construction performance
  totalConnections: number;         // Number of correct connections in the food web
  correctConnections: number;       // Number of connections student got right
  missingConnections: number;       // Number of correct connections student didn't make
  extraConnections: number;         // Number of incorrect connections student made
  webComplete: boolean;             // Did student build the complete web correctly

  // Accuracy
  accuracy: number;                 // 0-100 percentage of correct connections

  // Connection attempts
  connectionAttempts: Array<{
    fromId: string;
    toId: string;
    isCorrect: boolean;
  }>;

  // Disruption scenario performance (optional - for grades 6-8)
  disruptionPredictions?: Array<{
    removedOrganismId: string;
    studentPredictions: string[];
    matchedExpected: number;
    totalExpected: number;
  }>;
}

// =============================================================================
// Discriminated Union of All Metrics
// =============================================================================

export interface InheritanceLabMetrics extends BasePrimitiveMetrics {
  type: 'inheritance-lab';

  // Cross information
  crossType: 'monohybrid' | 'dihybrid' | 'x-linked';
  inheritancePattern: 'complete-dominance' | 'incomplete-dominance' | 'codominance' | 'x-linked';
  gradeBand: '6-7' | '8';

  // Punnett square performance
  totalCells: number;
  correctCells: number;
  allCellsCorrect: boolean;
  punnettSquareAccuracy: number;  // 0-100

  // Per-cell results
  punnettSquareFilled: Array<{
    row: number;
    col: number;
    studentGenotype: string;
    correctGenotype: string;
    isCorrect: boolean;
  }>;

  // Simulation engagement
  simulationRun: boolean;
  simulationPopulation: number;
}

export interface DnaExplorerMetrics extends BasePrimitiveMetrics {
  type: 'dna-explorer';

  // Mode and configuration
  mode: 'structure' | 'base-pairing' | 'transcription' | 'replication';
  gradeBand: '5-6' | '7-8';
  sequenceLength: number;

  // Base pairing attempts
  basePairingAttempts: Array<{
    position: number;
    givenBase: string;
    studentBase: string;
    correctBase: string;
    isCorrect: boolean;
  }>;

  // Build challenge results
  buildChallengeResults: Array<{
    challengeIndex: number;
    studentAnswer: string;
    correctAnswer: string;
    accuracy: number; // 0-1
  }>;

  // Exploration tracking
  zoomLevelsExplored: string[];

  // Overall performance
  totalChallenges: number;
  correctChallenges: number;
  accuracy: number; // 0-100
}

export interface ProteinFolderMetrics extends BasePrimitiveMetrics {
  type: 'protein-folder';

  // Protein info
  proteinName: string;

  // Folding performance
  totalResidues: number;
  correctPlacements: number;
  foldingAccuracy: number;           // 0-100

  // Per-residue folding results
  foldingPredictions: Array<{
    residueId: number;
    studentPlacement: 'interior' | 'surface';
    correctPlacement: 'interior' | 'surface';
    isCorrect: boolean;
  }>;

  // Mutation challenge performance
  totalMutationChallenges: number;
  mutationPredictions: Array<{
    challengeIndex: number;
    studentPredictedEffect: string;
    accuracyScore: number;           // 0-1
  }>;
  mutationAccuracy: number;          // 0-100

  // Overall
  overallAccuracy: number;           // 0-100 (weighted: 60% folding, 40% mutation)
}

export interface EvolutionTimelineMetrics extends BasePrimitiveMetrics {
  type: 'evolution-timeline';

  // Exploration scope
  totalEvents: number;
  eventsExplored: number;
  totalLineages: number;
  lineagesTraced: number;
  totalExtinctions: number;
  extinctionsExplored: number;
  scaleAnchorsViewed: boolean;

  // Overall engagement
  explorationScore: number;        // 0-100 weighted exploration percentage
  zoomInteractions: number;        // Number of zoom/pan operations
}

export interface EnergyCycleEngineMetrics extends BasePrimitiveMetrics {
  type: 'energy-cycle-engine';

  // Mode and context
  mode: 'photosynthesis' | 'respiration' | 'coupled';
  gradeBand: '5-6' | '7-8';

  // Experiment performance
  totalExperiments: number;
  experimentsCompleted: number;
  experimentsCorrect: number;
  experimentAccuracy: number;           // 0-100

  // Exploration tracking
  couplingPointsExplored: number;       // How many coupling points were visible
  photosynthesisExplored: boolean;      // Did student view photosynthesis tab
  respirationExplored: boolean;         // Did student view respiration tab
  coupledModeUsed: boolean;             // Did student use coupled view

  // Interaction depth
  inputsAdjusted: boolean;              // Did they adjust any sliders
  processDisrupted: boolean;            // Did they break a process via experiment
}

// -----------------------------------------------------------------------------
// Chemistry Primitives
// -----------------------------------------------------------------------------

/** DI judged loop (first chemistry port): per-challenge-type accuracy so the
 *  three eval modes (explore/identify/trend) read separately downstream. */
export interface PeriodicTableMetrics extends BasePrimitiveMetrics {
  type: 'periodic-table';
  challengesCorrect: number;
  challengesTotal: number;
  /** explore — find-the-box taps. */
  findAccuracy: number;
  /** identify — spoken element names. */
  identifyAccuracy: number;
  /** trend — spoken comparisons and valence counts. */
  trendAccuracy: number;
  attemptsCount: number;
}

export interface MatterExplorerMetrics extends BasePrimitiveMetrics {
  type: 'matter-explorer';
  sortingCorrect: number;
  sortingTotal: number;
  propertiesIdentified: number;
  propertiesTotal: number;
  /** `change` mode (port 23 rung 2): reversible-vs-irreversible judgements. */
  changesJudged: number;
  changesTotal: number;
  stateChangePredicted: boolean;
  mysteryMaterialsSolved: number;
  mysteryTotal: number;
  trickyMaterialsExplored: number;
  temperatureSliderUsed: boolean;
  particleViewEngaged: boolean;
  attemptsCount: number;
}

export interface ReactionLabMetrics extends BasePrimitiveMetrics {
  type: 'reaction-lab';
  predictionMade: boolean;
  predictionAccuracy: number;
  observationsRecorded: number;
  observationPromptsTotal: number;
  chemicalVsPhysicalCorrect: number;
  classificationTotal: number;
  signsOfChangeIdentified: number;
  signsTotal: number;
  particleViewEngaged: boolean;
  equationBalanced: boolean;
  conservationUnderstood: boolean;
  experimentsCompleted: number;
  experimentsTotal: number;
  safetyAwarenessShown: boolean;
  attemptsCount: number;
}

/**
 * states-of-matter — JUDGED metrics (DI port, 2026-08-20). The click-era shape
 * carried booleans a multiple-choice tile set (`heatingCurveRead`,
 * `reversibilityUnderstood`) plus a slider-precision number; none of them
 * survives a spoken loop, where every item is one ask with one answer and the
 * tutor's own verdict is the score. One accuracy per eval mode, so the read
 * model lines up with the three betas the catalog declares.
 */
export interface StatesOfMatterMetrics extends BasePrimitiveMetrics {
  type: 'states-of-matter';
  challengesCorrect: number;
  challengesTotal: number;
  /** observe — read the particle view and name the state. */
  observeAccuracy: number;
  /** predict — the state it will reach, or the phase change it goes through. */
  predictAccuracy: number;
  /** compare — melting points across two substances. */
  compareAccuracy: number;
  /** Distinct substances the session put on the bench. */
  substancesExplored: number;
  attemptsCount: number;
}

export interface AtomBuilderMetrics extends BasePrimitiveMetrics {
  type: 'atom-builder';
  elementsBuiltCorrectly: number;
  elementsTotal: number;
  shellsFilledCorrectly: boolean;
  elementIdentifiedFromAtom: number;
  identificationTotal: number;
  ionsCreatedCorrectly: number;
  ionsTotal: number;
  isotopesCreatedCorrectly: number;
  isotopesTotal: number;
  periodicTableConnectionMade: boolean;
  valenceElectronsIdentified: boolean;
  attemptsCount: number;
}

export interface MoleculeConstructorMetrics extends BasePrimitiveMetrics {
  type: 'molecule-constructor';
  moleculesBuiltCorrectly: number;
  moleculesTotal: number;
  bondsFormedCorrectly: number;
  bondsTotal: number;
  formulasWrittenCorrectly: number;
  formulasTotal: number;
  moleculesIdentifiedCorrectly: number;
  identificationsTotal: number;
  valenceRulesFollowed: boolean;
  galleryMoleculesUnlocked: number;
  bondTypesExplored: string[];  // e.g., ['single', 'double', 'triple']
  attemptsCount: number;
}

export interface EquationBalancerMetrics extends BasePrimitiveMetrics {
  type: 'equation-balancer';
  equationsBalanced: number;
  equationsTotal: number;
  atomCountingCorrect: number;
  countingTotal: number;
  averageAttemptsPerEquation: number;
  usedGuidedMode: boolean;
  strategyUsed: string;
  coefficientVsSubscriptConfusion: boolean;
  conservationArticulated: boolean;
  attemptsCount: number;
}

export interface StoichiometryLabMetrics extends BasePrimitiveMetrics {
  type: 'stoichiometry-lab';
  challengesCorrect: number;
  challengesTotal: number;
  convertCorrect: number;
  convertTotal: number;
  limitingReagentCorrect: number;
  limitingReagentTotal: number;
  yieldWithinTolerance: number;
  yieldTotal: number;
  attemptsCount: number;
}

export interface GasLawsSimulatorMetrics extends BasePrimitiveMetrics {
  type: 'gas-laws-simulator';
  challengesCorrect: number;
  challengesTotal: number;
  directionalPredictionCorrect: number;
  directionalPredictionTotal: number;
  calculationWithinTolerance: number;
  calculationTotal: number;
  attemptsCount: number;
}

export interface EnergyOfReactionsMetrics extends BasePrimitiveMetrics {
  type: 'energy-of-reactions';
  classificationCorrect: number;
  classificationTotal: number;
  diagramReadCorrect: number;
  diagramTotal: number;
  activationEnergyUnderstood: boolean;
  catalystEffectExplained: boolean;
  bondEnergyCalculationCorrect: number;
  calculationTotal: number;
  realWorldConnectionMade: boolean;
  attemptsCount: number;
}

export interface MixingAndDissolvingMetrics extends BasePrimitiveMetrics {
  type: 'mixing-and-dissolving';
  dissolveSortCorrect: number;
  sortTotal: number;
  particleExplanationGiven: boolean;
  factorsTestedCorrectly: number;
  factorsTotal: number;
  saturationIdentified: boolean;
  separationMethodCorrect: number;
  separationTotal: number;
  substanceRecovered: boolean;
  concentrationEstimateAccuracy: number;
  attemptsCount: number;
}

export interface PhExplorerMetrics extends BasePrimitiveMetrics {
  type: 'ph-explorer';
  sortingCorrect: number;
  sortingTotal: number;
  pHEstimateAccuracy: number;
  indicatorColorInterpreted: number;
  interpretationsTotal: number;
  neutralizationCompleted: boolean;
  neutralizationPointFound: boolean;
  rainbowCreated: boolean;
  substancesExplored: number;
  attemptsCount: number;
}

export interface SafetyLabMetrics extends BasePrimitiveMetrics {
  type: 'safety-lab';
  ppeSelectedCorrectly: number;
  ppeTotal: number;
  hazardsIdentified: number;
  hazardsTotal: number;
  symbolsMatchedCorrectly: number;
  symbolsTotal: number;
  emergencySequenceCorrect: boolean;
  labDesignSafe: boolean;
  safetyQuizScore: number;
  quizTotal: number;
  responseTime: number;
  attemptsCount: number;
}

// -----------------------------------------------------------------------------
// Literacy Primitives (Wave 3)
// -----------------------------------------------------------------------------

export interface SpellingPatternExplorerMetrics extends BasePrimitiveMetrics {
  type: 'spelling-pattern-explorer';
  patternIdentified: boolean;
  ruleFormulatedCorrectly: boolean;
  wordsSpelledCorrectly: number;
  wordsTotal: number;
  patternType: 'short-vowel' | 'long-vowel' | 'r-controlled' | 'suffix-change' | 'latin-root' | 'silent-letter';
  dictationAccuracy: number;            // 0-100
  attemptsCount: number;
}

export interface GenreExplorerMetrics extends BasePrimitiveMetrics {
  type: 'genre-explorer';
  genresIdentifiedCorrectly: number;
  genresTotal: number;
  featuresCheckedCorrectly: number;
  featuresTotal: number;
  comparisonMade: boolean;
  attemptsCount: number;
}

export interface RevisionWorkshopMetrics extends BasePrimitiveMetrics {
  type: 'revision-workshop';
  revisionSkill: 'add-details' | 'word-choice' | 'combine-sentences' | 'transitions' | 'reorganize' | 'concision';
  revisionsApplied: number;
  revisionTargets: number;
  improvementScore: number;           // 0-100
  beforeAfterCompared: boolean;
  readAloudUsed: boolean;
  attemptsCount: number;
}

export interface StoryPlannerMetrics extends BasePrimitiveMetrics {
  type: 'story-planner';
  elementsPlanned: number;
  elementsRequired: number;
  characterDepth: 'surface' | 'moderate' | 'deep';
  eventCount: number;
  conflictIdentified: boolean;
  resolutionConnectsToConflict: boolean;
  descriptiveLanguageUsed: number;
}

/**
 * Read-aloud fluency, JUDGED (DI port 2026-08-12). Every field below is now
 * evidence about a reading the live tutor actually heard and ruled on.
 *
 * What went, and why it had to: `modelListened` / `studentRecordingMade` /
 * `comparisonUsed` were button presses, `selfAssessmentRating` was a 1-5 tap a
 * beginning reader cannot make honestly about their own accuracy, and
 * `estimatedWPM` was wall-clock duration divided by the passage word count —
 * computed whether or not the child said a word.
 *
 * NO RATE FIELD REPLACES `estimatedWPM` yet. A real words-per-minute needs the
 * DURATION of the learner's voice turn, and the engine currently surfaces only
 * the latency TO it (`responseMs`); the runner's per-item `seconds` spans the
 * tutor's ask as well, so dividing by it would ship a second wrong number in
 * place of the first. Owed, and queued.
 */
export interface ReadAloudStudioMetrics extends BasePrimitiveMetrics {
  type: 'read-aloud-studio';
  /** Which fluency identity the passage practised (the eval mode). */
  fluencyFocus: 'accuracy' | 'expression' | 'dialogue' | 'repair';
  /** Judged lines the run actually contained (post drop-gates). */
  linesTotal: number;
  /** Lines the tutor affirmed. */
  linesRead: number;
  firstTryCount: number;
  /** Every elicitation: one per line plus one per correction. */
  attemptsCount: number;
  accuracy: number;
  /** Mean words per judged line — the pack's structural difficulty axis. */
  meanLineWords: number;
  passageLexileLevel: string;
  /** Which printed words were misread, and word accuracy over cold first reads. */
  reading?: ReadingRecord;
}

export interface PoetryLabMetrics extends BasePrimitiveMetrics {
  type: 'poetry-lab';
  mode: 'rhyme_hunt' | 'analysis' | 'composition';
  roundsTotal?: number;
  roundsFirstTry?: number;
  figurativeLanguageIdentified: number;
  figurativeLanguageTotal: number;
  rhymeSchemeCorrect: boolean;
  syllableCountAccurate: boolean;
  elementsExplored: number;
  poemCompleted: boolean;
  templateType: 'haiku' | 'limerick' | 'acrostic' | 'free-verse' | 'sonnet-intro';
}

export interface InteractiveBookMetrics extends BasePrimitiveMetrics {
  type: 'interactive-book';
  challengeType: 'find-feature' | 'read-focus-word' | 'mixed';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  pagesVisited: number;
  focusWordsExplored: number;
  voiceAnswers: number;
  spokenWords: number;
  /** Neutral judge misses/unclear clips; never counted against accuracy. */
  spokenMisses: number;
}

export interface FigurativeLanguageFinderMetrics extends BasePrimitiveMetrics {
  type: 'figurative-language-finder';
  instancesFound: number;
  instancesTotal: number;
  classificationsCorrect: number;
  classificationsTotal: number;
  literalTranslationAccuracy: number;     // 0-100
  typesEncountered: string[];             // figurative language types in the passage
  falsePositives: number;
  attemptsCount: number;
}

export interface CharacterWebMetrics extends BasePrimitiveMetrics {
  type: 'character-web';
  charactersProfiled: number;
  charactersRequired: number;
  traitsWithEvidence: number;
  traitsTotal: number;
  relationshipsIdentified: number;
  relationshipsTotal: number;
  characterChangeIdentified: boolean;
  analysisDepth: 'surface' | 'moderate' | 'deep';
  attemptsCount: number;
}

export interface TextStructureAnalyzerMetrics extends BasePrimitiveMetrics {
  type: 'text-structure-analyzer';
  structureIdentifiedCorrectly: boolean;
  signalWordsFound: number;
  signalWordsTotal: number;
  templateMappingAccuracy: number;        // 0-100
  structureType: 'cause-effect' | 'compare-contrast' | 'problem-solution' | 'chronological' | 'description';
  attemptsCount: number;
}

export interface OpinionBuilderMetrics extends BasePrimitiveMetrics {
  type: 'opinion-builder';
  framework: 'oreo' | 'cer';
  gradeLevel: string;
  claimPresent: boolean;
  reasonsProvided: number;
  evidenceForEachReason: boolean;
  counterArgumentPresent: boolean;
  linkingWordsUsed: number;
  structureComplete: boolean;
  startersUsed: number;
  startersAvailable: number;
}

// -----------------------------------------------------------------------------
// Literacy Primitives (Wave 2)
// -----------------------------------------------------------------------------

export interface ContextCluesDetectiveMetrics extends BasePrimitiveMetrics {
  type: 'context-clues-detective';

  // Grade context
  gradeLevel: string;

  // Phase accuracy
  clueHighlightedCorrectly: boolean;     // Found a valid clue sentence
  clueTypeIdentified: boolean;           // Correctly classified clue type
  meaningCorrect: boolean;               // Correct meaning provided

  // Clue info
  clueType: 'definition' | 'synonym' | 'antonym' | 'example' | 'inference';

  // Dictionary
  dictionaryComparisonViewed: boolean;

  // Challenge tracking
  attemptsCount: number;
  totalChallenges: number;
  challengesCorrect: number;
}

export interface EvidenceFinderMetrics extends BasePrimitiveMetrics {
  type: 'evidence-finder';

  // Grade context
  gradeLevel: string;

  // Evidence finding accuracy
  correctEvidenceFound: number;          // Correctly highlighted evidence sentences
  evidenceTotal: number;                 // Total evidence sentences in passage
  falseEvidenceSelected: number;         // Non-evidence sentences incorrectly highlighted

  // Strength rating
  evidenceStrengthRatingAccuracy: number;  // 0-100

  // CER framework
  reasoningProvided: boolean;            // Did they write reasoning
  cerFrameworkComplete: boolean;         // All three CER parts filled

  // Attempts
  attemptsCount: number;
}

// DI modality (2026-08-12): the reading is JUDGED, so the metrics record what
// the child produced instead of how often they asked for help. `wordsTapped` /
// `sightWordsIdentified` / `readingTimeSeconds` are gone with the per-word tap
// affordance and the wall-clock phase they measured — a help-usage proxy was
// never a reading measure, and the phase it summarised ended on a button.
export interface DecodableReaderMetrics extends BasePrimitiveMetrics {
  type: 'decodable-reader';

  // Grade + task context
  gradeLevel: string;
  readingMode: 'decode' | 'read_along';

  // Judged oral reading (zero in read_along — the tutor reads the story)
  linesTotal: number;                  // Passage sentences judged, 3-8 words each
  linesRead: number;                   // Read correctly (after corrections)
  meanLineWords: number;               // The set's structural difficulty axis
  /** Which printed words were misread, and word accuracy over first reads (absent in read_along). */
  reading?: ReadingRecord;

  // Judged comprehension
  questionsTotal: number;
  questionsCorrect: number;

  // Run shape
  firstTryCount: number;               // Items affirmed with zero corrections
  attemptsCount: number;               // Elicitations: one per item + one per correction
  accuracy: number;                    // Mean per-item score (100/67/33/0)

  // Pattern tracking
  phonicsPatternsInPassage: string[];  // Array of patterns represented
}

export interface PhonemeExplorerMetrics extends BasePrimitiveMetrics {
  type: 'phoneme-explorer';
  challengesCorrect: number;
  challengesTotal: number;
  accuracy: number;
  attemptsCount: number;
  /** Correct answers landed by voice (spoken CHOICE). */
  voiceAnswerCount?: number;
}

export interface PhonicsBlenderMetrics extends BasePrimitiveMetrics {
  type: 'phonics-blender';

  // Pattern info
  patternType: 'cvc' | 'cvce' | 'blend' | 'digraph' | 'r-controlled' | 'diphthong';
  gradeLevel: string;

  // Word-level tracking
  wordsBlended: number;
  wordsTotal: number;

  // Phoneme accuracy
  phonemeAccuracy: number;             // 0-100
  averageBlendingSpeed: number;        // seconds from first tap to successful blend

  // First-try tracking
  soundsCorrectOnFirstTry: number;
  soundsTotal: number;

  // Attempts
  attemptsCount: number;
}

export interface RhymeStudioMetrics extends BasePrimitiveMetrics {
  type: 'rhyme-studio';
  /** `pair_build` is the open build: two pictures that rhyme, found on a board of eight. */
  challengeMode: 'recognition' | 'identification' | 'production' | 'collection' | 'pair_build';
  challengesCorrect: number;
  challengesTotal: number;
  recognitionAccuracy: number;
  identificationAccuracy: number;
  productionAccuracy: number;
  collectionAccuracy: number;
  rhymeFamiliesPracticed: string[];
  attemptsCount: number;
}

export interface SyllableClapperMetrics extends BasePrimitiveMetrics {
  type: 'syllable-clapper';
  wordsCorrect: number;
  wordsTotal: number;
  clapCountAccuracy: number;
  syllableCountsEncountered: Record<number, number>;
  attemptsCount: number;
  /** Per-ACT accuracy. Absent when the run contained none of that act. */
  blendAccuracy?: number;
  countPartsAccuracy?: number;
  deleteAccuracy?: number;
}

export interface SoundSwapMetrics extends BasePrimitiveMetrics {
  type: 'sound-swap';
  /** `swap_build` is the open build (letter build): change one letter to make any real word. */
  operation: 'addition' | 'deletion' | 'substitution' | 'swap_build';
  challengesCorrect: number;
  challengesTotal: number;
  additionAccuracy: number;
  deletionAccuracy: number;
  substitutionAccuracy: number;
  attemptsCount: number;
}

export interface LetterSpotterMetrics extends BasePrimitiveMetrics {
  type: 'letter-spotter';
  letterGroup: 1 | 2 | 3 | 4;
  challengesCorrect: number;
  challengesTotal: number;
  newLetterAccuracy: number;
  reviewLetterAccuracy: number;
  uppercaseAccuracy: number;
  lowercaseAccuracy: number;
  confusedLetterPairs: string[];
  attemptsCount: number;
}

/** Mode-aware letter practice evidence; geometric thresholds remain provisional. */
export interface LetterWorkshopMetrics extends BasePrimitiveMetrics {
  type: 'letter-workshop';
  challengeType: 'trace' | 'copy' | 'write' | 'mixed';
  assessmentScope?: 'provisional-geometric-tracing' | 'provisional-geometric-formation';
  modeResults?: Array<{ mode: 'trace' | 'copy' | 'write'; total: number; correct: number }>;
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface LetterSoundLinkMetrics extends BasePrimitiveMetrics {
  type: 'letter-sound-link';
  letterGroup: 1 | 2 | 3 | 4;
  challengesCorrect: number;
  challengesTotal: number;
  graphemeToPhonemeAccuracy: number;
  phonemeToGraphemeAccuracy: number;
  vowelSoundAccuracy: number;
  consonantSoundAccuracy: number;
  confusedSoundPairs: string[];
  attemptsCount: number;
}

export interface CvcSpellerMetrics extends BasePrimitiveMetrics {
  type: 'cvc-speller';
  /** Present only when the objective named a vowel; absent means the session
   *  spanned the letter group's vowels (the normal case since 2026-08-10). */
  vowelFocus?: 'short-a' | 'short-e' | 'short-i' | 'short-o' | 'short-u';
  /** `make-word` is the open build (letter build): any real word that fits the ask. */
  taskType: 'fill-vowel' | 'spell-word' | 'word-sort' | 'make-word';
  wordsSpelledCorrectly: number;
  wordsTotal: number;
  vowelAccuracy: number;
  consonantAccuracy: number;
  commonErrors: string[];
  stretchUsed: number;
  attemptsCount: number;
}

export interface PictureVocabularyMetrics extends BasePrimitiveMetrics {
  type: 'picture-vocabulary';
  /** `pair_build` is the open build: two pictures that are opposites or go together, found on a board of eight. */
  challengeType: 'receptive_match' | 'naming' | 'association' | 'opposite' | 'sentence_frame' | 'gradable_scale' | 'pair_build';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface OralSentenceStudioMetrics extends BasePrimitiveMetrics {
  type: 'oral-sentence-studio';
  challengeType: 'describe_scene' | 'guided_writing_rehearsal' | 'use_story_words' | 'ask_question' | 'say_why' | 'two_voices' | 'mixed';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface StoryTalkMetrics extends BasePrimitiveMetrics {
  type: 'story-talk';
  challengeType: 'who_what_where' | 'feeling_check' | 'why_because';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total tries across all challenges
  firstTryCount: number;          // challenges answered correctly on the first tap
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
  /** Challenges answered correctly via the spoken-choice mic (voice-usage signal). */
  voiceAnswerCount?: number;
}

export interface WordFlipMetrics extends BasePrimitiveMetrics {
  type: 'word-flip';
  challengeType: 'plural_s' | 'plural_es' | 'plural_y' | 'irregulars' | 'past_ed' | 'past_irregular' | 'mixed' | 'build_inflect';
  /** Set on the open build (`build_inflect`), where each word is made from base and ending cards and judged. */
  task?: 'build_inflect';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total tries across all challenges
  firstTryCount: number;          // challenges answered correctly on the first try
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface YouAndMeMetrics extends BasePrimitiveMetrics {
  type: 'you-and-me';
  challengeType: 'describe_action' | 'describe_independent_action' | 'mixed';
  modeResults?: Array<{ mode: 'describe_action' | 'describe_independent_action'; total: number; correct: number; accuracy: number }>;
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

/** story-bridge — K comparison across two illustrated read-alouds. */
export interface StoryBridgeMetrics extends BasePrimitiveMetrics {
  type: 'story-bridge';
  challengeType:
    | 'match_character'
    | 'match_setting'
    | 'say_alike'
    | 'say_different'
    | 'venn_place'
    | 'sequence_two'
    | 'main_idea_compare'
    | 'mixed';
  modeResults?: Array<{
    mode: Exclude<StoryBridgeMetrics['challengeType'], 'mixed'>;
    total: number;
    correct: number;
    accuracy: number;
  }>;
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total tries across all challenges
  firstTryCount: number;          // challenges solved with no correction
  hintsViewed: number;            // hear-again taps
  overallAccuracy: number;        // 0-100
  averageAttemptsPerChallenge: number;
}

/** story-ribbon — K connected oral storytelling, judged-loop birth (2026-09-08). */
export interface StoryRibbonMetrics extends BasePrimitiveMetrics {
  type: 'story-ribbon';
  challengeType:
    | 'tell_connected_account'
    | 'tell_present_account'
    | 'tell_future_account'
    | 'tell_past_account'
    | 'story_to_experience'
    | 'listen_retell'
    | 'tell_own'
    | 'mixed';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface WordWorkoutMetrics extends BasePrimitiveMetrics {
  type: 'word-workout';
  mode:
    | 'real-vs-nonsense'
    | 'picture-match'
    | 'word-chains'
    | 'sentence-reading'
    | 'inflected-word'
    | 'compound-word'
    | 'context-discrimination';
  challengesCorrect: number;
  challengesTotal: number;
  realVsNonsenseAccuracy: number;
  pictureMatchAccuracy: number;
  wordChainFluency: number;
  sentenceComprehensionCorrect: boolean;
  /** Reading evidence only; excludes every meaning/context-answer turn. */
  decodingAccuracy: number;
  /** Meaning/context evidence only; excludes every cold-read turn. */
  wordMeaningAccuracy: number;
  inflectedWordAccuracy: number;
  compoundWordAccuracy: number;
  contextDiscriminationAccuracy: number;
  wordsReadIndependently: number;
  wordsTotal: number;
  attemptsCount: number;
}

export interface WordSorterMetrics extends BasePrimitiveMetrics {
  type: 'word-sorter';
  sortingAccuracy: number;
  attemptsCount: number;
  wordsProcessed: number;
}

export interface WordBuilderMetrics extends BasePrimitiveMetrics {
  type: 'word-builder';
  complexityLevel: 'simple_affix' | 'compound_affix' | 'greek_latin' | 'multi_morpheme';
  /** Set on the open build (`build_affix`), where each word is made from cards and judged, not spoken. */
  task?: 'build_affix';
  wordsCompleted: number;
  wordsTotal: number;
  accuracy: number;
  attemptsCount: number;
  firstTryCorrect: number;
}

export interface SentenceAnalyzerMetrics extends BasePrimitiveMetrics {
  type: 'sentence-analyzer';

  // Grade context
  gradeLevel: string;

  // Overall
  totalChallenges: number;
  challengesCorrect: number;

  // Per challenge type accuracy
  posIdentifyCorrect: number;
  roleIdentifyCorrect: number;
  labelAllAccuracy: number;       // 0-100 average accuracy across label_all challenges
  parseStructureCorrect: number;
}

// -----------------------------------------------------------------------------
// Literacy Primitives (Wave 1)
// -----------------------------------------------------------------------------

export interface ParagraphArchitectMetrics extends BasePrimitiveMetrics {
  type: 'paragraph-architect';

  // Structure
  paragraphType: 'informational' | 'narrative' | 'opinion';
  structureComplete: boolean;
  topicSentencePresent: boolean;
  detailSentencesCount: number;
  concludingSentencePresent: boolean;

  // Writing quality
  linkingWordsUsed: number;
  sentenceFramesUsed: number;
  sentenceFramesAvailable: number;

  // Phases
  explorePhaseCompleted: boolean;
  practicePhaseCompleted: boolean;
  applyPhaseCompleted: boolean;
  allPhasesCompleted: boolean;

  // Revision
  revisionsAfterReadBack: number;

  // Accuracy
  accuracy: number;               // 0-100
  attemptsCount: number;
}

export interface SentenceBuilderMetrics extends BasePrimitiveMetrics {
  type: 'sentence-builder';

  // Sentence type and grade
  sentenceType: 'simple' | 'compound' | 'complex' | 'compound-complex';
  gradeLevel: string;

  // Challenge tracking
  totalChallenges: number;
  challengesCompleted: number;

  // Phases
  explorePhaseCompleted: boolean;
  practicePhaseCompleted: boolean;
  applyPhaseCompleted: boolean;

  // Attempts and hints
  totalAttempts: number;
  totalHintsUsed: number;
  averageAttemptsPerChallenge: number;

  // Per-challenge results
  challengeResults: Array<{
    challengeId: string;
    completed: boolean;
    attempts: number;
    hintsUsed: number;
  }>;

  // Accuracy
  accuracy: number;               // 0-100
}

export interface StoryMapMetrics extends BasePrimitiveMetrics {
  type: 'story-map';

  // Structure info
  structureType: 'bme' | 'story-mountain' | 'plot-diagram' | 'heros-journey';
  gradeLevel: string;

  // Phase 1: Identify
  charactersIdentified: number;
  totalCharacters: number;
  charactersCorrect: boolean;
  settingCorrect: boolean;
  identifyPhaseComplete: boolean;

  // Phase 2: Sequence
  totalEvents: number;
  eventsPlaced: number;
  eventsCorrectlyPlaced: number;
  allEventsCorrect: boolean;
  sequencePhaseComplete: boolean;

  // Per-event placement results
  eventPlacementResults: Array<{
    eventId: string;
    placedPosition: string;
    correctPosition: string;
    isCorrect: boolean;
  }>;

  // Phase 3: Analyze (grades 4+)
  conflictTypeCorrect: boolean;
  selectedConflictType?: string;
  correctConflictType?: string;
  analyzePhaseComplete: boolean;

  // Overall
  totalAttempts: number;
  completionTimeMs: number;
  overallAccuracy: number;         // 0-100
}

export interface FlightForcesExplorerMetrics extends BasePrimitiveMetrics {
  type: 'flight-forces-explorer';
  flightStatesExplored: number;
  flightStatesTotal: number;
  aircraftTypesExplored: number;
  stallDiscoveries: number;
  challengesCompleted: number;
  challengesCorrect: number;
  challengesTotal: number;
  attemptsCount: number;
}

// -----------------------------------------------------------------------------
// Math Phase 2 Primitives
// -----------------------------------------------------------------------------

export interface TenFrameMetrics extends BasePrimitiveMetrics {
  type: 'ten-frame';

  // Challenge completion
  challengesCompleted: number;
  challengesTotal: number;

  // Subitize performance
  subitizeAccuracy: number;           // 0-100: correct flash identifications
  subitizeAverageTime: number;        // ms average response time in flash mode

  // Make-ten performance
  makeTenCorrect: number;
  makeTenTotal: number;

  // Strategy indicators
  usedMakeTenStrategy: boolean;       // In addition, did they fill to 10 first
  counterPlacementEfficiency: boolean; // Placed without removing/replacing

  // Exploration
  twoColorDecompositionsExplored: number; // Count of different decompositions tried

  // Attempts
  attemptsCount: number;
}

export interface CountingBoardMetrics extends BasePrimitiveMetrics {
  type: 'counting-board';

  // Counting accuracy
  countingAccuracy: number;         // 0-100: correct final count / total challenges
  oneToOneCorrespondence: boolean;  // Did they tap each object exactly once

  // Subitize performance
  subitizeAccuracy: number;         // 0-100: correct flash identifications
  subitizeSpeed: number;            // ms average response time in flash mode

  // Strategy indicators
  countOnUsed: boolean;             // Counted on from a group instead of starting from 1
  groupingUsed: boolean;            // Organized objects before counting
  cardinalityUnderstood: boolean;   // Stated the total as "how many"

  // Attempts
  attemptsCount: number;
}

export interface MeasureLabMetrics extends BasePrimitiveMetrics {
  type: 'measure-lab';
  /** The measuring task this session practiced. */
  challengeType: 'balance_predict' | 'capacity_predict' | 'pour_count' | 'order_capacity' | 'fill_level';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface MeasurementToolsMetrics extends BasePrimitiveMetrics {
  type: 'measurement-tools';
  challengeType: 'measure' | 'compare' | 'estimate' | 'convert';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges (+ compare attempts in compare mode)
  firstTryCount: number;          // Challenges scoring 100 (first-try correct)
  hintsViewed: number;            // Challenges where the student opened the hint panel
  overallAccuracy: number;        // 0-100, average per-challenge score (60/40 blended with comparison in compare mode)
  averageAttemptsPerChallenge: number;
}

export interface HistogramMetrics extends BasePrimitiveMetrics {
  type: 'histogram';
  challengeType: 'identify_shape' | 'find_modal_bin' | 'read_frequency' | 'estimate_center';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface SlopeTriangleMetrics extends BasePrimitiveMetrics {
  type: 'slope-triangle';
  challengeType: 'identify_slope' | 'calculate' | 'draw_triangle';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // Challenges scoring 100 (first-try correct)
  hintsViewed: number;            // Challenges where the student opened the hint panel
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface PolygonAreaBuilderMetrics extends BasePrimitiveMetrics {
  type: 'polygon-area-builder';
  challengeType: 'decompose' | 'find_area_triangle_parallelogram' | 'find_area_trapezoid' | 'composite_area' | 'coordinate_polygon' | 'build_area' | 'build_perimeter';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface CircleExplorerMetrics extends BasePrimitiveMetrics {
  type: 'circle-explorer';
  challengeType: 'discover_pi' | 'circumference' | 'area' | 'reverse' | 'composite';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface DistributionExplorerMetrics extends BasePrimitiveMetrics {
  type: 'distribution-explorer';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  overallAccuracy: number;
}

export interface AngleWorkshopMetrics extends BasePrimitiveMetrics {
  type: 'angle-workshop';
  challengeType: 'measure' | 'classify_pairs' | 'solve_unknown' | 'solve_algebraic' | 'transversal' | 'make_angle';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface TransformationLabMetrics extends BasePrimitiveMetrics {
  type: 'transformation-lab';
  challengeType: 'apply_translation_reflection' | 'apply_rotation' | 'identify_transformation' | 'compose_sequence' | 'dilation_similarity';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface MatrixDisplayMetrics extends BasePrimitiveMetrics {
  type: 'matrix-display';
  challengeType: 'transpose' | 'add' | 'subtract' | 'multiply' | 'determinant' | 'inverse';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // Challenges scoring 100 (first-try correct)
  hintsViewed: number;            // Challenges where the student opened the steps panel
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface TwoWayTableMetrics extends BasePrimitiveMetrics {
  type: 'two-way-table';
  challengeType:
    | 'joint_probability'
    | 'marginal_distribution'
    | 'conditional_probability'
    | 'independence_test';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // Challenges scoring 100 (first-try correct)
  hintsViewed: number;            // Challenges where the student opened the hint panel
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface SystemsEquationsMetrics extends BasePrimitiveMetrics {
  type: 'systems-equations-visualizer';
  challengeType: 'graph' | 'substitution' | 'elimination';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // Total tries across all challenges
  firstTryCount: number;          // Challenges scoring 100 (first-try correct)
  hintsViewed: number;            // Challenges where the student opened the hint panel
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface LengthLabMetrics extends BasePrimitiveMetrics {
  type: 'length-lab';
  totalChallenges: number;
  correctAnswers: number;
  totalAttempts: number;
  accuracy: number;
  averageTimePerChallenge: number;
}

export interface AnalogClockMetrics extends BasePrimitiveMetrics {
  type: 'analog-clock';
  accuracy: number;
  totalChallenges: number;
  correctAnswers: number;
  averageAttempts: number;
  challengeTypes: string[];
}

export interface ShapeBuilderMetrics extends BasePrimitiveMetrics {
  type: 'shape-builder';
  shapesBuiltCorrectly: number;
  shapesTotal: number;
  propertiesIdentified: number;
  propertiesTotal: number;
  classificationCorrect: number;
  classificationTotal: number;
  compositionsCompleted: number;
  compositionsTotal: number;
  symmetryLinesFound: number;
  symmetryLinesTotal: number;
  hierarchyUnderstood: boolean;
  toolsUsed: string[];
  attemptsCount: number;
}

export interface NumberSequencerMetrics extends BasePrimitiveMetrics {
  type: 'number-sequencer';
  accuracy: number;
  attemptsCount: number;
  sequenceUnderstanding: boolean;
  fillMissingAccuracy?: number;
  beforeAfterAccuracy?: number;
  orderCardsAccuracy?: number;
  countFromAccuracy?: number;
  spotErrorAccuracy?: number;
  decadeFillAccuracy?: number;
}

export interface NumberBondMetrics extends BasePrimitiveMetrics {
  type: 'number-bond';
  accuracy: number;
  decomposePairsFound: number;
  factFamilyComplete: boolean;
  attemptsCount: number;
}

export interface AdditionSubtractionSceneMetrics extends BasePrimitiveMetrics {
  type: 'addition-subtraction-scene';
  overallAccuracy: number;
  equationBuildingAccuracy: number;
  storySolvingAccuracy: number;
  attemptsCount: number;
  operationsUsed: string[];
  storyTypesUsed: string[];
}

export interface OrdinalLineMetrics extends BasePrimitiveMetrics {
  type: 'ordinal-line';
  accuracy: number;
  identifyAccuracy: number;
  matchAccuracy: number;
  relativePositionAccuracy: number;
  storyAccuracy: number;
  buildAccuracy: number;
  attemptsCount: number;
  maxPositionReached: number;
}

export interface SortingStationMetrics extends BasePrimitiveMetrics {
  type: 'sorting-station';
  sortingAccuracy: number;
  categoriesUsed: number;
  attemptsCount: number;
}

export interface ShapeSorterMetrics extends BasePrimitiveMetrics {
  type: 'shape-sorter';
  identifyAccuracy: number;
  countAccuracy: number;
  sortAccuracy: number;
  attemptsCount: number;
}

export interface ThreeDShapeExplorerMetrics extends BasePrimitiveMetrics {
  type: '3d-shape-explorer';
  identificationAccuracy: number;
  propertyKnowledge: boolean;
  realWorldConnections: boolean;
  attemptsCount: number;
}

export interface ShapeTracerMetrics extends BasePrimitiveMetrics {
  type: 'shape-tracer';
  tracingAccuracy: number;
  shapesCompleted: number;
  totalShapes: number;
  attemptsCount: number;
}

export interface NumberTracerMetrics extends BasePrimitiveMetrics {
  type: 'number-tracer';
  tracingAccuracy: number;  // 0-100 overall score
  digitsCompleted: number;
  totalDigits: number;
  attemptsCount: number;
}

export interface MathFactFluencyMetrics extends BasePrimitiveMetrics {
  type: 'math-fact-fluency';
  accuracy: number;
  averageResponseTime: number;   // ms
  fastAnswerCount: number;
  bestStreak: number;
  attemptsCount: number;
  factsWithinTarget: number;
  factsTotal: number;
  /** First-try correct and total, by operation (a mixed set is met on both, not on the average). */
  additionFirstTry?: number;
  additionTotal?: number;
  subtractionFirstTry?: number;
  subtractionTotal?: number;
}

export interface RegroupingWorkbenchMetrics extends BasePrimitiveMetrics {
  type: 'regrouping-workbench';

  // Problem completion
  problemsCompleted: number;
  problemsTotal: number;

  // Regrouping accuracy
  regroupingCorrect: number;       // Each correct carry/borrow step
  regroupingTotal: number;         // Total expected regroup steps

  // Conceptual understanding
  algorithmConnectionMade: boolean; // Linked block action to written algorithm step
  incorrectRegroupAttempts: number; // Count of wrong trades
  /** Correct answers the blocks also reached (bottom number put together / taken away, every needed trade made). */
  modelledCorrect?: number;

  // Mode
  stepByStepUsed: boolean;
  wordProblemContextEngaged: boolean;

  // Timing
  averageTimePerProblem: number;    // ms

  // Attempts
  attemptsCount: number;
}

export interface MultiplicationExplorerMetrics extends BasePrimitiveMetrics {
  type: 'multiplication-explorer';

  // Fact accuracy
  factsCorrect: number;
  factsTotal: number;

  // Representation engagement
  representationsUsed: string[];  // Which of the 5 representations were explored

  // Conceptual exploration
  commutativePropertyExplored: boolean;
  distributiveStrategyUsed: boolean;
  factFamilyCompleted: boolean;   // Connected multiplication and division

  // Fluency
  fluencySpeed: number;           // Average seconds per fact in quiz mode (0 if no fluency challenges)

  // Missing factor
  missingFactorCorrect: number;
  missingFactorTotal: number;

  // Attempts
  attemptsCount: number;
}

export interface SkipCountingRunnerMetrics extends BasePrimitiveMetrics {
  type: 'skip-counting-runner';

  // Landing accuracy (jump mode)
  landingsCorrect: number;
  landingsTotal: number;

  // Prediction accuracy
  predictionsCorrect: number;
  predictionsTotal: number;

  // Exploration breadth
  skipValuesExplored: number[];   // Which skip values were practiced (e.g., [2, 5, 10])

  // Advanced skills
  backwardCountingAttempted: boolean;
  multiplicationConnectionMade: boolean;  // Stated the multiplication fact
  patternIdentified: boolean;             // Noticed digit pattern

  // Streak
  longestCorrectStreak: number;

  // Attempts
  attemptsCount: number;
}

export interface PatternBuilderMetrics extends BasePrimitiveMetrics {
  type: 'pattern-builder';

  // Extension performance
  extensionsCorrect: number;         // Number of extension challenges answered correctly
  extensionsTotal: number;           // Total extension challenges attempted

  // Core identification
  coreIdentifiedCorrectly: boolean;  // Did they find the repeating unit

  // Rule articulation
  ruleArticulated: boolean;          // Could they describe the pattern rule in words

  // Creation
  patternCreated: boolean;           // Did they build an original valid pattern

  // Translation
  translationCorrect: boolean;       // Same structure in different representation

  // Exploration breadth
  patternTypesExplored: number;      // Count: repeating, growing, number

  // Attempts
  attemptsCount: number;
}

export interface AirfoilLabMetrics extends BasePrimitiveMetrics {
  type: 'airfoil-lab';

  // Exploration
  shapesExplored: number;
  variablesManipulated: string[]; // Which of: shape, angle, speed were changed

  // Predictions
  predictionsCorrect: number;
  predictionsTotal: number;

  // Discovery
  comparisonCompleted: boolean;
  stallDiscovered: boolean;

  // Challenge performance
  challengeOptimality: number;    // 0-100, how close to optimal design
  attemptsCount: number;
}

// -----------------------------------------------------------------------------
// Vehicle Comparison Lab
// -----------------------------------------------------------------------------

export interface VehicleComparisonLabMetrics extends BasePrimitiveMetrics {
  type: 'vehicle-comparison-lab';

  // Exploration
  vehiclesCompared: number;        // Count of unique comparison pairs
  metricsExplored: string[];       // Which metrics did they examine

  // Challenge performance
  challengeAnswersCorrect: number;
  challengesTotal: number;
  challengeJustificationProvided: boolean;

  // Engagement
  chartTypesUsed: string[];        // Which visualization modes explored
  surprisingFactsDiscovered: number;
  surprisingFactsTotal: number;
  predictionsMade: number;
  predictionsCorrect: number;
  attemptsCount: number;
}

// -----------------------------------------------------------------------------
// Propulsion Lab
// -----------------------------------------------------------------------------

export interface PropulsionLabMetrics extends BasePrimitiveMetrics {
  type: 'propulsion-lab';
  combinationsExplored: number;
  combinationsTotal: number;
  challengesCompleted: number;
  challengesCorrect: number;
  challengesTotal: number;
  noThrustDiscoveries: number;
  vacuumExperimentDone: boolean;
  attemptsCount: number;
}

// -----------------------------------------------------------------------------
// Hydraulics Lab
// -----------------------------------------------------------------------------

export interface HydraulicsLabMetrics extends BasePrimitiveMetrics {
  type: 'hydraulics-lab';
  zonesExplored: number;
  zonesTotal: number;
  sliderAdjustments: number;
  forceMultiplicationDiscovered: boolean;
  workConservationObserved: boolean;
  maxForceRatio: number;
  challengesCompleted: number;
  challengesCorrect: number;
  challengesTotal: number;
  attemptsCount: number;
  /** Mission-based lab: engineering jobs the student solved (physics-judged). */
  missionsSolved?: number;
  missionsTotal?: number;
}

// -----------------------------------------------------------------------------
// Propulsion Timeline
// -----------------------------------------------------------------------------

export interface PropulsionTimelineMetrics extends BasePrimitiveMetrics {
  type: 'propulsion-timeline';

  // Exploration
  milestonesExplored: number;
  milestonesTotal: number;

  // Sequencing challenges
  sequencingCorrect: number;
  sequencingTotal: number;

  // Innovation chains
  innovationChainsTraced: number;

  // Era & domain coverage
  erasExplored: number;
  erasTotal: number;
  domainsExplored: string[];      // Which of land/sea/air/space

  // Speed records
  speedTrendObserved: boolean;
  attemptsCount: number;
}

export interface PaperAirplaneDesignerMetrics extends BasePrimitiveMetrics {
  type: 'paper-airplane-designer';
  designIterations: number;
  improvementAcrossIterations: boolean;
  variableIsolation: boolean;
  challengesCompleted: number;
  challengesTotal: number;
  bestDistance: number;
  bestHangTime: number;
  bestAccuracy: number;
  templateVariety: number;
  flightLogUsed: boolean;
  attemptsCount: number;
}

export interface EngineExplorerMetrics extends BasePrimitiveMetrics {
  type: 'engine-explorer';
  zonesExplored: number;
  zonesTotal: number;
  fuelAdjustments: number;
  loadExperiments: number;
  challengesCompleted: number;
  challengesCorrect: number;
  challengesTotal: number;
  peakRPMReached: number;
  engineStalledCount: number;
  attemptsCount: number;
}

export interface VehicleDesignStudioMetrics extends BasePrimitiveMetrics {
  type: 'vehicle-design-studio';
  designIterations: number;
  constraintsMet: boolean;
  improvementAcrossIterations: number;
  partsExplored: number;
  partsTotal: number;
  challengesCompleted: number;
  challengesTotal: number;
  variableIsolation: boolean;
  designLogUsed: boolean;
  bestEfficiencyScore: number;
  attemptsCount: number;
}

export interface TransportChallengeMetrics extends BasePrimitiveMetrics {
  type: 'transport-challenge';
  scenariosCompleted: number;
  totalScenarios: number;
  vehicleChoiceAccuracy: number;
  /** Jobs whose right vehicle was the first pick (the trade-off question was retired 2026-10-16). */
  firstTryCount: number;
  attemptsCount: number;
}

export interface AirplaneDioramaMetrics extends BasePrimitiveMetrics {
  type: 'airplane-diorama';
  challengeType: 'find_part' | 'flight_plan';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface EcosystemDioramaMetrics extends BasePrimitiveMetrics {
  type: 'ecosystem-diorama';
  challengeType: 'plant_needs' | 'sun_test' | 'season_behavior' | 'season_from_log' | 'compare_logs' | 'keep_it_cool';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** Tests whose guess (made before the sun moved) matched what the thermometers showed. Session-level: the
   *  prediction practice, recorded but never part of the score. */
  guessesMatched: number;
}

export interface ConstructionSiteDioramaMetrics extends BasePrimitiveMetrics {
  type: 'construction-site-diorama';
  challengeType: 'load_truck';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface BodyWorkshopMetrics extends BasePrimitiveMetrics {
  type: 'body-workshop';
  challengeType: 'deliver_oxygen' | 'fuel_the_body';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** Breaths sent along a path across the session: how much the learner tested. Recorded, never part of the score. */
  breathsCount: number;
}

export interface MachineWorkshopMetrics extends BasePrimitiveMetrics {
  type: 'machine-workshop';
  challengeType: 'spin_to_push';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** Machine runs across the session: how much the learner tested before settling. Recorded, never part of the score. */
  runsCount: number;
}

export interface SkidSteerYardMetrics extends BasePrimitiveMetrics {
  type: 'skid-steer-yard';
  challengeType: 'match_attachment' | 'set_levers';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface WorldGlobeMetrics extends BasePrimitiveMetrics {
  type: 'world-globe';
  challengeType: 'find_place' | 'true_size' | 'place_piece' | 'name_place' | 'mystery_place' | 'fly_in' | 'neighbors';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  /** Places shown on the tour before the first ask. */
  placesMet: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface MapExplorerMetrics extends BasePrimitiveMetrics {
  type: 'map-explorer';
  challengeType: 'find_by_direction' | 'name_direction' | 'build_route' | 'find_on_globe' | 'world_direction';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface TrainYardMetrics extends BasePrimitiveMetrics {
  type: 'train-yard';
  challengeType: 'match_car' | 'enough_cars' | 'enough_pull' | 'build_train';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

// -----------------------------------------------------------------------------
// Creation Primitives
// -----------------------------------------------------------------------------

export interface OpenBuilderMetrics extends BasePrimitiveMetrics {
  type: 'open-builder';
  challengeType: 'build_to_goal';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

// -----------------------------------------------------------------------------
// Core Primitives
// -----------------------------------------------------------------------------

export interface FactFileMetrics extends BasePrimitiveMetrics {
  type: 'fact-file';
  sectionsExplored: number;
  totalSections: number;
  explorationCompleteness: number;
  selfCheckAccuracy: number;
  selfCheckAttempts: number;
  averageTimePerSection: number;
  tabsVisitedOrder: string[];
}

export interface HowItWorksMetrics extends BasePrimitiveMetrics {
  type: 'how-it-works';
  stepsExplored: number;
  totalSteps: number;
  detailsExpanded: number;
  sequenceAccuracy: number;
  identifyAccuracy: number;
  predictAccuracy: number;
  challengeAttempts: number;
  averageTimePerStep: number;
}

export interface TimelineExplorerMetrics extends BasePrimitiveMetrics {
  type: 'timeline-explorer';
  eventsExplored: number;
  totalEvents: number;
  orderingAccuracy: number;
  identifyAccuracy: number;
  causeEffectAccuracy: number;
  challengeAttempts: number;
  averageTimePerEvent: number;
  explorationPattern: string;
}

export interface FoundationExplorerMetrics extends BasePrimitiveMetrics {
  type: 'foundation-explorer';
  totalConcepts: number;
  conceptsMastered: number;
  overallAccuracy: number;   // 0-100, attempts-weighted
  firstTryCount: number;
  totalAttempts: number;
  hintsViewed: number;
  objectiveVerb: string;
}

export interface VocabularyExplorerMetrics extends BasePrimitiveMetrics {
  type: 'vocabulary-explorer';
  termsExplored: number;
  totalTerms: number;
  matchAccuracy: number;
  fillBlankAccuracy: number;
  contextAccuracy: number;
  challengeAttempts: number;
  averageTimePerTerm: number;
  relatedWordClicks: number;
}

export interface DigitalSkillsSimMetrics extends BasePrimitiveMetrics {
  type: 'digital-skills-sim';
  clickAccuracy: number;
  dragAccuracy: number;
  typeAccuracy: number;
  totalAttempts: number;
  averageTimeMs: number;
  challengesCompleted: number;
  totalChallenges: number;
}

export interface CoinCounterMetrics extends BasePrimitiveMetrics {
  type: 'coin-counter';
  accuracy: number;
  totalAttempts: number;
  challengesCompleted: number;
  challengesTotal: number;
}

export interface TimeSequencerMetrics extends BasePrimitiveMetrics {
  type: 'time-sequencer';
  accuracy: number;
  totalAttempts: number;
  challengesCompleted: number;
  challengesTotal: number;
}

export interface SpatialSceneMetrics extends BasePrimitiveMetrics {
  type: 'spatial-scene';
  accuracy: number;
  totalAttempts: number;
  challengesCompleted: number;
  challengesTotal: number;
}

export interface SpatialPathMetrics extends BasePrimitiveMetrics {
  type: 'spatial-path';
  challengeType: 'choose_route';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface AdditionFactStrategiesMetrics extends BasePrimitiveMetrics {
  type: 'addition-fact-strategies';
  challengeType: 'recall';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;              // facts where strategy help appeared (a miss)
  overallAccuracy: number;          // 0-100, mean per-fact score (100 / 50 / 25 by tries)
  averageAttemptsPerChallenge: number;
  // Session-level fluency signals beyond the canonical nine:
  strategy: string;                 // the fact family practised
  averageFirstResponseMs: number;   // silent automaticity signal, never shown to the child
}

export interface DotCardsMetrics extends BasePrimitiveMetrics {
  type: 'dot-cards';
  challengeType: 'quick_total';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;          // 0-100, mean per-card score (100 / 50 / 25 by tries)
  averageAttemptsPerChallenge: number;
}

export interface PictureCardMetrics extends BasePrimitiveMetrics {
  type: 'picture-card';
  challengeType: 'find_thing' | 'find_part' | 'part_job' | 'name_part';
  things: string[];                 // the drawings' ids in the library
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  overallAccuracy: number;          // 0-100, mean per-item score (100 / 50 / 25 by tries)
  averageAttemptsPerChallenge: number;
}

export interface ShapeComposerMetrics extends BasePrimitiveMetrics {
  type: 'shape-composer';
  accuracy: number;
  challengesCorrect: number;
  challengesTotal: number;
  totalPiecesUsed: number;
  totalAttempts: number;
  compositionAccuracy: number;
  spatialReasoningScore: number;
}

export interface NetFolderMetrics extends BasePrimitiveMetrics {
  type: 'net-folder';
  solidsIdentified: number;
  solidsTotal: number;
  facesMatchedCorrectly: number;
  facesTotal: number;
  validNetsIdentified: number;
  netsTotal: number;
  surfaceAreaCorrect: number;
  surfaceAreaTotal: number;
  facesEdgesVerticesCounted: boolean;
  totalAttempts: number;
  accuracy: number;
}

/** Agent canvas: one mode; the program's own goal check judges each canvas. */
export interface AgentCanvasMetrics extends BasePrimitiveMetrics {
  type: 'agent-canvas';
  challengeType: 'canvas';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** Each problem's own difficulty as code computed it from the problem's structure (`canvasPractice.ts`), joined to
   *  `challengeResults` by id. Absent on a canvas whose spec states no demand. */
  problemDifficulty?: Array<{ challengeId: string; band?: 'easy' | 'medium' | 'hard'; score?: number; explain?: true }>;
  /** The run of a long canvas the child played (easy, normal or stretch), when a play day asked for one. */
  set?: 'easy' | 'normal' | 'stretch';
  /** What each problem asked, what it is about, and the child's first answer (`agent-canvas/problemTries.ts`). */
  partTries?: ProblemTry[];
}

/** Practice studio: one mode; each item's surface is the agent's choice (recorded in `surfaces`). */
export interface PracticeStudioMetrics extends BasePrimitiveMetrics {
  type: 'practice-studio';
  challengeType: 'practice';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  /** The answer surfaces the session used, comma-separated. */
  surfaces: string;
}

/** Wonder walk: the canonical 9-field session shape (one stop = one challenge). */
export interface WonderWalkMetrics extends BasePrimitiveMetrics {
  type: 'wonder-walk';
  challengeType: 'which-one' | 'how-many' | 'more-fewer' | 'count-out' | 'add-take' | 'parts' | 'teens' | 'sort-count' | 'count-on'
    | 'rhyme' | 'first-sound' | 'last-sound' | 'middle-sound' | 'syllables' | 'blend' | 'change-sound'
    | 'letter-name' | 'letter-sound' | 'spell-word' | 'word-kinds' | 'one-many' | 'where-is' | 'story-detail' | 'story-order' | 'sentence';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
}

export interface DeepDiveMetrics extends BasePrimitiveMetrics {
  type: 'deep-dive';
  totalBlocks: number;
  evaluableBlocks: number;
  correctAnswers: number;
  totalAttempts: number;
  blockBreakdown: Array<{
    blockId: string;
    correct: boolean;
    attempts: number;
  }>;
}

export interface PassageStudioMetrics extends BasePrimitiveMetrics {
  type: 'passage-studio';
  totalBlocks: number;
  evaluableBlocks: number;
  correctAnswers: number;
  totalAttempts: number;
  layout: 'stack' | 'split_passage' | 'reveal_beat' | 'annotated_passage';
  stimulusKind: 'prose' | 'poem' | 'dialogue' | 'sentence-set';
  blockBreakdown: Array<{
    blockId: string;
    blockType: string;
    correct: boolean;
    attempts: number;
  }>;
}

// Calendar metrics
export interface CalendarExplorerMetrics extends BasePrimitiveMetrics {
  type: 'calendar-explorer';
  questionsCorrect: number;
  questionsTotal: number;
  accuracy: number;
  attemptsCount: number;
}

export interface TimelineBuilderMetrics extends BasePrimitiveMetrics {
  type: 'timeline-builder';
  eventsPlaced: number;
  eventsTotal: number;
  orderCorrect: boolean;
  positionAccuracy: number;
  attemptsCount: number;
}

export interface CompareObjectsMetrics extends BasePrimitiveMetrics {
  type: 'compare-objects';
  accuracy: number;
  attributesTested: string[];
  totalAttempts: number;
  correctCount: number;
  totalChallenges: number;
}

// Direct Instruction (live-judged spoken family)
export interface DiDiceRollMetrics extends BasePrimitiveMetrics {
  type: 'di-dice-roll';
  challengeType: 'count_pips' | 'compare_dice' | 'sum_two_dice';
  challengeTypesTested: Array<'count_pips' | 'compare_dice' | 'sum_two_dice'>;
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  meanResponseMs: number | null;
}

export interface DiLetterSoundsMetrics extends BasePrimitiveMetrics {
  type: 'di-letter-sounds';
  // L1 ladder (all within the benched continuant response class).
  challengeType: 'letter_sound' | 'letter_sound_review' | 'first_sound_in_word';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total spoken attempts across all sounds (corrections + 1 each)
  firstTryCount: number;          // sounds affirmed on the first attempt
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface DiWordReadingMetrics extends BasePrimitiveMetrics {
  type: 'di-word-reading';
  // L1 task identities — all answered by reading one printed word aloud.
  challengeType: 'cvc_reading' | 'read_word' | 'sight_word' | 'word_reading_review';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total spoken attempts across all words (corrections + 1 each)
  firstTryCount: number;          // words read correctly on the first attempt
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface DiMathFactsMetrics extends BasePrimitiveMetrics {
  type: 'di-math-facts';
  // L1 task identities — all answered with a spoken number word.
  challengeType:
    | 'counting_next' | 'answer_fact' | 'fact_review' | 'subtraction_fact'
    | 'name_numeral';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total spoken attempts across all facts (corrections + 1 each)
  firstTryCount: number;          // facts answered correctly on the first attempt
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
  /** Silent fluency signal (no-timer ruling): mean ms from tutor prompt to the
   *  learner's spoken attempt across timed attempts; null when none were timed. */
  meanResponseMs: number | null;
}

export interface DiShapesMetrics extends BasePrimitiveMetrics {
  type: 'di-shapes';
  // L1 task identities (2026-08-07) — naming a drawn 2D shape, the cumulative
  // naming review, real-object naming, and the two attribute-counting skills. On a BLENDED session
  // this is the representative (first item's) identity; the per-item identity
  // lives on each challenge.
  challengeType: 'name_shape' | 'name_real_object' | 'shape_review' | 'count_sides' | 'count_corners' | 'build_shape';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total spoken attempts across all shapes (corrections + 1 each)
  firstTryCount: number;          // shapes named correctly on the first attempt
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
  /** Silent fluency signal (no-timer ruling): mean ms from tutor prompt to the
   *  learner's spoken attempt across timed attempts; null when none were timed. */
  meanResponseMs: number | null;
}

export interface DiSentenceReadingMetrics extends BasePrimitiveMetrics {
  type: 'di-sentence-reading';
  // L1 task identities — all the same response class (a printed 3-8 word
  // sentence read aloud); the mode changes which reading skill is exercised.
  challengeType:
    | 'decodable_sentence'
    | 'read_sentence'
    | 'sentence_review'
    | 'sight_phrase_sentence';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total spoken attempts across all sentences (corrections + 1 each)
  firstTryCount: number;          // sentences read correctly on the first attempt
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
  /** Silent latency signal (no-timer ruling): mean ms from the tutor's prompt
   *  to the learner starting to read, across timed attempts; null when none
   *  were timed. L0 NEVER judges it — the judging contract explicitly refuses
   *  to penalise slowness — but hesitation-to-start is real reading signal a
   *  later pace/fluency mode would need. */
  meanResponseMs: number | null;
  /** Which printed words were misread, and word accuracy over first reads. */
  reading?: ReadingRecord;
  /** Mean sentence length actually read (3-8). Sentence length is this pack's
   *  structural-difficulty axis — the thing /add-structural-difficulty will
   *  modulate — so without it the metrics cannot tell a 4-word set from an
   *  8-word one, and two sessions with identical accuracy are not comparable. */
  meanSentenceWords: number;
}

/**
 * The content-generic pack. Its `challengeType` describes the ACT (recall /
 * decode / enumerate / choose from a stated menu) rather than a subject, because
 * one instance of this primitive can serve any skill whose answer is a short
 * spoken word. IRT evidence therefore lands on the objective's own skill, and
 * the eval mode only says which of the four acts produced it.
 */
export interface DiSpokenPracticeMetrics extends BasePrimitiveMetrics {
  type: 'di-spoken-practice';
  challengeType: 'say_answer' | 'read_aloud' | 'count_and_say' | 'compare_choice' | 'explain_concept'
    | 'article_choice' | 'pronoun_choice' | 'verb_form' | 'verb_tense' | 'joining_word' | 'how_word' | 'who_did' | 'whole_sentence';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total spoken attempts (corrections + 1 each)
  firstTryCount: number;          // items answered correctly on the first attempt
  hintsViewed: number;            // tap-to-hear taps
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

/**
 * The talk-through subtraction pack (the first "DI for Older Learners" pack,
 * brief 2026-09-07). A CHALLENGE here is one judged STEP — a column decision
 * or a column difference — not a whole problem, so `totalChallenges` counts
 * steps and `problemCount` says how many problems they made up. The regroup
 * split is the pack's diagnostic signal: a child who subtracts every column
 * right and regroups every column wrong is the exact profile this pack exists
 * to find.
 */
export interface DiWorkedProcedureMetrics extends BasePrimitiveMetrics {
  type: 'di-worked-procedure';
  challengeType: 'subtract_no_regroup' | 'subtract_regroup';
  totalChallenges: number;        // judged steps
  problemCount: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;            // hear-the-problem taps
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  regroupStepsTotal: number;
  regroupStepsCorrect: number;
  /** Silent per-step response time; no timer is ever shown. */
  meanResponseMs: number | null;
}

/**
 * The word-problem setup pack (the third "DI for Older Learners" pack, brief
 * 2026-09-07 concept 4, and the family's first hands+voice math pack). A
 * CHALLENGE is one judged STEP — the big number placed by hand, the family said
 * aloud, the operation, the answer — and `problemCount` says how many stories
 * they made up. The big-number and family splits are the pack's diagnostic
 * signal: a child who works every answer right and places the big number by
 * size every time is the exact profile this pack exists to find.
 */
export interface DiWordProblemSetupMetrics extends BasePrimitiveMetrics {
  type: 'di-word-problem-setup';
  challengeType: 'find_big_number' | 'build_family' | 'classify_and_build';
  totalChallenges: number;        // judged steps
  problemCount: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;            // hear-the-story taps
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  bigNumberStepsTotal: number;
  bigNumberStepsCorrect: number;
  familyStepsTotal: number;
  familyStepsCorrect: number;
  /** Silent per-step response time; no timer is ever shown. */
  meanResponseMs: number | null;
}

/**
 * The rule-and-case deduction pack (the second "DI for Older Learners" pack,
 * brief 2026-09-07 concept 3). A CHALLENGE is one judged CASE — a conclusion,
 * a rule-out, or a can't-tell — and `ruleCount` says how many rules they were
 * drawn from. The cannot_tell split is the pack's diagnostic signal: a child
 * who concludes and denies every case right and affirms the consequent every
 * time is the exact profile this pack exists to find.
 */
export interface DiDeductionMetrics extends BasePrimitiveMetrics {
  type: 'di-deduction';
  challengeType: 'conclude' | 'deny' | 'cannot_tell';
  totalChallenges: number;        // judged cases
  ruleCount: number;
  correctCount: number;
  attemptsCount: number;
  firstTryCount: number;
  hintsViewed: number;            // hear-the-rule taps
  overallAccuracy: number;
  averageAttemptsPerChallenge: number;
  cannotTellTotal: number;
  cannotTellCorrect: number;
  /** Silent per-case response time; no timer is ever shown. */
  meanResponseMs: number | null;
}

// -----------------------------------------------------------------------------
// History Primitives
// -----------------------------------------------------------------------------

export interface CauseEffectChainMetrics extends BasePrimitiveMetrics {
  type: 'cause-effect-chain';
  /**
   * Session task identity — the PRD's three phases, or 'mixed' when one session
   * spans several rungs. The per-challenge breakdown rides `phaseResults`, not
   * this field.
   */
  challengeType: 'identify_cause' | 'build_chain' | 'root_vs_proximate' | 'mixed';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total tries across all challenges
  firstTryCount: number;          // challenges scoring 100 (first-try correct)
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export interface EraExplorerMetrics extends BasePrimitiveMetrics {
  type: 'era-explorer';
  /**
   * Session task identity. 'mixed' when one session spans several rungs of the
   * ladder — per-challenge breakdown rides `phaseResults`, not this field.
   */
  challengeType: 'lens_id' | 'era_sort' | 'era_compare' | 'cause_of_change' | 'mixed';
  totalChallenges: number;
  correctCount: number;
  attemptsCount: number;          // total tries across all challenges
  firstTryCount: number;          // challenges scoring 100 (first-try correct)
  hintsViewed: number;
  overallAccuracy: number;        // 0-100, average per-challenge score
  averageAttemptsPerChallenge: number;
}

export type PrimitiveMetrics =
  // Engineering
  | TowerStackerMetrics
  | BridgeBuilderMetrics
  | FlightForcesExplorerMetrics
  | AirfoilLabMetrics
  | VehicleComparisonLabMetrics
  | PropulsionLabMetrics
  | HydraulicsLabMetrics
  | PropulsionTimelineMetrics
  | LeverLabMetrics
  | PulleySystemMetrics
  | GearTrainMetrics
  | RampLabMetrics
  | ShapeStrengthTesterMetrics
  | FoundationBuilderMetrics
  | ExcavatorArmSimulatorMetrics
  | DumpTruckLoaderMetrics
  | ConstructionSequencePlannerMetrics
  | BlueprintCanvasMetrics
  | PaperAirplaneDesignerMetrics
  | EngineExplorerMetrics
  | VehicleDesignStudioMetrics
  | TransportChallengeMetrics
  | TrainYardMetrics
  | AirplaneDioramaMetrics
  | ConstructionSiteDioramaMetrics
  | SkidSteerYardMetrics
  | MachineWorkshopMetrics
  | BodyWorkshopMetrics
  | WorldGlobeMetrics
  | MapExplorerMetrics
  | EcosystemDioramaMetrics
  // Creation
  | OpenBuilderMetrics
  // Assessment
  | MultipleChoiceMetrics
  | FillInBlanksMetrics
  | MatchingActivityMetrics
  | SequencingActivityMetrics
  | CategorizationActivityMetrics
  | TrueFalseMetrics
  | KnowledgeCheckJudgedMetrics
  | ShortAnswerMetrics
  | ComparisonPanelMetrics
  | FeatureExhibitMetrics
  | FlashcardDeckMetrics
  | ScaleSpectrumMetrics
  | ConceptCardGridMetrics
  | AnnotatedExampleMetrics
  | SpeciesProfileMetrics
  | MachineProfileMetrics
  | OrganismCardMetrics

  // Math
  | BalanceScaleMetrics
  | BaseTenBlocksMetrics
  | FractionCirclesMetrics
  | ComparisonBuilderMetrics
  | FractionBarMetrics
  | AreaModelMetrics
  | NumberLineMetrics
  | DoubleNumberLineMetrics
  | PercentBarMetrics
  | CoordinateGraphMetrics
  | PlaceValueChartMetrics
  | FactorTreeMetrics
  | BarModelMetrics
  | FormulaCardMetrics
  | FormulaLabMetrics
  | ArrayGridMetrics
  | RatioTableMetrics
  | TapeDiagramMetrics
  // Math Phase 2
  | TenFrameMetrics
  | CountingBoardMetrics
  | PatternBuilderMetrics
  | SkipCountingRunnerMetrics
  | RegroupingWorkbenchMetrics
  | MultiplicationExplorerMetrics
  | MeasureLabMetrics
  | MeasurementToolsMetrics
  | HistogramMetrics
  | MatrixDisplayMetrics
  | TwoWayTableMetrics
  | SlopeTriangleMetrics
  | PolygonAreaBuilderMetrics
  | CircleExplorerMetrics
  | DistributionExplorerMetrics
  | AngleWorkshopMetrics
  | TransformationLabMetrics
  | SystemsEquationsMetrics
  | LengthLabMetrics
  | ShapeBuilderMetrics
  | NumberSequencerMetrics
  | NumberBondMetrics
  | AdditionSubtractionSceneMetrics
  | OrdinalLineMetrics
  | SortingStationMetrics
  | ShapeSorterMetrics
  | ThreeDShapeExplorerMetrics
  | ShapeTracerMetrics
  | NumberTracerMetrics
  | MathFactFluencyMetrics
  | FastFactMetrics
  | StrategyPickerMetrics
  | EquationBuilderMetrics
  | ParameterExplorerMetrics
  | EquationWorkspaceMetrics
  | FunctionSketchMetrics
  | PracticeProblemMetrics
  | HundredsChartMetrics
  | AnalogClockMetrics
  // Exploration
  | FunctionMachineMetrics
  // Visual Annotation
  | ImagePanelMetrics
  // Media
  | MediaPlayerMetrics
  // Biology
  | HabitatDioramaMetrics
  | ClassificationSorterMetrics
  | LifeCycleSequencerMetrics
  | CompareContrastMetrics
  | ProcessAnimatorMetrics
  | MicroscopeViewerMetrics
  | FoodWebBuilderMetrics
  | AdaptationInvestigatorMetrics
  | CellBuilderMetrics
  | InheritanceLabMetrics
  | DnaExplorerMetrics
  | ProteinFolderMetrics
  | EnergyCycleEngineMetrics
  | EvolutionTimelineMetrics
  // Astronomy
  | ScaleComparatorMetrics
  | DayNightSeasonsMetrics
  | MoonPhasesLabMetrics
  | RocketBuilderMetrics
  | OrbitMechanicsLabMetrics
  | MissionPlannerMetrics
  | TelescopeSimulatorMetrics
  | LightShadowLabMetrics
  | ConstellationBuilderMetrics
  | SolarSystemExplorerMetrics
  | PlanetaryExplorerMetrics
  // Physics
  | MotionDiagramMetrics
  | SoundWaveExplorerMetrics
  | PushPullArenaMetrics
  | RaceTrackLabMetrics
  | GravityDropTowerMetrics
  | BuoyancyHarborMetrics
  | CircuitWorkbenchMetrics
  | VolcanoIslandMetrics
  | MarbleRunParkMetrics
  | WaveTankMetrics
  // Chemistry
  | PeriodicTableMetrics
  | MatterExplorerMetrics
  | ReactionLabMetrics
  | StatesOfMatterMetrics
  | AtomBuilderMetrics
  | MoleculeConstructorMetrics
  | EquationBalancerMetrics
  | StoichiometryLabMetrics
  | GasLawsSimulatorMetrics
  | EnergyOfReactionsMetrics
  | MixingAndDissolvingMetrics
  | PhExplorerMetrics
  | SafetyLabMetrics
  // Literacy (Wave 1)
  | ParagraphArchitectMetrics
  | SentenceBuilderMetrics
  | StoryMapMetrics
  // Literacy (Wave 2)
  | PhonemeExplorerMetrics
  | PhonicsBlenderMetrics
  | DecodableReaderMetrics
  | EvidenceFinderMetrics
  | ContextCluesDetectiveMetrics
  | SentenceAnalyzerMetrics
  // Literacy (Wave 3)
  | OpinionBuilderMetrics
  | TextStructureAnalyzerMetrics
  | CharacterWebMetrics
  | FigurativeLanguageFinderMetrics
  // Literacy (Wave 4)
  | PoetryLabMetrics
  | InteractiveBookMetrics
  | ReadAloudStudioMetrics
  | StoryPlannerMetrics
  | RevisionWorkshopMetrics
  | GenreExplorerMetrics
  | SpellingPatternExplorerMetrics
  | RhymeStudioMetrics
  | SyllableClapperMetrics
  | SoundSwapMetrics
  | LetterSpotterMetrics
  | LetterSoundLinkMetrics
  | LetterWorkshopMetrics
  | CvcSpellerMetrics
  | PictureVocabularyMetrics
  | OralSentenceStudioMetrics
  | StoryTalkMetrics
  | WordFlipMetrics
  | YouAndMeMetrics
  | StoryBridgeMetrics
  | StoryRibbonMetrics
  // Literacy (Wave 5)
  | WordWorkoutMetrics
  | WordSorterMetrics
  | WordBuilderMetrics
  // Core
  | FoundationExplorerMetrics
  | FactFileMetrics
  | HowItWorksMetrics
  | TimelineExplorerMetrics
  | VocabularyExplorerMetrics
  | DigitalSkillsSimMetrics
  | CoinCounterMetrics
  | TimeSequencerMetrics
  | SpatialSceneMetrics
  | SpatialPathMetrics
  | AdditionFactStrategiesMetrics
  | ShapeComposerMetrics
  | DotCardsMetrics
  | PictureCardMetrics
  | NetFolderMetrics
  | DeepDiveMetrics
  | WonderWalkMetrics
  | PracticeStudioMetrics
  | AgentCanvasMetrics
  | PassageStudioMetrics
  // Calendar
  | CalendarExplorerMetrics
  | TimelineBuilderMetrics
  | CompareObjectsMetrics
  // Direct Instruction
  | DiDiceRollMetrics
  | DiLetterSoundsMetrics
  | DiWordReadingMetrics
  | DiMathFactsMetrics
  | DiShapesMetrics
  | DiSentenceReadingMetrics
  | DiSpokenPracticeMetrics
  | DiWorkedProcedureMetrics
  | DiDeductionMetrics
  | DiWordProblemSetupMetrics
  // History
  | CauseEffectChainMetrics
  | EraExplorerMetrics;

// =============================================================================
// Session & Summary Types
// =============================================================================

/**
 * Summary of all evaluations within a session (e.g., an exhibit).
 */
export interface SessionEvaluationSummary {
  sessionId: string;
  exhibitId?: string;
  studentId?: string;

  // Timing
  startedAt: string;
  completedAt?: string;
  totalDurationMs: number;

  // Aggregate scores
  totalAttempts: number;
  successfulAttempts: number;
  averageScore: number;

  // By primitive type
  byPrimitiveType: Record<string, {
    attempts: number;
    successes: number;
    averageScore: number;
  }>;

  // By skill
  bySkill: Record<string, {
    attempts: number;
    successes: number;
    averageScore: number;
  }>;

  // Individual results
  evaluations: PrimitiveEvaluationResult[];
}

/**
 * Competency update suggestion based on evaluation results.
 */
export interface CompetencyUpdateSuggestion {
  skillId: string;
  subskillId?: string;

  currentScore: number;
  suggestedScore: number;
  scoreDelta: number;

  basedOnAttempts: number;
  successRate: number;
  averageScore: number;

  confidence: 'low' | 'medium' | 'high';
}

/**
 * A curriculum skill the student demonstrated by completing a primitive.
 *
 * The backend resolves the live lesson (often a free-typed topic) to a real
 * curriculum subskill via CurriculumMappingService and returns it on the
 * submission review. This is the one piece of student-facing truth the client
 * cannot self-source on a free-form lesson — only the backend mapping knows
 * that "black holes" exercised, e.g., "Sequencing Story Events".
 */
export interface DemonstratedSkill {
  attemptId: string;
  primitiveType: string;
  /** The activity's own name (a canvas's title), when the primitive hosts many. */
  activityTitle?: string;
  subject: string;            // e.g. "LANGUAGE_ARTS"
  /** Parent curriculum unit (Subject > Unit > Skill > Subskill). Present on
   *  retrieval-resolved mappings; empty on the generation/fallback path. */
  unitId?: string;            // e.g. "LA003"
  unitTitle?: string;         // e.g. "Reading: Literature"
  skillId: string;            // e.g. "LA003-05"
  subskillId: string;         // e.g. "LA003-05-a"
  skillDescription: string;   // e.g. "Sequencing Story Events"
  subskillDescription: string;
  score: number;              // 0–100 (frontend scale)
  success: boolean;
  /** Confidence of the topic→curriculum mapping (0–1), or null when authoritative. */
  mappingConfidence: number | null;
}

/**
 * Running engagement totals for the current lesson session, accumulated from the
 * XP/level/streak each submission earns. Backs the lesson-summary achievement
 * banner so it shows real numbers rather than re-deriving them client-side.
 */
export interface SessionEngagement {
  /** Sum of XP earned across every submission this session. */
  xpEarned: number;
  /** Latest level reported by the backend (0 if never reported). */
  level: number;
  /** True if any submission this session crossed a level boundary. */
  leveledUp: boolean;
  /** Latest day-streak reported by the backend. */
  streak: number;
}

// =============================================================================
// Evaluation State Management
// =============================================================================

export type EvaluationStatus = 'pending' | 'submitting' | 'submitted' | 'failed';

export interface QueuedEvaluation {
  result: PrimitiveEvaluationResult;
  status: EvaluationStatus;
  retryCount: number;
  lastError?: string;
  queuedAt: string;
}

// =============================================================================
// Type Guards
// =============================================================================

export function isTowerStackerMetrics(metrics: PrimitiveMetrics): metrics is TowerStackerMetrics {
  return metrics.type === 'tower-stacker';
}

export function isBridgeBuilderMetrics(metrics: PrimitiveMetrics): metrics is BridgeBuilderMetrics {
  return metrics.type === 'bridge-builder';
}

export function isMultipleChoiceMetrics(metrics: PrimitiveMetrics): metrics is MultipleChoiceMetrics {
  return metrics.type === 'multiple-choice';
}

// Add more type guards as needed...
