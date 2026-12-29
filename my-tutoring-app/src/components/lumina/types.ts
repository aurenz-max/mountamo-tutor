// Note: Math primitive and engineering primitive data types are defined in their
// respective component files (e.g., primitives/visual-primitives/math/BarModel.tsx).
// Components access these types via orderedComponents.data which is typed as 'any'.
// The specific types remain in their source files for type-safety within generators.

import type { PrimitiveEvaluationResult, WordBuilderMetrics } from './evaluation/types';
import type { AffixBuildItem } from './primitives/visual-primitives/literacy/affixBuild';
import type { EvidenceSpec } from './service/agent-kit/evidence';
import type { PictureView } from './service/pictures/look';
import type { FilmShot } from './things/film';
import type { SignedLearningObservations } from './service/studentContext/types';

export enum GameState {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  PLAYING = 'PLAYING',
  ERROR = 'ERROR'
}

export interface ConceptElement {
  label: string;
  detail: string;
  type: 'primary' | 'secondary' | 'highlight';
}

export interface ConceptCardData {
  title: string;
  subheading: string;
  definition: string;
  originStory: string;
  conceptElements: ConceptElement[];
  timelineContext: string;
  curiosityNote: string;
  visualPrompt: string;
  themeColor: string;
  /**
   * Canonical grade key stamped by the generator ('K' | '1'..'12' | undefined).
   * At 'K' the card renders the pre-reader (PRE band) treatment: emoji-primary
   * face, read-aloud-on-flip, chrome hidden. See reader-fit BACKLOG item 9b.
   */
  gradeLevel?: string;
  /**
   * Single emoji depicting the concept — the pre-reader card FACE (a non-reader
   * cannot read the title). Flat field / code-attached to dodge the flash-lite
   * nested-array emoji footgun. Falls back to ⭐ when absent. A name with a colon is our drawing instead: ":excavator", or one
   * of its parts, ":excavator/bucket", which is the card's picture for readers too (`service/concept-cards/cardFaces.ts`).
   */
  cardEmoji?: string;
}

/**
 * The concept card grid block: the cards plus the evaluation props the renderer injects. The child opens the cards,
 * then answers a "which card?" round built by code from the cards (`primitives/conceptCardRound.ts`).
 */
export interface ConceptCardGridData {
  cards: ConceptCardData[];
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: unknown) => void;
}

// --- FOUNDATION EXPLORER (Objective-Driven Concept Teaching) ---

export interface FoundationConcept {
  id: string;
  name: string;                 // "Fulcrum"
  briefDefinition: string;      // One sentence max

  // Where to find it in the diagram
  diagramHighlight: string;     // "center triangle marker"

  // Contextual understanding
  inContext: {
    scenario: string;           // "On a seesaw at the playground..."
    whereToFind: string;        // "The fulcrum is the center post"
  };

  // Self-check (verb-appropriate) — a quick graded multiple-choice check
  selfCheck: {
    prompt: string;             // "Which part is the fulcrum?"
    options: string[];          // 2-3 answer choices (one correct, rest plausible distractors)
    correctIndex: number;       // index into options of the correct choice
    hint: string;               // "Look for the triangle in the middle"
    optionEmojis?: string[];    // pre-reader (K): one depicting emoji per option — the answer surface
  };

  // Visual identity
  color: string;                // Accent color for this concept
}

export interface FoundationExplorerData {
  // What objective this serves
  objectiveId: string;
  objectiveText: string;
  objectiveVerb: 'identify' | 'explain' | 'apply' | 'analyze' | 'compare';

  // The central diagram
  diagram: {
    description: string;        // "A simple lever with all three parts labeled"
    imagePrompt: string;        // For AI image generation
    view?: PictureView;
  };

  // The foundational concepts (2-4)
  concepts: FoundationConcept[];

  // Theme
  themeColor: string;

  // Canonical grade key ('K' | '1' | ...) stamped by the generator so the
  // component can band-gate the pre-reader presentation. Absent = reader grade.
  gradeLevel?: string;
}

// --- SPECIALIZED MODULES ---

// Step 1: Exhibit Intents (lightweight requests)
export interface SpecializedExhibitIntent {
  id: string;
  type: 'sentence' | 'math-visual' | 'custom-svg' | 'custom-web';
  title: string;
  purpose: string; // What this exhibit should demonstrate
  visualType?: MathVisualType; // For math-visual type
}

// Step 2: Generated Exhibit Data

// Module A: Math/Science Formula
export interface FormulaSegment {
  text: string;
  meaning?: string;
  isVariable: boolean;
}

export interface FormulaParameter {
  symbol: string;
  name: string;
  description: string;
  unit?: string;
  isHighlighted?: boolean; // LLM marks most important parameters
}

export interface FormulaRelationship {
  description: string; // e.g., "F is directly proportional to both m and a"
  type?: 'proportional' | 'inverse' | 'complex';
}

export interface FormulaExample {
  scenario: string;
  calculation?: string;
  result: string;
}

export interface EquationData {
  type: 'equation'; // Discriminator
  title: string;
  description: string;
  formula: string; // The actual formula as text (e.g., "F = ma")
  segments: FormulaSegment[]; // For interactive display
  parameters: FormulaParameter[]; // Detailed parameter cards
  relationships?: FormulaRelationship[]; // Key relationships in the formula
  examples?: FormulaExample[]; // Real-world examples
  applicationContext?: string; // When/where this formula is used
}

// Module B: Language/Grammar Sentence
export interface SentencePart {
  text: string;
  role: string; // e.g. "Subject", "Predicate", "Direct Object"
  partOfSpeech: string; // e.g. "Noun", "Verb", "Adjective"
  definition: string; // Brief grammar explanation
}

export interface SentenceSchemaData {
  type: 'sentence'; // Discriminator
  id: string; // Links back to intent
  title: string; // e.g. "Diagramming the Sentence"
  description: string;
  parts: SentencePart[];
}

// Re-export rebuilt SentenceAnalyzer types
export type { SentenceAnalyzerData, SentenceAnalyzerChallenge, SentenceWord } from './primitives/visual-primitives/literacy/SentenceAnalyzer';
export type { YouAndMeData, YouAndMeChallenge } from './primitives/visual-primitives/literacy/YouAndMe';
export type { StoryBridgeData, StoryBridgeChallenge, StoryBridgeStory, StoryBridgeCharacter } from './primitives/visual-primitives/literacy/StoryBridge';
export type { StoryRibbonData, StoryRibbonChallenge, StoryRibbonEvent } from './primitives/visual-primitives/literacy/StoryRibbon';
export type { StoryTalkData } from './primitives/visual-primitives/literacy/StoryTalk';
export type { DrawerModelSliderData, DrawerPartWholeData, DrawerCauseChainData } from './primitives/visual-primitives/drawers/drawerSpecs';
export type { DrawerMagnitudeLadderData, DrawerBandScaleData, DrawerRangeBarsData, DrawerMetricSwitchData } from './primitives/visual-primitives/drawers/scaleSpecs';
export type { DrawerUnitChainData, DrawerRatioScalerData, DrawerGrowthRaceData, DrawerChanceRunData } from './primitives/visual-primitives/drawers/growthSpecs';
export type {
  DrawerCycleWheelData, DrawerStoryArcData, DrawerThenAndNowData, DrawerPerspectiveLensData,
  DrawerWordAnatomyData, DrawerShadesOfMeaningData, DrawerRhythmGridData,
} from './primitives/visual-primitives/drawers/textSpecs';
export type { WordFlipData, WordFlipChallenge } from './primitives/visual-primitives/literacy/WordFlip';
export type { DiDiceRollData, DiDiceRollChallenge, DiceComparison, DieValue } from './primitives/visual-primitives/direct-instruction/DiDiceRoll';
export type { DiLetterSoundsData } from './primitives/visual-primitives/direct-instruction/DiLetterSounds';
export type { DiWordReadingData } from './primitives/visual-primitives/direct-instruction/DiWordReading';
export type { DiMathFactsData } from './primitives/visual-primitives/direct-instruction/DiMathFacts';
export type { DiSentenceReadingData, DiSentenceReadingChallenge } from './primitives/visual-primitives/direct-instruction/DiSentenceReading';

// Module C: Math Tool Visuals
export type MathVisualType = 'bar-model' | 'number-line' | 'base-ten-blocks' | 'fraction-circles';

export interface MathVisualData {
  type: 'math-visual';
  id: string; // Links back to intent
  visualType: MathVisualType;
  title: string;
  description: string;
  data: {
    // Flexible container for tool arguments
    values?: { label: string; value: number; color?: string }[]; // Bar model
    range?: { min: number; max: number }; // Number line
    highlights?: { value: number; label: string }[]; // Number line
    numberValue?: number; // Base ten
    fractions?: { numerator: number; denominator: number; label?: string }[]; // Fractions
    shapeName?: string; // Geometric
    attributes?: { label: string; value: string }[]; // Geometric
  };
}

// Module D: Custom SVG
export interface CustomSVGData {
  type: 'custom-svg';
  id: string; // Links back to intent
  title: string;
  description: string;
  svgCode: string;
}

// Module E: Custom Web (Self-contained HTML)
export interface CustomWebData {
  type: 'custom-web';
  id: string; // Links back to intent
  title: string;
  description: string;
  htmlContent: string; // Complete self-contained HTML document with embedded CSS/JS
}

// Module F: Early Learning Visuals
export type EarlyLearningType = 'reading-basics' | 'writing-practice' | 'counting-visuals' | 'arithmetic-basics';

export interface EarlyLearningData {
  type: 'early-learning';
  visualType: EarlyLearningType;
  title: string;
  description: string;
  data: {
    // Reading
    text?: string;
    imagePrompt?: string;

    // Writing
    traceText?: string;

    // Counting
    count?: number;
    objectName?: string;
    objectEmoji?: string;

    // Arithmetic
    equation?: string; // e.g. "2 + 3 = 5"
    operands?: number[];
    operator?: '+' | '-';
    result?: number;
  };
}

// Module G: Chemistry 3D Molecular Visualization
export interface Position {
  x: number;
  y: number;
  z: number;
}

export interface MoleculeAtom {
  id: string;
  element: string; // Symbol, e.g., 'C', 'H'
  name: string; // Full name, e.g., 'Carbon'
  position: Position;
  color?: string; // Hex code override, optional
  radius?: number; // Relative size, optional
  atomicNumber?: number;
  description?: string; // Short fun fact
}

export interface MoleculeBond {
  sourceId: string;
  targetId: string;
  order: number; // 1 = single, 2 = double, 3 = triple, 1.5 = resonant/aromatic
  type: 'covalent' | 'ionic' | 'hydrogen' | 'metallic' | 'unknown';
}

export interface MoleculeViewerData {
  name: string;
  description: string;
  atoms: MoleculeAtom[];
  bonds: MoleculeBond[];
  category: 'organic' | 'inorganic' | 'protein' | 'crystal' | 'other';
  // AI tutoring support (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  gradeBand?: string;
}

// Union Type for the Exhibit
export type SpecializedExhibit = EquationData | SentenceSchemaData | MathVisualData | CustomSVGData | CustomWebData | EarlyLearningData;

// ---------------------------

// FeatureExhibit types now defined in generator service (single source of truth).
// Imported locally (so ExhibitData can reference them) AND re-exported for consumers.
import type {
  FeatureSection,
  EvidenceClaim,
  SynthesisOption,
  FeatureExhibitData,
} from './service/feature-exhibit/generate-feature-exhibit';
export type {
  FeatureSection,
  EvidenceClaim,
  SynthesisOption,
  FeatureExhibitData,
};

export interface RelatedTopic {
  title: string;
  topic: string;
  teaser: string;
  category: string;
}

export interface TableData {
  type: 'table';
  headers: string[];
  rows: string[][];
  title?: string;
  layout?: 'wide' | 'tall';
}

export interface QuizOption {
  id: string;
  text: string;
}

// Visual Primitive Types for Knowledge Checks
export interface VisualObjectItem {
  name: string;
  count: number;
  icon?: string;
  attributes?: string[];
}

export interface VisualObjectCollection {
  instruction?: string;
  items: VisualObjectItem[];
  layout?: 'grid' | 'scattered' | 'row';
}

export interface VisualComparisonPanel {
  label: string;
  collection: VisualObjectCollection;
}

export interface VisualComparisonData {
  panels: [VisualComparisonPanel, VisualComparisonPanel];
}

// ABCs/Early Literacy Visual Primitives
export interface StrokeOrder {
  path: string;
  number: number;
}

export interface LetterTracingData {
  letter: string;
  case: 'uppercase' | 'lowercase';
  showDirectionArrows?: boolean;
  showDottedGuide?: boolean;
  strokeOrder?: StrokeOrder[];
}

export interface LetterPictureItem {
  name: string;
  image: string;
  highlight: boolean;
}

export interface LetterPictureData {
  letter: string;
  items: LetterPictureItem[];
}

export interface AlphabetSequenceData {
  sequence: string[];
  missing: string[];
  highlightMissing?: boolean;
  showImages?: boolean;
}

export interface RhymingPair {
  word1: string;
  image1?: string;
  word2: string;
  image2?: string;
}

export interface RhymingPairsData {
  pairs: RhymingPair[];
  showConnectingLines?: boolean;
}

export interface SightWordCardData {
  word: string;
  fontSize?: 'small' | 'medium' | 'large';
  showInContext?: boolean;
  sentence?: string;
  highlightWord?: boolean;
}

export interface SoundSortCategory {
  label: string;
  words: string[];
}

export interface SoundSortData {
  targetSound: string;
  categories: SoundSortCategory[];
  showPictures?: boolean;
}

export type VisualPrimitiveType =
  | 'object-collection'
  | 'comparison-panel'
  | 'letter-tracing'
  | 'letter-picture'
  | 'alphabet-sequence'
  | 'rhyming-pairs'
  | 'sight-word-card'
  | 'sound-sort'
  | 'part-picture';

/** One of Lumina's drawings whose parts are the choices of the question (`things/partQuestions.ts`). */
export interface PartPictureData { thing: string; view: 'parts' | 'inside' }

export interface VisualPrimitive {
  type: VisualPrimitiveType;
  data: VisualObjectCollection
    | VisualComparisonData
    | LetterTracingData
    | LetterPictureData
    | AlphabetSequenceData
    | RhymingPairsData
    | SightWordCardData
    | SoundSortData
    | PartPictureData;
}

export interface KnowledgeCheckData {
  question: string;
  options: QuizOption[];
  correctAnswerId: string;
  explanation: string;
  visual?: VisualPrimitive; // Optional visual component

  // Evaluation props (optional, auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: any) => void;
}

// ============================================================================
// PROBLEM PRIMITIVES (Knowledge Check System)
// ============================================================================
// These types mirror the backend problem_type_schemas.py structure
// to enable consistent problem generation across multiple problem types

export type ProblemType =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_in_blanks'
  | 'matching_activity'
  | 'sequencing_activity'
  | 'categorization_activity'
  | 'scenario_question'
  | 'short_answer'
  /** KC redesign P2 (2026-09-05): a PRODUCTION item — the child sees or hears a
   *  stimulus that is not the answer and says a name / sound / number word, or
   *  points at a position or form. See `ProductionProblemData`. */
  | 'production';

export type ProblemDifficulty = 'easy' | 'medium' | 'hard';

// ============================================================================
// INSET TYPES (Rich inline content for knowledge-check problems)
// ============================================================================

export type InsetType =
  | 'katex'
  | 'data-table'
  | 'passage'
  | 'chart'
  | 'code'
  | 'image'
  | 'number-line'
  | 'definition-box'
  | 'equation-setup'
  // ── K-first STIMULUS insets (KC redesign P1, 2026-09-05). Stimulus only, never
  //    input (qa/di/BACKLOG.md item 17 ruling). Code-built from a small scope, so
  //    the answer is never rendered on the stimulus — see service/insets/build.ts.
  | 'number-sentence'
  | 'arrangement'
  | 'glyph-card';

export interface BaseInset {
  insetType: InsetType;
  /** Optional label: "Figure 1", "Equation", "Passage A", "Table 1" */
  label?: string;
}

export interface KatexInset extends BaseInset {
  insetType: 'katex';
  expression: string;
  displayMode: 'display' | 'inline';
  caption?: string;
}

export interface DataTableInset extends BaseInset {
  insetType: 'data-table';
  headers: string[];
  rows: string[][];
  caption?: string;
  highlightCells?: Array<{ row: number; col: number }>;
}

export interface PassageInset extends BaseInset {
  insetType: 'passage';
  text: string;
  format: 'prose' | 'poem' | 'quote' | 'letter' | 'source';
  pictureView?: PictureView;
  attribution?: string;
  showLineNumbers?: boolean;
}

export interface ChartInset extends BaseInset {
  insetType: 'chart';
  chartType: 'bar' | 'line' | 'pie';
  title: string;
  xLabel?: string;
  yLabel?: string;
  data: Array<{ label: string; value: number; group?: string }>;
}

export interface CodeInset extends BaseInset {
  insetType: 'code';
  code: string;
  language: string;
  showLineNumbers?: boolean;
  highlightLines?: number[];
}

export interface ImageInset extends BaseInset {
  insetType: 'image';
  src: string;
  altText: string;
  caption?: string;
  size?: 'small' | 'medium' | 'full';
}

export interface NumberLineInset extends BaseInset {
  insetType: 'number-line';
  min: number;
  max: number;
  ticks: number[];
  points?: Array<{ value: number; label: string; color?: string }>;
  region?: { from: number; to: number; label?: string };
}

export interface DefinitionBoxInset extends BaseInset {
  insetType: 'definition-box';
  term: string;
  definition: string;
  partOfSpeech?: string;
  exampleSentence?: string;
}

/**
 * Interactive modeling inset — translate a word problem into the governing
 * equation. The student commits an MCQ answer before the canonical equation
 * reveals. Used at the top of word-problem worked examples to gate the
 * "translate prose → equation" move that algebra steps would otherwise skip.
 *
 * Unlike other insets (which are pure presentation), this one carries a
 * gating contract: downstream content (e.g. solution steps) should remain
 * locked until the student commits. The renderer surfaces a completion
 * callback so containers can wire that locking themselves.
 */
export interface EquationSetupInset extends BaseInset {
  insetType: 'equation-setup';
  /** Plain-English re-statement of what's being modeled. */
  scenario: string;
  /** Labeled givens — variables with their meaning, optionally with known values. */
  quantities: Array<{
    /** KaTeX symbol (e.g. "C", "t"). */
    symbol: string;
    /** Plain-language meaning (e.g. "total cost", "time in hours"). */
    meaning: string;
    /** KaTeX value when given in the problem (e.g. "100"). Omitted for unknowns. */
    knownValue?: string;
  }>;
  /** What we want to find. */
  target: { symbol: string; meaning: string };
  /** Canonical equation the student must produce (KaTeX). */
  canonicalEquation: string;
  /** Equivalent rearrangements that count as correct (KaTeX). First entry duplicates `canonicalEquation`. */
  acceptableForms: string[];
  /** Misconception-driven wrong equations. Each entry models a real student error. */
  distractorEquations: Array<{ equation: string; misconception: string }>;
  /** One-sentence explanation revealed after commit. */
  rationale: string;
}

// ── K-first STIMULUS insets (KC redesign P1) ─────────────────────────────────

/** One addressable token of a printed number sentence. `kind` lets a renderer
 *  size operators and blanks; `id` is what a `point_to` item targets. */
export interface NumberSentenceToken {
  id: string;
  text: string;
  kind: 'number' | 'operator' | 'blank';
}

/**
 * A printed equation as addressable tokens — `3 − 1 = 2` as five slots. No
 * token is ever pre-highlighted; the blank `□` sits only where a `how_many`
 * item asks for the result. Large glyphs, no colour by default.
 */
export interface NumberSentenceInset extends BaseInset {
  insetType: 'number-sentence';
  tokens: NumberSentenceToken[];
}

export type ArrangementLayout = 'scattered' | 'row' | 'ten-frame' | 'array' | 'before-after' | 'groups';

/**
 * A set of emoji objects in a code-built layout. `count` objects are drawn;
 * `removed` (take-away) are drawn crossed out INSIDE the count, so the
 * remaining set is `count - removed`; `groups` (put-together) splits the count
 * into clusters drawn with a gap between them. No digits anywhere on the
 * stimulus.
 */
export interface ArrangementInset extends BaseInset {
  insetType: 'arrangement';
  emoji: string;
  /** Objects drawn in total, 1..10. */
  count: number;
  layout: ArrangementLayout;
  /** Objects drawn crossed out (taken away). 0 ≤ removed < count. */
  removed?: number;
  /** `groups` layout: cluster sizes, each ≥ 1, summing to `count`. */
  groups?: number[];
  /** `array`: columns per row (2..5). */
  columns?: number;
  /** Short spoken name of the object ("apples") so the blind tutor can SAY the
   *  stimulus. Never rendered. */
  objectName?: string;
}

export type GlyphCardGlyphKind = 'numeral' | 'letter' | 'word' | 'operator' | 'shape';

/**
 * ONE large printed symbol: a numeral, a letter (either case), a short
 * decodable word, an operator, or a shape outline (SVG polygon from `sides`).
 * The glyph's NAME never appears on the card — the card is the stimulus.
 */
export interface GlyphCardInset extends BaseInset {
  insetType: 'glyph-card';
  glyphKind: GlyphCardGlyphKind;
  /** The printed text for numeral / letter / word / operator. Empty for shape. */
  glyph: string;
  /** `shape` only: sides for the polygon (0 = circle, 3..8). */
  sides?: number;
  /** `shape` only: draw the code-owned di-shapes exemplar for this name
   *  (circle · oval · triangle · square · rectangle · hexagon · pentagon ·
   *  rhombus · trapezoid) instead of a regular polygon from `sides` — the
   *  invariants that make a rectangle a rectangle live in that table. */
  shapeName?: string;
  /** `word` only: draw phoneme boxes under the letters. */
  phonemeBoxes?: boolean;
}

export type Inset =
  | KatexInset
  | DataTableInset
  | PassageInset
  | ChartInset
  | CodeInset
  | ImageInset
  | NumberLineInset
  | DefinitionBoxInset
  | EquationSetupInset
  | NumberSentenceInset
  | ArrangementInset
  | GlyphCardInset;

/** Insets a pre-reader can read: picturable, sayable by the blind tutor, and
 *  built from a scope small enough that code owns the answer. */
export const K_STIMULUS_INSET_TYPES: readonly InsetType[] =
  ['number-sentence', 'arrangement', 'glyph-card', 'number-line'] as const;

/** The curriculum subject_ids used to scope curriculum attribution. Single source of
 *  truth for the AI schema `enum`s (manifest, practice, knowledge-check orchestrator)
 *  and runtime validation. See BaseProblemData.subject / ExhibitManifest.subject. */
export const CURRICULUM_SUBJECT_IDS = ['MATHEMATICS', 'LANGUAGE_ARTS', 'SCIENCE', 'SOCIAL_STUDIES'] as const;
export type CurriculumSubjectId = typeof CURRICULUM_SUBJECT_IDS[number];

// Base interface for all problem types
export interface BaseProblemData {
  id: string;
  difficulty: ProblemDifficulty;
  gradeLevel: string;
  rationale: string;
  teachingNote: string;
  successCriteria: string[];
  /** Rich inline content (equation, table, passage, chart, etc.) generated with the problem */
  inset?: Inset;
  /** Set when code picked this problem from an item space (service/itemSpace): the strand, the problem's
   *  structure without its digits, and its predicted beta. Calibration data; never rendered or sent to the tutor. */
  itemSpace?: { space: string; structure: string; beta: number };
  /** The KC orchestrator's best-guess curriculum subject_id (MATHEMATICS, LANGUAGE_ARTS,
   *  SCIENCE, SOCIAL_STUDIES) for THIS assessment's content. This is the primitive-level
   *  subject signal — it wins over the lesson manifest's subject during curriculum
   *  attribution, so an interdisciplinary lesson's KC attributes to its own subject rather
   *  than the lesson's dominant one. Stamped onto every problem of a KC. */
  subject?: string;
  /** Which lesson objective this problem assesses (KC orchestrator's per-problem
   *  tag). Rides the problem's evaluation submission so a cross-objective
   *  assessment attributes each problem to ITS objective's subskill. */
  objectiveId?: string;
  /** Curriculum IDs of the tagged objective — the evaluation attribution keys. */
  subskillId?: string;
  skillId?: string;
  /** Set by a host that submits for this problem itself (the knowledge-check workspace's `on_screen` item): the
   *  problem reports its result through `onEvaluationSubmit` only and never updates adaptive state. */
  localOnly?: boolean;
}

// Multiple Choice Problem
export interface MultipleChoiceOption {
  id: string;
  text: string;
  /** Picture-primary emoji for the option (required at K by the generator so a
   *  pre-reader answers by picture, not by decoding the label). reader-fit PRE. */
  emoji?: string;
  /** How far a wrong option is from the key, tagged by the generator (`key` on the correct option): `near` is a
   *  tempting mistake, `far` one a learner who half-understood would rule out. The `drop_far_choice` lever reads
   *  it (knowledgeCheckLevers.ts); never rendered. */
  distance?: 'key' | 'near' | 'far';
}

export interface MultipleChoiceProblemData extends BaseProblemData {
  type: 'multiple_choice';
  question: string;
  visual?: VisualPrimitive;
  options: MultipleChoiceOption[];
  correctOptionId: string;
  /** When 'katex', option text strings are rendered through KaTeX */
  optionFormat?: 'text' | 'katex';
  /** A picture of what the question is about (recall/apply), shown only when the `cue_picture` lever is pulled.
   *  `shows` is what it depicts, for the tutor and the leak check; neither may picture or name any option. */
  cue?: { picture: string; shows: string };

  // Evaluation props (optional, auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: any) => void;
  /** Voice control (optional, injected by the screen owner — e.g. KnowledgeCheck —
   *  to arbitrate ONE live mic across stacked problems; the engine has no global
   *  single-mic lock, so only the eligible problem opens its mic. Absent ⇒ eligible
   *  (standalone single-problem use). Voice also self-gates on option sayability
   *  (no katex/number/symbol options). See /add-voice-control. */
  voiceEligible?: boolean;
  /** reader-fit PRE (injected by KnowledgeCheck): render picture-primary,
   *  tap=choose, auto-read + 🔊 replay, chrome-free. */
  preReader?: boolean;
  /** Bridge to the live tutor for the spoken read-aloud / retry beats at PRE
   *  (injected by KnowledgeCheck — a non-silent sendText so the tutor speaks). */
  onAskTutor?: (message: string) => void;
}

// True/False Problem
export interface TrueFalseProblemData extends BaseProblemData {
  type: 'true_false';
  statement: string;
  visual?: VisualPrimitive;
  correct: boolean;

  // Evaluation props (optional, auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: any) => void;
  /** Voice control (optional, injected by the screen owner — e.g. KnowledgeCheck —
   *  to arbitrate ONE live mic across stacked problems; the engine has no global
   *  single-mic lock, so only the eligible problem opens its mic. Absent ⇒ eligible
   *  (standalone single-problem use). See /add-voice-control. */
  voiceEligible?: boolean;
}

// Fill in Blanks Problem
export interface BlankItem {
  id: string;
  correctAnswer: string; // Single correct answer for word bank matching
  caseSensitive: boolean;
}

export interface FillInBlanksProblemData extends BaseProblemData {
  type: 'fill_in_blanks';
  textWithBlanks: string;
  blanks: BlankItem[];
  wordBank: string[]; // All words including correct answers and distractors
}

// Matching Activity Problem
export interface MatchingItem {
  id: string;
  text: string;
}

export interface MatchingMapping {
  leftId: string;
  rightIds: string[];
}

export interface MatchingActivityProblemData extends BaseProblemData {
  type: 'matching_activity';
  prompt: string;
  leftItems: MatchingItem[];
  rightItems: MatchingItem[];
  mappings: MatchingMapping[];
}

// Sequencing Activity Problem
export interface SequencingActivityProblemData extends BaseProblemData {
  type: 'sequencing_activity';
  instruction: string;
  items: string[];
}

// Categorization Activity Problem
export interface CategorizationItem {
  itemText: string;
  correctCategory: string;
}

export interface CategorizationActivityProblemData extends BaseProblemData {
  type: 'categorization_activity';
  instruction: string;
  categories: string[];
  categorizationItems: CategorizationItem[];
}

// Scenario Question Problem
export interface ScenarioQuestionProblemData extends BaseProblemData {
  type: 'scenario_question';
  scenario: string;
  scenarioQuestion: string;
  scenarioAnswer: string;
}

// Short Answer Problem
export interface ShortAnswerProblemData extends BaseProblemData {
  type: 'short_answer';
  question: string;
}

// ── Production Problem (KC redesign P2, 2026-09-05) ──────────────────────────

/**
 * The production KINDS — chosen by the objective's verb in code
 * (`service/knowledge-check/knowledgeCheckPlan.ts`), never by the orchestrator.
 *  - say_it    sees ONE thing (glyph-card) and says its name / value.
 *  - point_to  points at a position or form in a shown stimulus (the honest tap
 *              per the DI ruling: tap only for position / form / build).
 *  - how_many  says a number word for a shown arrangement or a missing result.
 */
export type ProductionKind = 'say_it' | 'point_to' | 'how_many';

/**
 * A production item: stimulus ≠ answer, the child PRODUCES. One data type
 * serves both surfaces — the judged loop asks for the spoken/pointed answer
 * and ignores `options`; the tap surface (no mic) renders `options` as the
 * closed fallback menu. `options` always contains the correct answer, so the
 * menu is the same closed-set arithmetic every MCQ already grades against.
 */
export interface ProductionProblemData extends BaseProblemData {
  type: 'production';
  kind: ProductionKind;
  /** The spoken ask, ≤ 12 words. Never contains the answer token. */
  ask: string;
  /** What the child sees. Required — a production item without a stimulus is
   *  the recall-over-emoji shape this type replaces. */
  stimulus: Inset;
  /** Canonical spoken answer ("minus", "three", "triangle"). For `point_to`
   *  this is the spoken NAME of the target, for the affirmation line. */
  expectedAnswer: string;
  /** Equally correct spoken forms ("take away", "3"). */
  alternates: string[];
  /** `point_to` over a number-sentence: the token id the child must touch. */
  targetTokenId?: string;
  /** Tap-surface fallback menu (also the choices on a no-mic device). */
  options: MultipleChoiceOption[];
  correctOptionId: string;

  // Evaluation props (optional, auto-injected by the KC container)
  instanceId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: any) => void;
  preReader?: boolean;
  onAskTutor?: (message: string) => void;
}

// Union type for all problem data
export type ProblemData =
  | MultipleChoiceProblemData
  | TrueFalseProblemData
  | FillInBlanksProblemData
  | MatchingActivityProblemData
  | SequencingActivityProblemData
  | CategorizationActivityProblemData
  | ScenarioQuestionProblemData
  | ShortAnswerProblemData
  | ProductionProblemData;

// Type selection for parallel generation (mirrors backend TYPE_SELECTION_SCHEMA)
export interface ProblemTypeSelection {
  type: ProblemType;
  count: number;
  reasoning: string;
}

export interface ProblemTypeSelectionResult {
  selectedTypes: ProblemTypeSelection[];
  overallReasoning: string;
}

export interface ComparisonItem {
  name: string;
  description: string;
  visualPrompt: string;
  points: string[];
}

export interface ComparisonGate {
  question: string;           // The true/false question to unlock next section
  correctAnswer: boolean;     // The correct answer
  rationale: string;          // Explanation shown after answering
  unlocks: string;            // What this gate unlocks: 'synthesis' | 'complete'
}

export interface ComparisonCheck {
  ask: string;
  /** item1.name or item2.name. */
  answer: string;
}

export interface ComparisonData {
  title: string;
  intro: string;
  /**
   * Canonical grade key stamped by the generator ('K' | '1'..'12' | undefined).
   * At 'K' the component renders the pre-reader (PRE band) treatment: picture
   * true/false gate, read-aloud, chrome hidden. See reader-fit BACKLOG item 9c.
   */
  gradeLevel?: string;
  item1: ComparisonItem;
  item2: ComparisonItem;
  synthesis: {
    mainInsight: string;
    keyDifferences: string[];
    keySimilarities: string[];
    whenToUse?: {
      item1Context: string;
      item2Context: string;
    };
    commonMisconception?: string;
  };

  // Comprehension gates (progressive reveal)
  gates?: ComparisonGate[];

  /**
   * The lesson's own "which one?" questions, written by the generator from the plan ("Which one makes the scale go
   * down?"). The child answers each by tapping one picture; `answer` is the name of the right one. When present they
   * replace the questions code used to build from `points`, which only ask about a feature of each thing.
   */
  checks?: ComparisonCheck[];

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: any) => void;
}

export interface ItemDetailData {
  title: string;
  description: string;
  realWorldApplication: string;
  funFact: string;
  visualPrompt: string;
}

export interface IntroData {
  hook: string;
  objectives: string[];
}

// Intro Briefing Types (comprehensive lesson introduction)
export interface HookData {
  type: 'scenario' | 'question' | 'surprising_fact' | 'story';
  content: string;
  visual: string; // emoji
  /** The hook as one short question, the opening's first caption. Absent on briefs before 2026-10-11. */
  question?: string;
  /** The SETTING of the hook for a generated picture: place and things, never a count, sequence, pattern or answer. */
  imagePrompt?: string;
}

/** One "I wonder" choice on the opening screen. Ungraded; `emoji` is attached by code from a theme. */
export interface BriefWonder {
  text: string;
  emoji: string;
}

export interface BigIdeaData {
  statement: string;
  whyItMatters: string;
}

export interface ObjectiveData {
  id: string;
  text: string;
  verb: 'identify' | 'explain' | 'create' | 'analyze' | 'compare' | 'apply' | 'evaluate';
  icon: string;
  /** Plain sentence for display (curriculum parent_summary). Screens show it;
   *  generators read `text`, the authoring description. */
  label?: string;
  /** Curriculum IDs carried by preBuiltObjectives (group / recommended /
   *  daily-plan lessons). Each objective is a distinct subskill — submissions
   *  must attribute to THEIR objective's subskill, not the lesson-level one. */
  subskillId?: string;
  skillId?: string;
  /** Canonical curriculum grade for this objective ('K'|'1'..'12'). Precise where
   *  the lesson gradeLevel is only a band — flows to generators as ctx.grade. */
  grade?: string;
  /**
   * The evidence a lesson must collect for this objective: what the child does that
   * counts, and what does not (`service/agent-kit/evidence.ts`). Written once per
   * objective by the curator brief, stamped by the manifest flatten into every
   * component's `config.evidence`, read by generators (the kit's item loop holds
   * each item to it) and carried to the live tutor with the item's objective.
   */
  evidence?: EvidenceSpec;
}

export interface QuickCheckData {
  question: string;
  answer: string;
  hint: string;
}

export interface PrerequisitesData {
  shouldKnow: string[];
  quickCheck: QuickCheckData;
}

export interface RoadmapPhase {
  phase: string;
  description: string;
  activities: string[];
}

export interface ConnectionsData {
  buildingFrom: string[];
  leadingTo: string[];
  realWorld: string[];
}

export interface MindsetData {
  encouragement: string;
  growthTip: string;
}

export interface IntroBriefingData {
  primitive: 'intro_briefing';
  topic: string;
  subject: string;
  /** The closest curriculum subject: a typed lesson's `subject` is only "general", and its results are linked to a skill by this. */
  curriculumSubject?: string;
  gradeLevel: string;
  estimatedTime: string;
  hook: HookData;
  bigIdea: BigIdeaData;
  objectives: ObjectiveData[];
  prerequisites: PrerequisitesData;
  roadmap: RoadmapPhase[];
  connections: ConnectionsData;
  mindset: MindsetData;
  /**
   * Student first name, stamped code-side from the persona (NOT LLM-generated).
   * Drives the deterministic "Prepared for X" chip in the brief header.
   * Absent when the lesson is unpersonalized.
   */
  preparedFor?: string;
  /** What the learner will do today, one short sentence (the opening's third caption). */
  today?: string;
  /** 2-3 "I wonder" choices the learner may tap. Never the quick-check answer. */
  wonders?: BriefWonder[];
}

export interface GraphBoardData {
  title: string;
  description: string;
  initialPoints?: { x: number; y: number }[];
  gridRange?: { xMin: number; xMax: number; yMin: number; yMax: number };
}

export interface SpectrumAnchor {
  position: number;
  label: string;
  example: string;
}

export interface SpectrumItem {
  id: number;
  title: string;
  description: string;
  correctPosition: number;
  tolerance: number;
  explanation: string;
  metadata?: string; // Optional metadata like date, step number, etc. displayed in top-right
}

export interface ScaleSpectrumData {
  title: string;
  description: string;
  spectrum: {
    leftLabel: string;
    rightLabel: string;
    leftColor: string;
    rightColor: string;
    anchors: SpectrumAnchor[];
  };
  items: SpectrumItem[];
  mode?: string;
  // Evaluation props, injected by the renderer (`supportsEvaluation`).
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: unknown) => void;
}

// Rich Annotated Example types — single source of truth in primitives/annotated-example/types.ts
export type {
  RichAnnotatedExampleData,
  RichExampleStep,
  StepContent,
  StepAnnotations,
  ProblemStatement,
  KaTeXTransition,
  KaTeXExpression,
  AlgebraStepContent,
  TableStepContent,
  DiagramStepContent,
  GraphSketchStepContent,
  CaseSplitStepContent,
  LayerId,
} from './primitives/annotated-example/types';

// Backward-compatible alias — manifest types reference this name
import type { RichAnnotatedExampleData as _AnnotatedExampleData } from './primitives/annotated-example/types';
export type AnnotatedExampleData = _AnnotatedExampleData;


// Re-export from component (single source of truth). Imported locally too so
// ExhibitData can reference ImagePanelData.
import type { ImagePanelData } from './primitives/ImagePanel';
export type { ImagePanelData, ImageAnnotation, StudentPlacement } from './primitives/ImagePanel';

// Take Home Activity Types
export interface MaterialItem {
  item: string;
  quantity: string;
  essential: boolean;
  substitutes?: string[];
  examples?: string[];
}

export interface ActivityStep {
  stepNumber: number;
  title: string;
  instruction: string;
  tip?: string;
  scienceNote?: string;
  checkpoint?: {
    question: string;
    type: 'confirm' | 'count' | 'reflection';
  };
}

export interface ReflectionPrompt {
  question: string;
  hint?: string;
  connectionTo?: string;
}

export interface ActivityExtension {
  title: string;
  description: string;
  difficulty: 'intermediate' | 'advanced';
}

export interface DocumentationPrompt {
  instruction: string;
  suggestedCaption: string;
}

export interface TakeHomeActivityData {
  id: string;
  title: string;
  subject: string;
  topic: string;
  gradeRange: string;
  estimatedTime: string;
  overview: string;
  learningObjectives: string[];
  materials: MaterialItem[];
  safetyNotes?: string[];
  steps: ActivityStep[];
  reflectionPrompts: ReflectionPrompt[];
  extensions?: ActivityExtension[];
  documentationPrompt?: DocumentationPrompt;
}

// Interactive Passage Types (Language Arts Suite)
export interface HighlightTarget {
  id: string;
  textSegment: string; // The exact text to match
  correct: boolean;
  feedback: string;
}

export interface VocabularyTerm {
  word: string;
  definition: string;
  partOfSpeech: string;
}

export interface PassageSegment {
  text: string;
  type: 'text' | 'vocabulary';
  vocabData?: VocabularyTerm;
}

export interface PassageSection {
  id: string;
  segments: PassageSegment[];
  inlineQuestion?: {
    prompt: string;
    options: string[];
    correctIndex: number;
  };
}

export interface InteractivePassageData {
  title: string;
  author?: string;
  readingLevel?: string; // e.g., "Lexile 800L"
  sections: PassageSection[];
  highlightTask?: {
    instruction: string; // e.g., "Highlight the sentence that shows the character is angry."
    targets: HighlightTarget[];
  };
}

// Word Builder Types (Language Arts Suite)
export type WordBuilderComplexity = 'simple_affix' | 'compound_affix' | 'greek_latin' | 'multi_morpheme';

export interface WordPart {
  id: string;
  text: string;
  type: 'prefix' | 'root' | 'suffix';
  meaning: string; // e.g., "Life" for "Bio"
}

export interface TargetWord {
  word: string;
  parts: string[]; // IDs of the correct parts, in order
  hint: string; // Clue (definition-based) — never the answer itself
  definition: string;
  sentenceContext: string;
}

export interface WordBuilderData {
  title: string;
  complexityLevel: WordBuilderComplexity;
  /** The morpheme word wall — PRINT, not an answer surface (DI port). */
  availableParts: WordPart[];
  targets: TargetWord[]; // Words to build (3-5 challenges)
  /** Stamped by the generator; the judged session opens at this grade. */
  gradeLevel?: string;
  /** config.difficulty: where the levers start (easy draws the empty part frame). Never the words. */
  supportTier?: 'easy' | 'medium' | 'hard';
  /** `build_affix` (open build): the learner taps parts into a row for each ask; `targets` is empty. */
  task?: 'build_affix';
  /** build_affix asks, each with 2+ board words that fit (`affixBuild.ts`). */
  buildItems?: AffixBuildItem[];

  // Evaluation props (optional, auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<WordBuilderMetrics>) => void;
}

// Periodic Table Types
/** One judged periodic-table challenge — CODE-DRAWN from the element table
 *  (never LLM-authored; every answer key is computed). The script module's
 *  build gates (`periodicTableDomain.itemFromChallenge`) validate and DROP,
 *  never backfill. */
export interface PeriodicTableChallenge {
  id: string;
  /** Maps 1:1 to the catalog eval modes. */
  challengeType: 'explore' | 'identify' | 'trend';
  /** explore (find): how the ask describes the target. */
  findBy?: 'name' | 'symbol' | 'number' | 'position';
  /** identify (name): which clue the ask gives. */
  clueBy?: 'position' | 'number' | 'symbol';
  /** trend: 'size' | 'reactivity' makes a compare pair; omitted = valence. */
  axis?: 'size' | 'reactivity';
  /** find / name / valence: the target's atomic number. */
  targetNumber?: number;
  /** compare: the two elements on offer, atomic numbers, ask order. */
  pairNumbers?: number[];
}

export interface PeriodicTableData {
  title?: string;
  description?: string;
  highlightElements?: number[]; // Array of atomic numbers to highlight
  focusCategory?: string; // Optional category to focus on
  /** DI judged loop: present (non-empty) = the live tutor owns the session
   *  (find / name / compare / valence items); absent = free exploration. */
  challenges?: PeriodicTableChallenge[];
  /** Within-mode support tier — the spoken DISTAR lead-in ladder. */
  supportTier?: 'easy' | 'medium' | 'hard';
  // AI tutoring support (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  gradeBand?: string;
  // Evaluation props (optional, auto-injected by ManifestOrderRenderer)
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: any) => void;
}

// Media Player Types (Audio-Visual Lesson Player with Knowledge Checks)
export interface SegmentKnowledgeCheck {
  question: string;              // Comprehension question about segment content
  options: string[];             // 2-4 answer choices
  correctOptionIndex: number;    // Index of correct answer (0-based)
  explanation?: string;          // Why this answer is correct
  /** PRE (K) picture answer surface — one depicting emoji per option, same order.
   *  Present only when complete + distinct (generator validates); component falls
   *  back to text-free ⭐ tiles when absent. */
  optionEmojis?: string[];
}

export interface LessonSegment {
  title: string;
  script: string;
  imagePrompt: string;
  pictureView?: PictureView;
  /** The film that plays while the script is read, one line of it to a shot. Absent on lessons saved before films. */
  shots?: FilmShot[];
  /** Things in the film that are the answer to this segment's check: not shown until it is answered. */
  secrets?: string[];
  knowledgeCheck?: SegmentKnowledgeCheck;  // Optional knowledge check per segment
}

export interface GeneratedMediaAsset {
  audioBase64: string | null; // Raw base64 audio data (PCM) from text-to-speech
  imageUrl: string | null; // Base64 data URL or null if generation failed
}

export interface FullLessonSegment extends LessonSegment, GeneratedMediaAsset {}

export interface MediaPlayerData {
  title?: string;
  description?: string;
  segments: FullLessonSegment[];
  imageResolution?: '1K' | '2K' | '4K';
  /** Canonical grade stamped by the generator ('K' | '1'..'12' | band key) —
   *  the component band-gates presentation on isPreReaderGrade(gradeLevel). */
  gradeLevel?: string;
  /** Resolved eval-mode task identity (listen_and_look | listen_for_details | story_analysis). */
  evalMode?: string;

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: any) => void;
}

// Flashcard Types (Rapid-Fire Study Tool)
export interface FlashcardItem {
  id: string;
  term: string;
  definition: string;
  category: string;
  /**
   * Single emoji depicting the term — the pre-reader card FACE (a non-reader
   * cannot read the term). Flat field / code-attached to dodge the flash-lite
   * nested-array emoji footgun. Falls back to ⭐ when absent. Reader-fit item 9d.
   */
  cardEmoji?: string;
}

export interface FlashcardDeckData {
  title?: string;
  description?: string;
  cards: FlashcardItem[];
  /**
   * Canonical grade key stamped by the generator ('K' | '1'..'12' | undefined).
   * At 'K' the deck renders the pre-reader (PRE band) treatment: emoji face,
   * read-aloud-on-flip, chrome hidden, auto-start. See reader-fit BACKLOG item 9d.
   */
  gradeLevel?: string;
  // Evaluation props, injected by the renderer (`supportsEvaluation`).
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: unknown) => void;
}

// Image Comparison Types (Before/After Slider)
export interface ImageComparisonData {
  title?: string;
  description?: string;
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  detailedExplanation?: string;
  keyTakeaways?: string[];
}

/**
 * Shape of each ordered component in exhibitData.orderedComponents
 * Preserves the manifest layout order for rendering
 */
export interface OrderedComponent {
  componentId: ComponentId;
  instanceId: string;
  title: string;
  data: any;
  objectiveIds?: string[];
  /** Who the block is for. `caregiver` blocks are placed after the final
   *  assessment by exhibitAssembly and framed as a parent card; absent = student. */
  audience?: 'student' | 'caregiver';
}

export interface ExhibitData {
  topic: string;
  intro: IntroData; // Legacy simple intro (hook + objectives)
  introBriefing?: IntroBriefingData; // New comprehensive intro briefing
  manifest?: ExhibitManifest; // The manifest used to generate this exhibit
  /**
   * The beta tutor session (sessionShape 'tutor'): the lesson opens with only its brief and objectives, and the
   * tutor builds one piece at a time (`service/director/beta/pieces.ts`).
   */
  tutorBeta?: { objectives: Array<{ id: string; text: string; verb: string; subskillId?: string; skillId?: string; grade?: string }>;
    /** The lesson planner's activities for every objective, on their way: the tutor's pool (`beta/lessonPlan.ts`). Null when planning failed. */
    plan?: Promise<ExhibitManifest | null>;
    learningObservations?: SignedLearningObservations | null;
    /** What this child can do, from their records (`service/learner/profile.ts`), on its way. */
    learner?: Promise<import('./service/learner/profile').LearnerProfile> };
  // NEW: Ordered components array preserving manifest layout order
  orderedComponents?: OrderedComponent[];
  specializedExhibits?: SpecializedExhibit[];
  featureExhibit: FeatureExhibitData;
  comparison: ComparisonData;
  cards: ConceptCardData[];
  tables: TableData[];
  graphBoards?: GraphBoardData[];
  scaleSpectrums?: ScaleSpectrumData[];
  annotatedExamples?: AnnotatedExampleData[];

  imagePanels?: ImagePanelData[];
  takeHomeActivities?: TakeHomeActivityData[];
  interactivePassages?: InteractivePassageData[];
  wordBuilders?: WordBuilderData[];
  moleculeViewers?: MoleculeViewerData[];
  periodicTables?: PeriodicTableData[];
  mediaPlayers?: MediaPlayerData[];
  flashcardDecks?: FlashcardDeckData[];
  imageComparisons?: ImageComparisonData[];
  // Note: Math visualization primitives (barModels, numberLines, etc.) and
  // engineering primitives (leverLabs, etc.) have been removed.
  // All components now render exclusively from orderedComponents array.
  knowledgeCheck: KnowledgeCheckData;
  relatedTopics: RelatedTopic[];
}

// --- MANIFEST-FIRST ARCHITECTURE ---

export type ComponentId =
  // Core Narrative
  | 'curator-brief'      // The hook/intro
  | 'concept-card-grid'  // The 3-card layout
  | 'fast-fact'          // Interactive fast fact display
  | 'feature-exhibit'    // The deep dive editorial
  | 'detail-drawer'      // (Usually triggered by interaction, but can be pre-seeded)
  | 'digital-skills-sim' // Interactive digital skills simulation
  | 'fact-file'          // Interactive fact file display
  | 'how-it-works'       // Interactive how-it-works explainer
  | 'timeline-explorer'  // Interactive timeline explorer
  | 'vocabulary-explorer' // Interactive vocabulary exploration
  | 'deep-dive'          // Orchestrated multi-block learning experience
  | 'wonder-walk'        // Agent-authored K picture walk: scene, narration, tap the picture that fits the idea
  | 'agent-canvas'       // General agent primitive: a program the agent writes and plays itself; the child operates it, its goal check judges
  | 'practice-studio'    // General agent primitive: items assembled from kit surfaces (choose, sort, order) and displays, revised after a look
  | 'passage-studio'     // Multi-block orchestrator anchored to a text stimulus

  // Data & Analysis
  | 'comparison-panel'   // A vs B
  | 'generative-table'   // Structured data
  | 'sentence-analyzer'  // Linguistic breakdown
  | 'you-and-me'         // Spoken I/you sentences from the current speaker's perspective
  | 'story-bridge'       // K comparing texts: tap the character in the OTHER story who is alike (judged loop)
  | 'story-ribbon'       // K oral storytelling: arrange three picture moments and tell a connected account
  | 'graph-board'        // Interactive polynomial graphing tool

  // Math & Science Engines
  | 'formula-card'       // LaTeX/Math display
  | 'formula-lab'        // Interactive formula exploration and prediction lab
  | 'custom-visual'      // The SVG/HTML wildcard

  // Drawers: ungraded, spec-driven displays (drawerSpecs.ts)
  | 'drawer-model-slider' // Inputs on sliders, outputs from checked formulas
  | 'drawer-part-whole'   // A whole as 100 squares, split into parts
  | 'drawer-cause-chain'  // A chain of effects revealed one link at a time
  | 'drawer-magnitude-ladder' // Sizes across powers of ten, ordinary vs x10 scale
  | 'drawer-band-scale'   // One variable in named zones with landmarks
  | 'drawer-range-bars'   // Ranges on a shared scale, swept by a slider
  | 'drawer-metric-switch' // The same things ranked by different measures
  | 'drawer-unit-chain'   // A rate multiplied step by step into a total
  | 'drawer-ratio-scaler' // A recipe scaled by one factor
  | 'drawer-growth-race'  // Adding against multiplying over time
  | 'drawer-chance-run'   // A chance experiment repeated until it settles
  | 'drawer-cycle-wheel'  // Stages on a loop
  | 'drawer-story-arc'    // A story on the five-stage plot mountain
  | 'drawer-then-and-now' // One place or activity at two times
  | 'drawer-perspective-lens' // One event, several viewpoints, the same questions
  | 'drawer-word-anatomy' // Prefix, root and suffix switched on and off
  | 'drawer-shades-of-meaning' // Words for one idea, weakest to strongest
  | 'drawer-rhythm-grid'  // A beat on a step grid, played and edited

  // Math Visualization Primitives (Elementary Math)
  | '3d-shape-explorer'   // Interactive 3D shape explorer
  | 'addition-subtraction-scene' // Interactive addition and subtraction scene
  | 'analog-clock'        // Interactive analog clock for telling time
  | 'bar-model'          // Comparative bar visualization for values
  | 'number-bond'        // Part-whole number bond visualization for addition and subtraction
  | 'number-line'        // Linear number line with highlights
  | 'number-sequencer'   // Interactive number sequencing for building number sense
  | 'ordinal-line'       // Interactive ordinal position line
  | 'base-ten-blocks'    // Place value visualization (hundreds, tens, ones)
  | 'fraction-circles'   // Fractional parts shown as pie charts
  | 'fraction-bar'       // Rectangular bar divided into parts to represent fractions
  | 'place-value-chart'  // Place value chart for reading and writing numbers
  | 'area-model'         // Area model for multiplication and distributive property
  | 'array-grid'         // Array/grid for multiplication and combinatorics
  | 'double-number-line' // Two parallel number lines showing proportional relationships
  | 'equation-builder'   // Interactive equation building and solving
  | 'equation-workspace' // Interactive equation workspace
  | 'tape-diagram'       // Tape diagram / bar model for part-whole and comparison word problems
  | 'factor-tree'        // Tree diagram showing prime factorization
  | 'function-machine'   // Visual machine with input hopper, rule display, and output chute for function concepts
  | 'function-sketch'    // Interactive canvas for sketching and analyzing function graphs
  | 'distribution-explorer' // Live workbench for probability distributions: explore parameters, identify family, compute probabilities
  | 'math-fact-fluency'  // Interactive math fact fluency practice
  | 'addition-fact-strategies' // Addition fact strategy practice
  | 'picture-card' // A library drawing, a short line about it, and a quick "label it" by tap or voice (PK-2)
  | 'dot-cards' // Quick-look two-color dot cards: see the parts, say the total (K-1)
  | 'ratio-table'        // Table showing equivalent ratios
  | 'percent-bar'        // Horizontal bar model with percentage markings
  | 'balance-scale'      // Interactive balance scale for equation solving
  | 'calendar-explorer'  // Interactive calendar exploration and date skills
  | 'timeline-builder'   // Interactive timeline building and sequencing
  | 'coin-counter'       // Interactive coin counting and money skills
  | 'compare-objects'    // Interactive object comparison for math reasoning
  | 'comparison-builder' // Interactive comparison builder for comparing quantities and values
  | 'coordinate-graph'   // 2D Cartesian coordinate plane for plotting points, lines, curves, and regions
  | 'slope-triangle'     // Right triangle overlay showing rise/run for slope visualization
  | 'polygon-area-builder' // Interactive polygon area construction and decomposition
  | 'angle-workshop'
  | 'circle-explorer'
  | 'transformation-lab'
  | 'systems-equations-visualizer' // Systems of linear equations with graphical and algebraic solution methods
  | 'matrix-display'     // Matrix display and editor with step-by-step operations (determinant, inverse, transpose, etc.)
  | 'dot-plot'           // Dot plot / line plot with stacked dots representing data values and frequency
  | 'histogram'          // Bar chart showing frequency distribution with adjustable bin widths
  | 'two-way-table'      // Two-way table / contingency table with Venn diagram view for categorical data analysis

  // Math Phase 2 Primitives (K-5 Foundations)
  | 'ten-frame'          // 2x5 grid manipulative for subitizing, composing/decomposing numbers, and making ten (K-2)
  | 'time-sequencer'     // Interactive time sequencing for building temporal reasoning
  | 'counting-board'     // Flexible counting workspace with draggable objects, subitizing, and counting strategies (K-1)
  | 'parameter-explorer' // Interactive parameter exploration for function and equation understanding
  | 'pattern-builder'   // Pattern recognition, extension, creation for algebraic thinking (K-3)
  | 'practice-problem'   // Interactive math practice problem
  | 'skip-counting-runner' // Rhythmic skip counting with number line jumps, arrays, and multiplication connection (1-3)
  | 'sorting-station'     // Interactive sorting station for categorizing objects into groups
  | 'spatial-scene'        // Interactive spatial scene for math visualization
  | 'spatial-path'         // Animated route geometry for movement prepositions (K-2)
  | 'strategy-picker'     // Interactive strategy picker for math problem-solving
  | 'regrouping-workbench' // Addition/subtraction with carrying/borrowing using base-ten blocks and written algorithm (1-4)
  | 'multiplication-explorer' // Multi-representation multiplication workspace: equal groups, arrays, repeated addition, number line, area model (2-4)
  | 'net-folder'              // Interactive net folding for 3D shape understanding
  | 'measure-lab'             // K weight + capacity bench: a pan balance that tips and containers that fill; predict, then test (K.MD.A.1/A.2)
  | 'measurement-tools'       // Virtual measurement instruments: ruler, scale, measuring cup, thermometer for length, weight, capacity, temperature (1-5)
  | 'shape-builder'           // Interactive shape construction and property exploration
  | 'shape-composer'          // Interactive shape composition
  | 'shape-sorter'            // Interactive shape sorting for categorizing shapes by attributes
  | 'shape-tracer'            // Interactive shape tracing
  | 'number-tracer'           // Interactive number tracing for digit formation and numeral recognition
  | 'hundreds-chart'          // Interactive hundreds chart for number patterns, counting, and skip counting (K-2)
  | 'length-lab'              // Interactive length measurement and comparison lab

  // Deprecated (kept for backward compatibility)
  | 'math-visual'        // @deprecated Use specific primitives: bar-model, number-line, base-ten-blocks, fraction-circles, shape-builder

  // Interactive Learning Tools
  | 'scale-spectrum'     // Spectrum/continuum for nuanced judgments
  | 'annotated-example'  // Worked examples with multi-layer annotations
  | 'image-panel'        // AI-generated images for any subject (maps, diagrams, illustrations)
  | 'take-home-activity' // Hands-on activities using household materials

  // Language Arts Suite
  | 'interactive-book'    // Image-rich interactive early literacy book
  | 'interactive-passage' // Reading comprehension with evidence highlighting
  | 'word-builder'        // Vocabulary & Morphology - construct words from roots, prefixes, suffixes

  // Language Arts Suite (K-6 ELA Expansion — PRD_LANGUAGE_ARTS_SUITE.md)
  | 'phonics-blender'           // Sound-by-sound word building with phoneme tiles and audio (K-2)
  | 'di-dice-roll'              // Direct Instruction: roll a die and produce the quantity shown
  | 'di-letter-sounds'          // Live-judged Direct Instruction: continuous letter sounds, spoken call-response (K)
  | 'di-word-reading'           // Live-judged Direct Instruction: read printed CVC + sight words aloud (K-G1)
  | 'di-math-facts'             // Live-judged Direct Instruction: spoken math fact fluency call-response (K-G2)
  | 'di-shapes'                 // Live-judged Direct Instruction: name a drawn 2D shape aloud at any rotation (K-G1)
  | 'di-sentence-reading'       // Live-judged Direct Instruction: read a printed short sentence aloud, judged word-by-word (G1-2)
  | 'di-spoken-practice'        // Live-judged Direct Instruction, CONTENT-GENERIC: any skill whose answer is one short spoken word; items + judging clauses generated per objective
  | 'di-worked-procedure'       // Live-judged Direct Instruction TALK-THROUGH: multi-digit subtraction said one column at a time, each step judged where it happens (G1-4)
  | 'di-deduction'              // Live-judged Direct Instruction DEDUCTION: a rule and a case, the child says what follows and how they know (G3-5)
  | 'di-word-problem-setup'     // Live-judged Direct Instruction WORD-PROBLEM SETUP: place the big number by hand, say the number family aloud, then work it (G1-4)
  | 'decodable-reader'          // Controlled-vocabulary reading with per-word TTS and comprehension (K-2)
  | 'story-map'                 // Interactive plot structure diagram (K-6)
  | 'character-web'             // Character analysis and relationship mapping (grades 2-6)
  | 'poetry-lab'                // Poetry analysis and composition (grades 1-6)
  | 'genre-explorer'            // Text genre classification with feature checklists (grades 1-6)
  | 'text-structure-analyzer'   // Informational text organizational pattern identification (grades 2-6)
  | 'evidence-finder'           // Text evidence citing with CER framework (grades 2-6)
  | 'oral-sentence-studio'      // Produce original oral sentences using target vocabulary
  | 'paragraph-architect'       // Scaffolded paragraph construction (grades 1-6)
  | 'phoneme-explorer'          // Interactive phoneme exploration and manipulation
  | 'picture-vocabulary'        // Picture-based vocabulary learning and practice
  | 'story-planner'             // Narrative pre-writing organizer (K-6)
  | 'story-talk'                // Interactive listen-and-tell oral narrative practice
  | 'opinion-builder'           // Argument/persuasive writing scaffold (grades 2-6)
  | 'revision-workshop'         // Edit and revise drafts with targeted feedback (grades 2-6)
  | 'letter-sound-link'         // Interactive letter-sound linking
  | 'letter-workshop'          // Assisted uppercase/lowercase letter formation tracing (K-1)
  | 'letter-spotter'            // Interactive letter spotting and recognition
  | 'read-aloud-studio'         // Live-judged read-aloud fluency, one line at a time (grades 1-6)
  | 'rhyme-studio'              // Interactive rhyming word exploration and practice
  | 'syllable-clapper'          // Interactive syllable clapping and segmentation
  | 'sentence-builder'          // Construct grammatical sentences from word tiles (grades 1-6)
  | 'context-clues-detective'   // Determine word meaning from context clues (grades 2-6)
  | 'cvc-speller'               // Interactive CVC word spelling practice
  | 'figurative-language-finder' // Identify and interpret figurative language (grades 3-6)
  | 'word-flip'                  // Interactive word transformation practice (flip base word to target form)
  | 'word-sorter'                // Interactive word sorting into categories
  | 'word-workout'               // Interactive word workout practice
  | 'sound-swap'                // Interactive sound substitution for phonemic awareness
  | 'spelling-pattern-explorer' // Discover spelling rules through pattern investigation (grades 1-6)

  // Assessment
  | 'knowledge-check'   // Quiz

  // Science Visualization
  | 'molecule-viewer'    // 3D molecular structure viewer
  | 'periodic-table'     // Interactive periodic table of elements
  | 'matter-explorer'    // Interactive states of matter and phase change explorer
  | 'reaction-lab'       // Interactive chemical reaction laboratory
  | 'states-of-matter'   // Interactive states of matter visualization
  | 'atom-builder'       // Interactive atom construction with Bohr model, shells, ions, isotopes
  | 'energy-of-reactions'  // Interactive energy of reactions explorer
  | 'equation-balancer'    // Interactive chemical equation balancing
  | 'stoichiometry-lab'    // Interactive stoichiometry / mole-conversion workspace
  | 'gas-laws-simulator'    // Interactive gas laws / KMT particle simulation
  | 'mixing-and-dissolving' // Interactive mixing and dissolving explorer
  | 'molecule-constructor' // Interactive molecule building with atom snapping and bonding
  | 'ph-explorer'           // Interactive pH scale explorer
  | 'safety-lab'            // Interactive safety lab

  // Biology Primitives
  | 'species-profile'    // Comprehensive species information with taxonomy, habitat, and characteristics (perfect for dinosaurs!)
  | 'organism-card'      // Foundational organism card with key biological attributes (K-8, scales by grade)
  | 'classification-sorter' // Interactive drag-and-drop categorization for organisms and characteristics (K-8)
  | 'life-cycle-sequencer' // Interactive temporal sequencing for life cycles, cellular processes, and ecological cycles (K-8)
  | 'body-system-explorer' // Interactive layered anatomy diagram with organ details and pathway tracing (grades 2-8)
  | 'habitat-diorama'    // Interactive ecosystem explorer with organisms, relationships, and environmental features (K-8)
  | 'ecosystem-diorama'  // 3D island in a glass tank: sun, weather, seasons, plants and animals run by code (K-5 science)
  | 'bio-compare-contrast' // Side-by-side or Venn diagram comparison of biological entities (organisms, cells, organs, processes, biomes) (K-8)
  | 'bio-process-animator' // Step-through animation of biological processes with narrated stages and checkpoint questions (grades 2-8)
  | 'microscope-viewer'   // Simulated microscope experience with zoom levels, labeling tasks, and guided observation prompts (grades 3-8)
  | 'food-web-builder'    // Interactive food web construction by drawing energy-flow connections between organisms (grades 3-8)
  | 'adaptation-investigator' // Structure-function-environment reasoning: why organisms have specific traits (grades 2-8)
  | 'cell-builder'           // Interactive cell diagram builder for placing and identifying organelles (grades 4-8)
  | 'inheritance-lab'        // Interactive Punnett square and trait prediction tool for genetics inheritance (grades 6-8)
  | 'dna-explorer'           // Interactive DNA structure explorer with base pairing, zoom levels, and build challenges (grades 5-8)
  | 'protein-folder'         // Interactive protein folding simulator with amino acid placement, structure visualization, and mutation challenges (grades 7-8)
  | 'energy-cycle-engine'    // Interactive photosynthesis-respiration cycle engine showing coupled energy processes with input manipulation and experiments (grades 5-8)
  | 'evolution-timeline'     // Interactive deep-time timeline showing evolutionary events, branching points, mass extinctions, and lineage tracing (grades 4-8)

  // Media & Multimedia
  | 'media-player'       // Audio-visual lesson player with synchronized narration and images

  // Study & Practice Tools
  | 'flashcard-deck'     // Interactive flashcard deck for rapid-fire memorization

  // Visual Comparison Tools
  | 'image-comparison'   // Before/After image slider for visual transformations

  // Engineering Primitives (K-5 STEM)
  | 'lever-lab'          // Interactive lever/fulcrum system for simple machines education
  | 'pulley-system-builder' // Interactive pulley system for teaching mechanical advantage
  | 'ramp-lab'           // Interactive inclined plane/ramp for teaching simple machines
  | 'wheel-axle-explorer' // Interactive wheel and axle for force multiplication and simple machines
  | 'gear-train-builder' // Interactive gear train sandbox for teaching speed/torque trade-offs
  | 'bridge-builder'     // Interactive 2D bridge construction for structural engineering concepts
  | 'tower-stacker'      // Interactive vertical building challenge for stability and center of gravity
  | 'shape-strength-tester' // Interactive shape testing rig for teaching triangulation and structural rigidity
  | 'foundation-builder' // Interactive soil/foundation simulator for teaching pressure, soil capacity, and foundation design
  | 'engine-explorer' // Interactive engine explorer
  | 'excavator-arm-simulator' // Multi-jointed excavator arm with boom, stick, and bucket for teaching hydraulics and kinematics
  | 'dump-truck-loader' // Interactive dump truck loading and hauling simulation for teaching capacity and material handling
  | 'construction-sequence-planner' // Interactive timeline/flowchart tool for ordering construction tasks and understanding dependencies
  | 'blueprint-canvas' // Grid-based drawing surface for creating technical drawings and floor plans
  | 'machine-profile' // Rich display profile for any vehicle or machine (airplane, car, train, ship, etc.)
  | 'paper-airplane-designer' // Interactive paper airplane designer
  | 'flight-forces-explorer' // Interactive four forces of flight (lift, weight, thrust, drag) exploration
  | 'airfoil-lab' // Wing shape and lift exploration in simulated wind tunnel
  | 'vehicle-comparison-lab' // Side-by-side vehicle data analysis across speed, weight, capacity, range
  | 'propulsion-lab' // Newton's Third Law across propulsion types (jet, propeller, rocket, wheel)
  | 'propulsion-timeline' // Interactive timeline of transportation history from wheel to spacecraft
  | 'vehicle-design-studio' // Interactive vehicle design studio for engineering education
  | 'hydraulics-lab' // Interactive hydraulics lab for fluid power and pressure concepts
  | 'transport-challenge' // Interactive transport challenge
  | 'train-yard' // Interactive train yard: build a train of cars for each rail job
  | 'airplane-diorama' // 3D passenger jet: find and tap its parts, each part shows what it does
  | 'construction-site-diorama' // 3D excavator + dump truck: load the truck with the right number of scoops and send it
  | 'body-workshop' // 2D row: tap body parts into the path oxygen takes from outside a real animal into its body or to a muscle (K-5)
  | 'machine-workshop' // 2D workbench: build the part of a real machine that turns spinning into up-and-down (crank, cam)
  | 'skid-steer-yard' // 3D skid steer: set the left and right wheel levers to turn it to face something

  // Creation Primitives (K-5)
  | 'open-builder' // Open-ended building studio: build freely from a hopper to meet a goal, an inspector judges

  // Astronomy Primitives (K-5)
  | 'solar-system-explorer' // Interactive solar system model with orbits, zoom, and planet details
  | 'scale-comparator' // Interactive scale comparison tool for celestial objects with familiar references
  | 'day-night-seasons' // Interactive Earth model showing rotation (day/night) and orbit (seasons) with tilt visualization
  | 'light-shadow-lab' // Interactive light and shadow exploration for astronomy concepts
  | 'moon-phases-lab' // Interactive Earth-Moon-Sun model showing why Moon phases occur, with multiple view perspectives
  | 'rocket-builder' // Comprehensive rocket design and simulation tool for spaceflight education
  | 'orbit-mechanics-lab' // Interactive orbital mechanics sandbox for learning orbits, burns, and transfers
  | 'planetary-explorer' // Interactive planetary exploration and comparison tool
  | 'mission-planner' // Interactive mission design tool for planning trips to the Moon, Mars, and beyond
  | 'telescope-simulator' // Virtual telescope experience for exploring the night sky with adjustable telescopes, magnification, and view modes
  | 'constellation-builder' // Interactive constellation building and identification tool

  // Foundational Concept Teaching
  | 'foundation-explorer' // Objective-driven concept exploration with diagrams and self-checks

  // Physics Primitives (Middle School - High School)
  | 'motion-diagram'     // Strobe diagram visualization for teaching kinematics and motion concepts
  | 'sound-wave-explorer' // Interactive sound wave exploration for physics concepts
  | 'gravity-drop-tower'  // Interactive gravity drop tower for physics experiments
  | 'buoyancy-harbor'  // 3D harbor water tank: sink or float drop tests run by a density model (K-5 science)
  | 'circuit-workbench'  // 3D workbench: wire a battery and bulbs into a closed loop, lit by a circuit model (K-5 science)
  | 'wave-tank'  // 3D wave tank: paddle push size (amplitude) and speed (frequency) set wavelength and energy, run by a wave model (G3-5 science)
  | 'marble-run-park'  // 3D marble run: start height vs making a loop-the-loop, runs from a track physics model (K-5 science)
  | 'volcano-island'  // 3D volcanoes: baking soda and vinegar fair tests, foam height from a reaction model (K-5 science)
  | 'push-pull-arena'     // Interactive push and pull force exploration for physics concepts
  | 'race-track-lab'      // Interactive race track laboratory for physics experiments

  // History Primitives
  | 'cause-effect-chain'  // Build chains of historical cause and effect
  | 'era-explorer'        // Interactive historical era exploration
  | 'world-globe'         // A real globe: continents, countries and states found, named, placed, compared in true size
  | 'map-explorer'        // Real-world maps: globe, continents and oceans, compass directions on a town map, routes

/**
 * Tutoring scaffold metadata for AI-assisted learning.
 * Embedded in the catalog so scaffolding instructions live alongside
 * component definitions (single source of truth).
 *
 * Template variables use {{key}} syntax (Mustache-style).
 * Keys reference fields in primitive_data at runtime.
 * Example: "Help student blend phonemes ({{patternType}} pattern)"
 */
/** How the learner gives an answer in one eval mode: the curator's answer vocabulary (`AffordanceAnswer`). */
export type BossAnswer = AffordanceAnswer;
/** Who decides whether an answer is right: the activity's own check in code, or the tutor from the learner's words. */
/** `either`: the learner says it (the tutor judges against the key) or shows it (the activity checks it). */
export type BossJudge = 'activity' | 'tutor' | 'either';
/** What one graded item is: a single answer, or a board of parts the learner fills and then checks together. */
export type BossFlow = 'one-at-a-time' | 'board';

/** How one eval mode is wired. `ROTATION_DOCTRINE` picks its sentences from these, so a fact here changes what the tutor is told. */
export interface BossMode {
  answer: BossAnswer;
  judge: BossJudge;
  flow: BossFlow;
  /** The moves on screen, when the job does not already say them: "tap a structure in the bay, then a region". */
  moves?: string;
}

/**
 * The words of a boss card. Each is a short phrase that slots into `ROTATION_DOCTRINE`'s shared sentences; no rule
 * is written here. What is on screen comes from the component's `workspaceScene`, so it is not restated.
 */
export interface BossWords {
  /** What the learner does, as a verb phrase: "tap the group each card belongs in". */
  job: string;
  /** What is judged, which is the answer: "which group a card goes in". */
  answer: string;
  /** What the question is made of, which the tutor says freely: "the sorting rule, the group names and the card's name". */
  question: string;
  /** Only what the shared rules cannot know about this primitive. Optional, one or two sentences. */
  special?: string;
}

/**
 * A workspace primitive's boss card as the catalog carries it: how each mode is wired and the words the shared
 * rotation is filled with. Written in the primitive's `<name>.card.ts` (`defineCard`), spread into the catalog with
 * `bossEntry(card)`, never written in the catalog by hand.
 */
export interface BossCard {
  modes: Readonly<Record<string, BossModeWiring>>;
  words: BossWords;
  /** After some solved items the learner is asked how they knew (`bossExplain.ts`); the doctrine says so once. */
  explains?: true;
}

/**
 * A mode whose items are steps of one problem, wired differently (say the story kind, place the cards, say the
 * answer). Keyed by the step name the item's scene publishes as `kind`; the boss's `stepOf` returns it.
 */
export interface BossSteps {
  steps: Readonly<Record<string, BossMode>>;
}

/** How one eval mode is wired: every item alike, or by step. */
export type BossModeWiring = BossMode | BossSteps;

export interface TutoringScaffold {
  /** Template describing the task. Supports {{key}} interpolation from primitive_data. */
  taskDescription: string;

  /**
   * Which primitive_data keys to include in the AI context.
   * If omitted, all primitive_data keys are passed.
   */
  contextKeys?: string[];

  /** Three progressive levels of scaffolding strategy */
  scaffoldingLevels: {
    level1: string;
    level2: string;
    level3: string;
  };

  /** Common student struggles and recommended responses */
  commonStruggles?: Array<{
    pattern: string;
    response: string;
  }>;

  /**
   * Special AI directives injected into the system prompt.
   * Use this for primitive-specific commands the AI must follow
   * (e.g., pronunciation commands, drawing instructions, special interaction modes).
   * Each directive becomes a titled section in the prompt.
   * Supports {{key}} interpolation from primitive_data.
   */
  aiDirectives?: Array<{
    /** Section title rendered as **TITLE:** in the prompt */
    title: string;
    /** Instruction text. Supports {{key}} template variables. */
    instruction: string;
  }>;

  /**
   * Curated, tappable "next step" buttons surfaced by the CuratorConsole.
   * These are the centerpiece of the live generative-UI tutoring surface:
   * authored per-primitive (so they stay pedagogically sound), but rendered
   * live — labels/prompts interpolate {{key}} from primitive_data, and
   * `showWhen` gates visibility on live state — so they feel generative
   * without free LLM generation. Optional; omit for primitives that only
   * need passive scaffolding.
   */
  studentPrompts?: StudentPrompt[];
}

/**
 * Optional tuning of Live voice's automatic voice-activity detection for
 * sessions hosting a primitive. Generic transport — the backend clamps values
 * and ignores unknown keys. Declared on the catalog entry (like `tutoring`)
 * so BOTH connect paths honor it: a standalone connect falls back to it, and
 * a lesson session scans the manifest and applies it at auth (the model audio
 * config is fixed at session creation and cannot change on a primitive switch).
 */
export interface AudioInputConfig {
  start_sensitivity?: 'high' | 'low';
  end_sensitivity?: 'high' | 'low';
  silence_duration_ms?: number;
  prefix_padding_ms?: number;
  /** Disable the model's automatic VAD entirely; the surface brackets every
   *  learner turn itself via sendActivityStart/sendActivityEnd (DI packs). */
  manual_activity?: boolean;
}

/** Routing + styling category for a {@link StudentPrompt}. */
export type StudentPromptKind = 'hint' | 'explain' | 'check' | 'advance';

/**
 * A single curated next-step button in the CuratorConsole.
 * `kind: 'hint'` routes to `requestHint(hintLevel)`; all other kinds send
 * `prompt` (falling back to `label`) as a student-voiced message.
 */
export interface StudentPrompt {
  /** Button text. Supports {{key}} interpolation from primitive_data. */
  label: string;
  /**
   * Text sent to the tutor on tap (student-voiced, non-silent).
   * Supports {{key}} interpolation. Omit for `kind: 'hint'` (uses hintLevel).
   */
  prompt?: string;
  /** Visual + routing category. */
  kind: StudentPromptKind;
  /** For `kind: 'hint'` only — which scaffolding level to request. Defaults to 1. */
  hintLevel?: 1 | 2 | 3;
  /**
   * Optional contextual visibility gate. The button only renders when
   * primitive_data[key] is truthy, or — when `equals` is provided — strictly
   * equals it. Lets buttons appear/disappear as the student's state changes.
   */
  showWhen?: { key: string; equals?: unknown };
}

/**
 * Defines a single eval mode within a primitive, mapping it to an IRT difficulty
 * prior (β) from the calibration PRD §5.3. Used by the practice-visual-catalog
 * and session assembly engine to select the right mode for a target difficulty.
 */
// ============================================================================
// Primitive affordances — what a block DEMANDS of the child and what it OFFERS
// ============================================================================
//
// Declared per primitive (and per eval mode where modes differ), rendered as a
// terse tag on the catalog line the curator reads, and read back by the Lesson
// Bench's code-judged checks. These are facts about the primitive that hold at
// every grade — deliberately NOT grade ranges (user ruling 2026-08-07: a grade
// floor removes the primitive along with the demand). Absent = unknown: an
// untagged primitive renders no tag and behaves exactly as before.
// Resolver + renderer: service/manifest/catalog/affordances.ts

/** Who reads the block. `caregiver` = an adult reads it (home activities). */
export type AffordanceAudience = 'student' | 'caregiver';
/** Concrete–Pictorial–Abstract position of what the block SHOWS. */
export type AffordanceRepresentation = 'concrete' | 'pictorial' | 'symbolic';
/** Minimum reading the child's OWN path needs, after read-aloud is accounted for. */
export type AffordanceReader = 'none' | 'emerging' | 'developing';
/** What the child PRODUCES to answer. */
export type AffordanceAnswer = 'spoken' | 'tap' | 'build' | 'manipulate' | 'type';
/** Rung on the curator's Introduce / Visualize / Apply / Assess ladder. */
export type AffordanceRole = 'introduce' | 'visualize' | 'apply' | 'assess';

export interface PrimitiveAffordances {
  /** Default `student`. */
  audience?: AffordanceAudience;
  representation?: AffordanceRepresentation | AffordanceRepresentation[];
  /** Derive from a reader-fit verdict (READY @ PRE → `none`); never guess. */
  reader?: AffordanceReader;
  /** `spoken` is also derived from `audioInput` (a judged pack declares it). */
  answers?: AffordanceAnswer[];
  role?: AffordanceRole | AffordanceRole[];
  /** Typical minutes a student spends on one block. */
  minutes?: number;
  /** How many times the primitive may appear in one lesson. */
  maxPerLesson?: number;
}

/** Per-mode override: only the axes that vary between a primitive's modes. */
export type EvalModeAffordances = Pick<PrimitiveAffordances, 'representation' | 'reader' | 'answers'>;

export interface EvalModeDefinition {
  /** Eval mode key sent to the backend (e.g., 'build', 'subitize', 'make_ten') */
  evalMode: string;
  /** Human-readable label for UI display */
  label: string;
  /** IRT prior β from the problem-type registry (1.0–10.0 scale) */
  beta: number;
  /**
   * IRT discrimination `a`, mirrored from backend discrimination_priors.py.
   * Used to invert the 2PL for per-student target difficulty
   * (targetBeta = θ − logit(0.70)/a). Must match the backend value.
   * Omitted → 1.4 (DEFAULT_DISCRIMINATION_PRIOR), same as the backend fallback.
   */
  discrimination?: number;
  /** Scaffolding mode (1-6) this eval mode maps to in the PRD mode taxonomy */
  scaffoldingMode: number;
  /** Which challenge types the generator should produce for this eval mode */
  challengeTypes: string[];
  /** Brief description of what this mode tests */
  description: string;
  /** Where this mode's demands differ from the primitive's `affordances`. */
  affordances?: EvalModeAffordances;
}

/**
 * A primitive's declared consumption of server-delivered learning
 * observations (`ComponentDefinition.learningObservations`). The generation
 * service dispatches on this declaration alone and names no primitive.
 */
export interface LearningObservationConsumer {
  /**
   * Pure gate on the manifest config — mode, tier, reviewed objectives —
   * before any observation is read. Client-safe; never interprets a
   * diagnosis.
   */
  eligible(config: Record<string, unknown>): boolean;
  /**
   * Certified immediate retest of the primitive's OWN saved hypothesis. When
   * declared, delivery is that hypothesis alone (read from the launch packet
   * at exactly the task's live published scope) and the compiled item plan is
   * bound to its revision in a signed receipt. Whether a retest consumer also takes
   * shared-scope observations from other sources is a pending ruling
   * (qa/di/BACKLOG.md item 18: blocks-origin observations to the chart).
   */
  retest?: LearningObservationRetest;
}

/** Pure compiler for a certified retest; runs only on server-generated data. */
export interface LearningObservationRetest {
  capabilityId: string;
  capabilityVersion: number;
  policyVersion: string;
  compilerVersion: string;
  /**
   * The receipt's item plan for generated data, or null when the content does
   * not host the contrast for `focus` (mode, tier, named anchors, compiler
   * drops). `contentIdentity` is the stable projection the receipt hashes.
   */
  certify(data: unknown, request: { focus: string; grade: string; topic?: string; intent?: string; objectiveText?: string }):
    { items: unknown[]; contentIdentity: string; mode: string; tier?: string } | null;
}

export interface ComponentDefinition {
  id: ComponentId;
  description: string;
  constraints?: string; // e.g. "Max 1 per page" or "Requires numeric data"
  /**
   * A 3D scene the learner works by orbiting, panning or steering a camera (three.js). Too much for a toddler or
   * preschooler to operate, so `catalogForGradeLevel` (generate-manifest.ts) never shows it to a toddler or preschool
   * lesson, its specialist suggestions or its detours.
   */
  scene3d?: true;
  /** Optional AI tutoring scaffold. When present, sent to backend during WebSocket auth. */
  tutoring?: TutoringScaffold;
  /**
   * This primitive binds the shared tutor/JEV teaching workspace for EVERY eval mode, in the live
   * host and in ordinary lessons. A capability fact, never a rollout gate (user ruling 2026-09-20).
   * `guidance` is only this primitive's own sentences; `WORKSPACE_DOCTRINE` carries teaching,
   * crediting and progression for every adopter. `grades` gates the live development host.
   * Never read by the manifest prompt.
   *
   * `ungraded`: a teaching surface, not an assessment. The tutor teaches from what is on screen,
   * nothing the learner says or taps is graded, and the learner moves on with the primitive's own
   * Done. Such a family declares no eval modes and binds as `mixed` (user ruling 2026-09-24,
   * adaptation-investigator). `TEACHING_DOCTRINE` replaces `WORKSPACE_DOCTRINE` in its guidance.
   */
  teachingWorkspace?: (
    /** Legacy: this primitive's rules as prose, in front of the shared doctrine. */
    | { guidance: string; card?: never }
    /** The primitive's facts only; `ROTATION_DOCTRINE` turns them into the rules every family shares. */
    | { card: BossCard; guidance?: never }
  ) & { grades: readonly string[]; ungraded?: true;
    /** The primitive publishes in-item levers (`/add-support-tiers`): its guidance also carries `LEVER_DOCTRINE`. */
    levers?: true;
    /**
     * Per eval mode, the misses its check names (`TeachingAttempt.miss`): the observable patterns of a wrong
     * answer, never a guessed cause (handoff 20). A mode listed here must name every checked miss from this
     * list; the dry journey (`journeySweep.test.tsx`, J8) holds it for every family.
     */
    misses?: Readonly<Record<string, readonly string[]>>;
    /**
     * Per eval mode with levers, the misses no lever answers, each by decision (the reason beside it in the
     * catalog). Every other miss in `misses` must be in some lever's `answers` (J9, handoff 21 S1).
     */
    unanswered?: Readonly<Record<string, readonly string[]>>;
    /**
     * Spoken eval modes whose wrong answers are known from the learner's words (user ruling 2026-09-28, RP-2):
     * when the tutor's reply credits nothing and `spoken_miss` names one of the item's misses, the attempt is
     * recorded as not credited and the item reopens. A mode is listed only after its pilot on real Live input
     * transcripts named no right answer wrong (qa/tutor-reports/spoken-miss/rp2-*).
     */
    missFromWords?: readonly string[] };
  /** Optional Live voice audio-input request (e.g. manual voice-activity for
   *  DI live-judged packs). Sent at WebSocket auth; a lesson session applies it
   *  when ANY of its manifest items declares one. */
  audioInput?: AudioInputConfig;
  /** A staged DI port can declare audio for selected modes without changing
   * the transport of its remaining legacy modes. */
  audioInputByMode?: Record<string, AudioInputConfig>;
  /** Whether this primitive supports evaluation tracking (used by practice-visual-catalog). */
  supportsEvaluation?: boolean;
  /** IRT eval modes with β priors. When present, enables mode-specific generation. */
  evalModes?: EvalModeDefinition[];
  /**
   * Declares that this primitive emits misconception diagnosis evidence and
   * defines the identity boundary used by the Misconception Loop.
   * Absence means the primitive is not enabled for misconception capture.
   */
  misconceptionScope?: 'primitive' | 'skill';
  /**
   * Server-delivered learning observations. With 'server', a captured
   * hypothesis is stored against its canonical published scope (or not at
   * all), its prose never reaches the client manifest, a score or client tag
   * never resolves it, and generators read it from the packet the backend
   * signs at lesson launch. Requires misconceptionScope 'skill'. Absent = legacy client
   * delivery (remediationFocus on the manifest, resolved by a matching tag at
   * score >= 80). The backend keeps no primitive table; capture relays this.
   */
  observationDelivery?: 'server';
  /**
   * Consumer side of server delivery. When `eligible(config)` holds for a
   * lesson task, the saved observations at that task's published objective
   * scope — subject, grade, skill, subskill, all from the manifest config —
   * reach this primitive's generator as `ctx.learningObservations`. Requires
   * `observationDelivery: 'server'`; a client-supplied focus or observation
   * list never reaches the generator.
   */
  learningObservations?: LearningObservationConsumer;
  /**
   * What the block demands of the child and offers the curator — audience,
   * CPA representation, reading load, answer modality, ladder role, minutes,
   * max per lesson. Rendered as a tag on the catalog line; absent = untagged.
   */
  affordances?: PrimitiveAffordances;
}

/**
 * Configuration object for manifest items
 * Provides hints and educational context for content generation
 */
export interface ManifestItemConfig {
  // General configuration
  visualType?: string;      // Type of visualization (e.g., 'bar-model', 'number-line')
  itemCount?: number;       // Number of items to generate
  difficulty?: string;      // Difficulty level

  // Educational context (especially useful for custom-visual)
  subject?: string;         // Subject area (e.g., 'Mathematics', 'Science', 'Language Arts')
  unitTitle?: string;       // Broader unit context
  keyTerms?: string[];      // Key vocabulary terms to emphasize
  conceptsCovered?: string[]; // Core concepts to illustrate

  // Allow additional properties for component-specific needs
  [key: string]: any;
}

export interface ManifestItem {
  componentId: ComponentId;
  instanceId: string; // Unique ID for the builder to use later
  title: string;      // The heading for this section
  intent: string;     // Instructions for the content generator
  config?: ManifestItemConfig; // Optional hints and educational context
  objectiveIds?: string[]; // Learning objective IDs this component addresses (legacy)
}

/**
 * A component within an objective block - knows which objective it serves
 */
export interface ObjectiveComponent {
  componentId: ComponentId;
  instanceId: string;
  title: string;
  intent: string;
  config?: ManifestItemConfig;
}

/**
 * An objective block containing all components dedicated to teaching ONE objective
 */
export interface ObjectiveBlock {
  objectiveId: string;      // e.g., 'obj1', 'obj2'
  objectiveText: string;    // The full learning objective text
  objectiveVerb: string;    // Bloom's taxonomy verb (identify, explain, apply, etc.)
  components: ObjectiveComponent[];
}

/**
 * Curator brief component - introduces all objectives
 */
export interface CuratorBriefManifest {
  instanceId: string;
  title: string;
  intent: string;
}

/**
 * Final assessment component - covers all objectives
 */
export interface FinalAssessmentManifest {
  componentId: 'knowledge-check' | 'flashcard-deck';
  instanceId: string;
  title: string;
  intent: string;
  config?: ManifestItemConfig;
}

/**
 * OBJECTIVE-CENTRIC ExhibitManifest
 * Each objective gets its own dedicated set of components (1-to-many)
 */
export interface ExhibitManifest {
  topic: string;
  gradeLevel: string;
  themeColor: string;

  /** Curator's best-guess curriculum subject_id (MATHEMATICS, LANGUAGE_ARTS, SCIENCE,
   *  SOCIAL_STUDIES) for this lesson. The FALLBACK subject for curriculum attribution:
   *  a primitive uses this when it can't resolve a subject from its own catalog domain
   *  or content (see BaseProblemData.subject). */
  subject?: string;

  // The curator brief introduces all objectives. Optional: measurement-shaped
  // exhibits (the daily pulse beat) are code-built with NO narrative intro —
  // every consumer already guards for absence.
  curatorBrief?: CuratorBriefManifest;

  // Each objective has its own dedicated components
  objectiveBlocks: ObjectiveBlock[];

  // Optional final assessment covering all objectives
  finalAssessment?: FinalAssessmentManifest;

  /** Stamped by the manifest route when nothing about a child went into this manifest (service/aiProvider/dataScope.ts). */
  learnerFree?: boolean;

  // Legacy flat layout - computed from objectiveBlocks for backward compatibility
  layout?: ManifestItem[];
}

// --- PRACTICE MANIFEST SYSTEM ---
// Bridges problem-primitives with visual-primitives by pairing
// problems with interactive visual answer mechanisms

/**
 * Specification for a visual primitive that serves as the answer mechanism.
 * The visual replaces traditional multiple-choice options.
 * The manifest only selects which primitive to use and describes the intent —
 * dedicated generators handle full config generation during hydration.
 */
export interface VisualPrimitiveSpec {
  componentId: ComponentId;
  /** Natural-language instructions for the generator (what to build, target values, etc.) */
  intent: string;
  /** Structured number range from the manifest — grade-level appropriate. Null for non-numeric primitives. */
  numberRange?: { min: number; max: number } | null;
  /**
   * Eval mode (the SKILL / task type the primitive evaluates), pinned by
   * resolvePulseEvalModes: of the modes that fit the subskill, the one nearest
   * the engine's target_beta. Read by the generator via config.targetEvalMode.
   * Absent when fit could not be resolved (the generator resolves its own mode
   * from intent).
   */
  targetEvalMode?: string;
  /**
   * Config set in code (never by the manifest LLM) and handed to the generator as-is: a Pulse item placed on a matched
   * canvas carries `canvasId` (+ `pilotStudentId`), one placed on a studio plan carries `plan`.
   */
  config?: Record<string, unknown>;
  successCriteria: {
    description: string;
    targetValue?: string;
  };
}

// ============================================================================
// KNOWLEDGE CHECK ORCHESTRATOR TYPES
// ============================================================================

/**
 * A single problem plan output by the KC orchestrator (Stage 1).
 * Tells the parallel generators what to build.
 */
export interface KnowledgeCheckProblemPlan {
  index: number;
  problemType: ProblemType;
  difficulty: ProblemDifficulty;
  insetType: InsetType | null;
  /** Existing visual renderer to populate for a picture-dependent problem.
   *  Kept to two bounded, schema-backed shapes so Flash Lite never invents a
   *  free-form image URL/base64 payload. */
  visualType?: KnowledgeCheckVisualType | null;
  /** Detailed content brief — the generator uses this as context */
  brief: string;
  /** Why this problem is placed here in the sequence */
  cognitiveNote: string;
  /** Lesson objective this problem primarily assesses (null when the lesson
   *  didn't provide objectives, or the model couldn't pick one honestly). */
  objectiveId?: string | null;
}

export type KnowledgeCheckVisualType = 'object-collection' | 'comparison-panel';

/**
 * Full orchestrator output — plans the entire knowledge check assessment.
 */
export interface KnowledgeCheckPlan {
  /** 1-2 sentence narrative of the cognitive journey */
  assessmentArc: string;
  problems: KnowledgeCheckProblemPlan[];
  /** Best-guess curriculum subject_id for this assessment's content (MATHEMATICS,
   *  LANGUAGE_ARTS, SCIENCE, SOCIAL_STUDIES). The orchestrator sees the whole check,
   *  so it owns the KC's subject guess; stamped onto each generated problem. */
  subject?: string;
}

/**
 * Specification for a standard text-based problem (fallback when no visual fits).
 */
export interface StandardProblemSpec {
  problemType: ProblemType;
  generationIntent: string;
  /** Bloom's tier for IRT-adaptive difficulty (recall/apply/analyze/evaluate) */
  evalMode?: string;
}

/**
 * A single item in the practice manifest.
 * Each item is ONE problem that may or may not have a visual primitive.
 */
export interface PracticeManifestItem {
  instanceId: string;
  problemText: string;
  difficulty: ProblemDifficulty;
  /** Bloom's cognitive tier this problem targets. Set by the manifest generator. */
  bloomLevel?: BloomsTier;
  rationale: string;
  teachingNote: string;
  visualPrimitive: VisualPrimitiveSpec | null;
  standardProblem: StandardProblemSpec | null;
  /**
   * The subskill this item serves, stamped in code from the Pulse item (never
   * by the manifest LLM). The hydrator hands it to the generator as the
   * objective (config.objectiveText / objectiveGrade / objectiveId), the same
   * contract lesson objectives use, so the problem is built for the subskill
   * rather than for the manifest's paraphrase of it.
   */
  objective?: { id: string; text: string; grade?: string };
}

/** Bloom's cognitive tiers used across the practice pipeline (matches IRT beta→tier mapping). */
export type BloomsTier = 'recall' | 'apply' | 'analyze' | 'evaluate';

/**
 * Student-facing brief generated alongside the practice manifest.
 * Frames the upcoming activities with an engaging title, hook, and relevance.
 */
export interface SessionBrief {
  title: string;
  hook: string;
  whyItMatters: string;
}

/**
 * Complete practice manifest returned by the model.
 */
export interface PracticeManifest {
  topic: string;
  gradeLevel: string;
  problemCount: number;
  sessionBrief?: SessionBrief;
  items: PracticeManifestItem[];
  /** Best-guess curriculum subject_id for this practice session (MATHEMATICS,
   *  LANGUAGE_ARTS, SCIENCE, SOCIAL_STUDIES). Fallback subject for curriculum
   *  attribution; ignored on the Pulse path where items carry authoritative IDs. */
  subject?: string;
}

/**
 * Canonical curriculum IDs stamped onto items at creation time.
 * Ensures the evaluation pipeline always has authoritative IDs
 * instead of falling back to AI-guessed or placeholder values.
 */
export interface CurriculumIds {
  subject: string;
  skillId: string;
  subskillId: string;
  source: 'curriculum' | 'planner' | 'diagnostic' | 'inferred' | 'free-form';
}

/**
 * A hydrated practice item with generated content ready for rendering.
 */
export interface HydratedPracticeItem {
  manifestItem: PracticeManifestItem;
  visualData?: any;
  problemData?: ProblemData;
  curriculumIds?: CurriculumIds;
}

// Re-export component data types for external use
export type { FactFileData } from './primitives/visual-primitives/core/FactFile';
export type { HowItWorksData } from './primitives/visual-primitives/core/HowItWorks';
export type { FastFactData } from './primitives/visual-primitives/core/FastFact';
export type { TimelineExplorerData } from './primitives/visual-primitives/core/TimelineExplorer';
export type { VocabularyExplorerData } from './primitives/visual-primitives/core/VocabularyExplorer';
export type { DeepDiveData } from './primitives/visual-primitives/core/deep-dive/types';
export type { WonderWalkData } from './primitives/visual-primitives/core/wonder-walk/WonderWalk';
export type { PracticeStudioData } from './primitives/visual-primitives/core/practice-studio/PracticeStudio';
export type { AgentCanvasData } from './primitives/visual-primitives/core/agent-canvas/AgentCanvas';
export type { ScaleComparatorData, CelestialObject, ReferenceObject } from './primitives/visual-primitives/astronomy/ScaleComparator';
export type { DayNightSeasonsData, LocationMarker } from './primitives/visual-primitives/astronomy/DayNightSeasons';
export type { MoonPhasesLabData, ViewMode, MoonPhase, MoonPhaseInfo } from './primitives/visual-primitives/astronomy/MoonPhasesLab';
export type { RocketBuilderData, RocketComponent } from './primitives/visual-primitives/astronomy/RocketBuilder';
export type { OrbitMechanicsLabData, OrbitConfig, OrbitalBody } from './primitives/visual-primitives/astronomy/OrbitMechanicsLab';
export type { TelescopeSimulatorData, CelestialTarget, JournalEntry, TelescopeType, SkyViewMode } from './primitives/visual-primitives/astronomy/TelescopeSimulator';
export type { LightShadowLabData } from './primitives/visual-primitives/astronomy/LightShadowLab';
export type { ConstellationBuilderData } from './primitives/visual-primitives/astronomy/ConstellationBuilder';
export type { PlanetaryExplorerData } from './primitives/visual-primitives/astronomy/PlanetaryExplorer';
export type { MotionDiagramData, PositionMarker, MotionType } from './primitives/visual-primitives/physics/MotionDiagram';
export type { SoundWaveExplorerData } from './primitives/visual-primitives/physics/SoundWaveExplorer';
export type { PushPullArenaData } from './primitives/visual-primitives/physics/PushPullArena';
export type { RaceTrackLabData } from './primitives/visual-primitives/physics/RaceTrackLab';
export type { GravityDropTowerData } from './primitives/visual-primitives/physics/GravityDropTower';
export type { BuoyancyHarborData } from './primitives/visual-primitives/physics/BuoyancyHarbor';
export type { CircuitWorkbenchData } from './primitives/visual-primitives/physics/CircuitWorkbench';
export type { VolcanoIslandData } from './primitives/visual-primitives/physics/VolcanoIsland';
export type { MarbleRunParkData } from './primitives/visual-primitives/physics/MarbleRunPark';
export type { WaveTankData } from './primitives/visual-primitives/physics/WaveTank';
export type { OrganismCardData, OrganismInfo, OrganismAttributes, OrganismClassification } from './primitives/visual-primitives/biology/OrganismCard';
export type { ClassificationSorterData, ClassificationCategory, ClassificationItem } from './primitives/visual-primitives/biology/ClassificationSorter';
export type { LifeCycleSequencerData, LifeCycleStage, MisconceptionTrap } from './primitives/visual-primitives/biology/LifeCycleSequencer';
export type { BodySystemExplorerData, OrganInfo, Pathway, PathwayStep, Layer, BodySystem } from './primitives/visual-primitives/biology/BodySystemExplorer';
export type {
  HabitatDioramaData,
  HabitatChallenge,
  HabitatChallengeType,
  HabitatEvidenceChoice,
  HabitatZone,
  Organism,
  Relationship,
  EnvironmentalFeature,
  DisruptionScenario,
} from './primitives/visual-primitives/biology/HabitatDiorama';
export type { CompareContrastData, EntityAttribute, EntityInfo, SharedAttribute } from './primitives/visual-primitives/biology/CompareContrast';
export type { ProcessAnimatorData, ProcessStage, CheckpointQuestion } from './primitives/visual-primitives/biology/ProcessAnimator';
export type { MicroscopeViewerData, VisibleStructure, ZoomLevel } from './primitives/visual-primitives/biology/MicroscopeViewer';
export type { FoodWebBuilderData, Organism as FoodWebOrganism, Connection as FoodWebConnection, DisruptionChallenge } from './primitives/visual-primitives/biology/FoodWebBuilder';
export type { AdaptationInvestigatorData, AdaptationInfo, EnvironmentInfo, ConnectionInfo, WhatIfScenario, MisconceptionInfo } from './primitives/visual-primitives/biology/AdaptationInvestigator';
export type { CellBuilderData, OrganelleInfo, CellMembraneInfo, CellWallInfo, CellZone, FunctionMatch } from './primitives/visual-primitives/biology/CellBuilder';
export type { InheritanceLabData, TraitInfo, ParentInfo, PunnettCell, AlleleInfo, ExpectedRatios } from './primitives/visual-primitives/biology/InheritanceLab';
export type { DnaExplorerData, NucleotideInfo, SequenceInfo, StructuralFeatures, ZoomLevelInfo, BuildChallenge, HighlightedRegion } from './primitives/visual-primitives/biology/DnaExplorer';
export type { ProteinFolderData, AminoAcidResidue, KeyInteraction, FoldingLevels, MutationChallenge } from './primitives/visual-primitives/biology/ProteinFolder';
export type { EnergyCycleEngineData, MoleculeInput, MoleculeOutput, PhotosynthesisData, CellularRespirationData, CouplingPoint, ExperimentScenario } from './primitives/visual-primitives/biology/EnergyCycleEngine';
export type { EvolutionTimelineData, TimelineEra, TimelineEvent, Lineage, ScaleAnchor, MassExtinction } from './primitives/visual-primitives/biology/EvolutionTimeline';
export type { MachineProfileData, QuickStats, KeyComponent, MachineHistory, FascinatingFact } from './primitives/visual-primitives/engineering/MachineProfile';
export type { FlightForcesExplorerData } from './primitives/visual-primitives/engineering/FlightForcesExplorer';
export type { AirfoilLabData, AirfoilShape, AerodynamicResults, PresetComparison, AirfoilChallenge } from './primitives/visual-primitives/engineering/AirfoilLab';
export type { VehicleComparisonLabData, ComparisonVehicle, ComparisonChallenge, SurprisingFact, VehicleMetric } from './primitives/visual-primitives/engineering/VehicleComparisonLab';
export type { PropulsionLabData } from './primitives/visual-primitives/engineering/PropulsionLab';
export type { PaperAirplaneDesignerData } from './primitives/visual-primitives/engineering/PaperAirplaneDesigner';
export type { PropulsionTimelineData, TimelineMilestone, TimelineEra as PropulsionTimelineEra, SpeedRecord, SequencingChallenge, InnovationChain } from './primitives/visual-primitives/engineering/PropulsionTimeline';
export type { VehicleDesignStudioData } from './primitives/visual-primitives/engineering/VehicleDesignStudio';
export type { TransportChallengeData } from './primitives/visual-primitives/engineering/TransportChallenge';
export type { TrainYardData } from './primitives/visual-primitives/engineering/TrainYard';
export type { AirplaneDioramaData } from './primitives/visual-primitives/engineering/AirplaneDiorama';
export type { ConstructionSiteDioramaData } from './primitives/visual-primitives/engineering/ConstructionSiteDiorama';
export type { BodyWorkshopData } from './primitives/visual-primitives/biology/BodyWorkshop';
export type { SkidSteerYardData } from './primitives/visual-primitives/engineering/SkidSteerYard';
export type { MachineWorkshopData } from './primitives/visual-primitives/engineering/MachineWorkshop';
export type { EcosystemDioramaData } from './primitives/visual-primitives/biology/EcosystemDiorama';
export type { OpenBuilderData } from './primitives/visual-primitives/creation/OpenBuilder';
export type { ConstructionSequencePlannerData } from './primitives/visual-primitives/engineering/ConstructionSequencePlanner';

// Math Phase 2
export type { TenFrameData } from './primitives/visual-primitives/math/TenFrame';
export type { CountingBoardData } from './primitives/visual-primitives/math/CountingBoard';
export type { PatternBuilderData } from './primitives/visual-primitives/math/PatternBuilder';
export type { SkipCountingRunnerData } from './primitives/visual-primitives/math/SkipCountingRunner';
export type { RegroupingWorkbenchData } from './primitives/visual-primitives/math/RegroupingWorkbench';
export type { MultiplicationExplorerData } from './primitives/visual-primitives/math/MultiplicationExplorer';
export type { MeasureLabData } from './primitives/visual-primitives/math/MeasureLab';
export type { MeasurementToolsData } from './primitives/visual-primitives/math/MeasurementTools';
export type { ShapeBuilderData } from './primitives/visual-primitives/math/ShapeBuilder';
export type { ShapeComposerData } from './primitives/visual-primitives/math/ShapeComposer';
export type { SpatialSceneData } from './primitives/visual-primitives/math/SpatialScene';
export type { SpatialPathData } from './primitives/visual-primitives/math/SpatialPath';
export type { NumberLineData, NumberLineOperation, NumberLineChallenge } from './primitives/visual-primitives/math/NumberLine';
export type { NumberSequencerData } from './primitives/visual-primitives/math/NumberSequencer';
export type { BaseTenBlocksData, BaseTenBlocksChallenge } from './primitives/visual-primitives/math/BaseTenBlocks';
export type { BalanceScaleData, BalanceScaleObject, BalanceScaleChallenge } from './primitives/visual-primitives/math/BalanceScale';
export type { CompareObjectsData } from './primitives/visual-primitives/math/CompareObjects';
export type { ComparisonBuilderData } from './primitives/visual-primitives/math/ComparisonBuilder';
export type { FunctionMachineData, FunctionMachineChallenge, FunctionMachineChallengeType } from './primitives/visual-primitives/math/FunctionMachine';
export type { FunctionSketchData } from './primitives/visual-primitives/math/FunctionSketch';
export type { FormulaLabData } from './primitives/visual-primitives/math/FormulaLab';
export type { NumberBondData } from './primitives/visual-primitives/math/NumberBond';
export type { PlaceValueChartData } from './primitives/visual-primitives/math/PlaceValueChart';
export type { RatioTableData, RatioTableChallenge } from './primitives/visual-primitives/math/RatioTable';
export type { EquationBuilderData } from './primitives/visual-primitives/math/EquationBuilder';
export type { EquationWorkspaceData } from './primitives/visual-primitives/math/EquationWorkspace';

// Chemistry
export type { MatterExplorerData } from './primitives/visual-primitives/chemistry/MatterExplorer';
export type { ReactionLabData } from './primitives/visual-primitives/chemistry/ReactionLab';
export type { StatesOfMatterData, StatesOfMatterChallenge } from './primitives/visual-primitives/chemistry/StatesOfMatter';
export type { AtomBuilderData, AtomBuilderChallenge, AtomBuilderShowOptions, AtomBuilderConstraints } from './primitives/visual-primitives/chemistry/AtomBuilder';
export type { MixingAndDissolvingData } from './primitives/visual-primitives/chemistry/MixingAndDissolving';
export type { MoleculeConstructorData } from './primitives/visual-primitives/chemistry/MoleculeConstructor';
export type { EnergyOfReactionsData } from './primitives/visual-primitives/chemistry/EnergyOfReactions';
export type { EquationBalancerData } from './primitives/visual-primitives/chemistry/EquationBalancer';
export type { StoichiometryLabData } from './primitives/visual-primitives/chemistry/StoichiometryLab';
export type { GasLawsSimulatorData } from './primitives/visual-primitives/chemistry/GasLawsSimulator';
export type { EngineExplorerData } from './primitives/visual-primitives/engineering/EngineExplorer';
export type { HydraulicsLabData } from './primitives/visual-primitives/engineering/HydraulicsLab';
export type { PhExplorerData } from './primitives/visual-primitives/chemistry/PhExplorer';
export type { SafetyLabData } from './primitives/visual-primitives/chemistry/SafetyLab';
export type { AdditionSubtractionSceneData } from './primitives/visual-primitives/math/AdditionSubtractionScene';
export type { OrdinalLineData } from './primitives/visual-primitives/math/OrdinalLine';
export type { SortingStationData, SortingObject, SortingCategory, SortingStationChallenge } from './primitives/visual-primitives/math/SortingStation';
export type { ShapeSorterData } from './primitives/visual-primitives/math/ShapeSorter';
export type { ShapeTracerData } from './primitives/visual-primitives/math/ShapeTracer';
export type { NumberTracerData } from './primitives/visual-primitives/math/NumberTracer';
export type { ThreeDShapeExplorerData } from './primitives/visual-primitives/math/ThreeDShapeExplorer';
export type { MathFactFluencyData } from './primitives/visual-primitives/math/MathFactFluency';
export type { AdditionFactStrategiesData } from './primitives/visual-primitives/math/AdditionFactStrategies';
export type { DotCardsData } from './primitives/visual-primitives/math/DotCards';
export type { StrategyPickerData } from './primitives/visual-primitives/math/StrategyPicker';
export type { HundredsChartData } from './primitives/visual-primitives/math/HundredsChart';
export type { LengthLabData } from './primitives/visual-primitives/math/LengthLab';
export type { AnalogClockData } from './primitives/visual-primitives/math/AnalogClock';
export type { CoinCounterData } from './primitives/visual-primitives/math/CoinCounter';
export type { CalendarExplorerData } from './primitives/visual-primitives/calendar/CalendarExplorer';
export type { TimelineBuilderData } from './primitives/visual-primitives/calendar/TimelineBuilder';
export type { TimeSequencerData } from './primitives/visual-primitives/math/TimeSequencer';
export type { NetFolderData } from './primitives/visual-primitives/math/NetFolder';
export type { ParameterExplorerData } from './primitives/visual-primitives/math/ParameterExplorer';
export type { PracticeProblemData } from './primitives/visual-primitives/math/PracticeProblem';
export type { CoordinateGraphData, CoordinateGraphChallenge } from './primitives/visual-primitives/math/CoordinateGraph';
export type { PolygonAreaBuilderData } from './primitives/visual-primitives/math/PolygonAreaBuilder';
export type { CircleExplorerData } from './primitives/visual-primitives/math/CircleExplorer';
export type { AngleWorkshopData } from './primitives/visual-primitives/math/AngleWorkshop';
export type { TransformationLabData } from './primitives/visual-primitives/math/TransformationLab';

// Literacy
export type { InteractiveBookData } from './primitives/visual-primitives/literacy/InteractiveBook';
export type { RhymeStudioData } from './primitives/visual-primitives/literacy/RhymeStudio';
export type { SyllableClapperData } from './primitives/visual-primitives/literacy/SyllableClapper';
export type { PhonemeExplorerData } from './primitives/visual-primitives/literacy/PhonemeExplorer';
export type { PictureVocabularyData } from './primitives/visual-primitives/literacy/PictureVocabulary';
export type { OralSentenceStudioData } from './primitives/visual-primitives/literacy/OralSentenceStudio';
export type { SoundSwapData } from './primitives/visual-primitives/literacy/SoundSwap';
export type { LetterSpotterData } from './primitives/visual-primitives/literacy/LetterSpotter';
export type { LetterSoundLinkData } from './primitives/visual-primitives/literacy/LetterSoundLink';
export type { LetterWorkshopData } from './primitives/visual-primitives/literacy/LetterWorkshop';
export type { CvcSpellerData } from './primitives/visual-primitives/literacy/CvcSpeller';
export type { WordWorkoutData } from './primitives/visual-primitives/literacy/WordWorkout';
export type { WordSorterData } from './primitives/visual-primitives/literacy/WordSorter';

// Core
export type { DigitalSkillsSimData } from './primitives/visual-primitives/core/DigitalSkillsSim';

// History
export type { CauseEffectChainData } from './primitives/visual-primitives/history/CauseEffectChain';
export type { EraExplorerData } from './primitives/visual-primitives/history/EraExplorer';
export type { WorldGlobeData } from './primitives/visual-primitives/history/WorldGlobe';
export type { MapExplorerData } from './primitives/visual-primitives/history/MapExplorer';
