/**
 * DeepDive Block Types
 *
 * Each block has a standardized data contract. The orchestrator picks
 * which blocks to use and in what order. Blocks are either display-only
 * or evaluable (interactive with scoring).
 */

import type { PrimitiveEvaluationResult } from '../../../../evaluation';
import type { DeepDiveMetrics } from '../../../../evaluation/types';
import type { ChartInset, DefinitionBoxInset, NumberLineInset, PassageInset } from '../../../../types';
import type { KitEvent } from '../../../../service/agent-kit/trace';
import type { Display } from '../../../../service/agent-kit/displays';
import type { SurfaceItem } from '../../../../service/agent-kit/surfaces';

// ── Wrapper Layout Strategies ──────────────────────────────────────
export type WrapperLayout = 'stack' | 'grid_2col' | 'reveal_progressive' | 'masonry';

// ── Size Hints (derived from Pretext height measurement) ──────────
export type SizeHint = 'compact' | 'standard' | 'wide' | 'full';

// ── Block Type Discriminator ────────────────────────────────────────
export type BlockType =
  | 'hero-image'
  | 'key-facts'
  | 'data-table'
  | 'multiple-choice'
  | 'pull-quote'
  | 'prose'
  // Phase 2 blocks (reserved)
  | 'timeline'
  | 'fill-in-blank'
  | 'compare-contrast'
  | 'diagram'
  | 'mini-sim'
  | 'perspectives'
  | 'hypothesis-lab'
  | 'reflection'
  // A catalog drawer primitive placed as a section (agentic author and follow-ups)
  | 'drawer'
  // A generated display from the display library (service/gen-display), run in a sandboxed iframe
  | 'display'
  // Display blocks drawn by the knowledge-check inset renderers
  | 'chart'
  | 'number-line'
  | 'definition'
  | 'passage'
  // A solved problem, step by step; at apply/analyze one step is the student's to pick
  | 'worked-example'
  // Stages of a one-way process in order (a cycle is the catalog's cycle wheel)
  | 'process'
  // A common wrong idea set against what is true
  | 'misconception'
  // A picture the author drew (kit display), shown to the student and to the author's screenshot alike
  | 'figure'
  // A check on a kit answer surface: tap a part of a display, pick, sort or order cards, build a set, change a display
  | 'check'
  // One step of a pre-reader's walk through a library drawing: Pip teaches a part while it is lit, then the child taps
  | 'walk-step';

// ── Base Block Data ─────────────────────────────────────────────────
export interface BaseBlockData {
  id: string;
  blockType: BlockType;
  label: string;
  /** Brief for the AI tutor — what to say/do when the student is on this block */
  tutoringBrief?: string;
  /** How this block connects to the next — narrative flow */
  transitionCue?: string;
  /** The exact words Pip says while this teaching block is on screen; the lesson moves on once she has said them. */
  pipSays?: string;
  /** Size hint derived from Pretext height measurement — controls visual weight in layout */
  sizeHint?: SizeHint;
  /** 0-based index into DeepDiveData.sections (agentic author). */
  section?: number;
  /** The outline's key ideas this block teaches or tests, as "section.idea" refs ("2.1"). */
  ideas?: string[];
}

// ── Display Blocks ──────────────────────────────────────────────────

export interface HeroImageBlockData extends BaseBlockData {
  blockType: 'hero-image';
  /** Our drawing, or '' when the picture is the stored one of `pictureWord`. */
  imageBase64: string;
  /** A thing we have not drawn: its stored picture is shown, made and kept when there is none (`useStoredPicture`). */
  pictureWord?: string;
  caption: string;
  altText: string;
}

export interface KeyFactsBlockData extends BaseBlockData {
  blockType: 'key-facts';
  facts: Array<{
    icon: string;
    text: string;
    /** Punchy 2-4 word teaser. When present the fact renders as a flip card: front = icon + headline, back = full text. */
    headline?: string;
  }>;
}

export interface DataTableBlockData extends BaseBlockData {
  blockType: 'data-table';
  headers: string[];
  rows: string[][];
  caption?: string;
  /**
   * Find-the-pattern comprehension question grounded in the generated table
   * (answering requires comparing rows). Attached by generator CODE at
   * apply/analyze tiers; when present the block becomes evaluable.
   */
  patternCheck?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface PullQuoteBlockData extends BaseBlockData {
  blockType: 'pull-quote';
  /** The quote text — a key insight or takeaway */
  text: string;
  /** Optional attribution source (e.g., topic name, concept area) */
  attribution?: string;
}

export interface ProseBlockData extends BaseBlockData {
  blockType: 'prose';
  /** 1-4 paragraphs of explanatory narrative text */
  paragraphs: string[];
  /** Optional inline figure with text-wrap layout */
  figure?: {
    imageBase64: string;
    /** As on the hero image: a thing we have not drawn, shown by its stored picture once there is one. */
    pictureWord?: string;
    caption: string;
    altText: string;
    placement: 'left' | 'right';
  };
  /** Optional inset key facts — rendered as a floating card with Pretext text reflow */
  insetFacts?: {
    facts: Array<{ icon: string; text: string }>;
    placement: 'left' | 'right';
  };
  /**
   * Layout hint — controls how text is visually arranged.
   *   - 'flow' (default): standard paragraphs or text-around-figure
   *   - 'masonry': paragraphs rendered as a masonry card grid (pretext height prediction)
   *   - 'columns': force multi-column layout regardless of width
   */
  layout?: 'flow' | 'masonry' | 'columns';
  /** Whether to animate lines appearing one at a time on scroll */
  reveal?: boolean;
}

// ── Evaluable Blocks ────────────────────────────────────────────────

export interface MultipleChoiceBlockData extends BaseBlockData {
  blockType: 'multiple-choice';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  /**
   * Picture stand-ins for the options, index-aligned with `options`. Generated
   * for pre-reader (K) audiences so the child answers by picture, not by
   * decoding the label (reader-fit rule 3). Optional / back-compatible.
   */
  optionEmojis?: string[];
  /** Which display block this question relates to (for cross-referencing) */
  relatedBlockId?: string;
}

// ── Phase 2 Blocks (reserved interfaces) ────────────────────────────

export interface TimelineBlockData extends BaseBlockData {
  blockType: 'timeline';
  /** Events in TRUE chronological order — this ordering is the answer key for 'order' mode. */
  events: Array<{
    date: string;
    title: string;
    description: string;
  }>;
  /**
   * 'static' (default) = display timeline; 'order' = events are shuffled and the
   * student reconstructs the sequence (evaluable). Set by generator CODE from the
   * eval mode (apply/analyze), never by the LLM.
   */
  interactionMode?: 'static' | 'order';
}

export interface FillInBlankBlockData extends BaseBlockData {
  blockType: 'fill-in-blank';
  sentence: string;
  blankIndex: number;
  correctAnswer: string;
  wordBank: string[];
}

export interface CompareContrastBlockData extends BaseBlockData {
  blockType: 'compare-contrast';
  /** Point→item assignment is the answer key for 'sort' mode. */
  itemA: { title: string; points: string[] };
  itemB: { title: string; points: string[] };
  /**
   * 'static' (default) = side-by-side display; 'sort' = points arrive pooled and
   * shuffled, the student assigns each to the right item (evaluable). Set by
   * generator CODE from the eval mode (recall+), never by the LLM.
   */
  interactionMode?: 'static' | 'sort';
}

export interface DiagramBlockData extends BaseBlockData {
  blockType: 'diagram';
  imageBase64: string;
  caption: string;
  altText: string;
  /** A drawing by the author, instead of `imageBase64`. Its labels carry positions the author gave, and code grades them. */
  svg?: string;
  /** With `svg`: what the author says the drawing must make visible. Never shown; a blind reader checks the picture against it. */
  shows?: string;
  /** 'explore' = AI places labels, student clicks to learn; 'label' = student drags labels, LLM evaluates */
  interactionMode: 'explore' | 'label';
  labels: Array<{
    id: string;
    text: string;
    description: string;
    /** Percentage-based position (0-100). On an image: 'explore' only, placed by a vision model. On a drawing: always, from the author. */
    position?: { x: number; y: number };
  }>;
  /** Context for LLM evaluation in 'label' mode */
  learningObjective?: string;
}

export interface MiniSimBlockData extends BaseBlockData {
  blockType: 'mini-sim';
  /** Setup context — describes the experiment/scenario */
  scenario: string;
  /** 'toggle' = on/off binary; 'slider' = continuous range */
  controlType: 'toggle' | 'slider';
  /** Label displayed above the control */
  controlLabel: string;
  /** Toggle-specific labels (e.g., "Detector OFF" / "Detector ON") */
  toggleOffLabel?: string;
  toggleOnLabel?: string;
  /** Slider-specific config */
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  sliderUnit?: string;
  sliderDefault?: number;
  /** Each state maps a control value to an observable outcome.
   *  For toggles: exactly 2 states with condition "off" and "on".
   *  For sliders: 2-4 states with condition as "min-max" range strings (e.g., "0-33"). */
  states: Array<{
    condition: string;
    title: string;
    description: string;
    /** The "aha" insight — what this state reveals about the concept */
    keyObservation: string;
  }>;
  /** Optional prediction question asked BEFORE manipulation — makes the block evaluable.
   *  "What do you think will happen when X?" */
  prediction?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    /** Picture stand-ins for the prediction options, index-aligned with `options`.
     *  Generated for pre-reader lessons so a non-reader answers by picture. */
    optionEmojis?: string[];
  };
}

export interface ReflectionBlockData extends BaseBlockData {
  blockType: 'reflection';
  prompt: string;
}

// ── Hypothesis Lab ───────────────────────────────────────────────────
// Scientific-method scaffold. Student classifies factors from a scenario
// into independent variable (IV), dependent variable (DV), and controls
// held constant. Some factors are intentional distractors (irrelevant)
// that should remain in the pool — prevents shallow pattern matching
// where every chip must land in a zone.

export type HypothesisVariableRole = 'iv' | 'dv' | 'control' | 'irrelevant';

export interface HypothesisVariable {
  id: string;
  /** Short noun-phrase shown on the chip (e.g. "amount of water", "plant height") */
  label: string;
  /** Correct experimental role — the answer key */
  role: HypothesisVariableRole;
}

export interface HypothesisLabBlockData extends BaseBlockData {
  blockType: 'hypothesis-lab';
  /** 2-4 sentence experimental scenario in plain prose. MUST NOT pre-label
   *  which factor is IV/DV/control — that's the puzzle. */
  scenario: string;
  /** Optional instruction prompt — defaults to "Sort each factor into its role." */
  prompt?: string;
  /** Factors to classify. Must include exactly one 'iv', exactly one 'dv',
   *  at least one 'control', and may include up to 2 'irrelevant' distractors. */
  variables: HypothesisVariable[];
  /** Explanation shown after submission */
  explanation: string;
}

export interface PerspectiveAccount {
  id: string;
  /** Speaker name — historical figure or representative individual */
  name: string;
  /** Identity label that situates them — role, group, era, location */
  role: string;
  /** First-person narrative — 1-3 short paragraphs from this perspective */
  narrative: string[];
}

export interface PerspectivesBlockData extends BaseBlockData {
  blockType: 'perspectives';
  /** The shared event/topic each perspective speaks to — frames the comparison */
  eventDescription: string;
  /** 2-4 first-person accounts of the same event */
  perspectives: PerspectiveAccount[];
  /** Optional comprehension question — when present, the block is evaluable.
   *  Activates only after the student has viewed at least 2 perspectives. */
  comprehension?: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

// ── Union Type ──────────────────────────────────────────────────────

// ── Embedded drawer ─────────────────────────────────────────────────

/** An ungraded drawer primitive (catalog `drawer-*`) shown as a section: its own generator wrote `spec`, its registered component renders it. */
export interface DrawerBlockData extends BaseBlockData {
  blockType: 'drawer';
  drawerId: string;
  spec: unknown;
}

/** One section of the lesson's outline: a subtopic heading and the key ideas it must teach. */
export interface DeepDiveSection {
  heading: string;
  ideas: string[];
}

/** A generated display: a validated template from the display library, given this lesson's params. Ungraded. */
export interface GenDisplayBlockData extends BaseBlockData {
  blockType: 'display';
  displayId: string;
  /** The whole sandboxed page (React, the kit, the display, its params), built on the server. */
  html: string;
}

/** Real data as a bar, line or pie chart. Ungraded. */
export interface ChartBlockData extends BaseBlockData {
  blockType: 'chart';
  inset: ChartInset;
  /** Where the data comes from. */
  caption?: string;
  /** A question answered only by reading this chart. The author adds one when reading the chart is what to practise; the block is then evaluable. */
  patternCheck?: DataTableBlockData['patternCheck'];
}

/** Numbers placed on a line: order, distance, fractions, negatives, an interval. Ungraded. */
export interface NumberLineBlockData extends BaseBlockData {
  blockType: 'number-line';
  inset: NumberLineInset;
  caption?: string;
}

/** One term the lesson depends on, its meaning and an example. Ungraded. */
export interface DefinitionBlockData extends BaseBlockData {
  blockType: 'definition';
  inset: DefinitionBoxInset;
}

/** A text the student reads closely: a primary source, a poem, a letter, an excerpt. Ungraded. */
export interface PassageBlockData extends BaseBlockData {
  blockType: 'passage';
  inset: PassageInset;
  /** One sentence above the text: what to read it for. */
  intro?: string;
}

/** A solved problem shown one step at a time, each step with the reason for it. */
export interface WorkedExampleBlockData extends BaseBlockData {
  blockType: 'worked-example';
  /** The problem as posed. */
  problem: string;
  /** 2-6 steps in order: the work written down, and why that move. */
  steps: Array<{ work: string; reason: string }>;
  /** The result, stated after the last step. */
  answer: string;
  /**
   * Set by code at apply/analyze (evaluable): the student picks this step's work before it is shown. The options
   * are the real step and three errors a student makes there; steps after it stay hidden until it is answered.
   */
  tryStep?: { index: number; options: string[]; correctIndex: number; explanation: string };
}

/** The stages of a one-way process in order, from a start to an end. Ungraded. A cycle is `drawer-cycle-wheel`. */
export interface ProcessBlockData extends BaseBlockData {
  blockType: 'process';
  /** 3-6 stages in order. */
  stages: Array<{ icon: string; title: string; description: string }>;
}

/** A wrong idea students often hold, what is true instead, and the evidence. Ungraded. */
export interface MisconceptionBlockData extends BaseBlockData {
  blockType: 'misconception';
  /** The wrong idea, as a student would say it. */
  belief: string;
  /** What is true. */
  actually: string;
  /** Why: the evidence or reasoning that settles it. */
  why: string;
}

/** A picture drawn for this lesson (today the author's SVG; the kit's other displays fit the same field). Ungraded. */
export interface FigureBlockData extends BaseBlockData {
  blockType: 'figure';
  display: Display;
  caption: string;
  /** What the picture shows, in words: for screen readers and the tutor. */
  altText: string;
  /** On a drawing: what the author says it must make visible. Never shown; a blind reader checks the picture against it. */
  shows?: string;
}

/**
 * A check the student does on a kit answer surface (`service/agent-kit/surfaces.ts`): tap a part of a display (point),
 * pick, sort or order cards whose faces can be displays, build a set (make), or change a display until a goal holds
 * (set). The kit draws it and judges it. Always evaluable.
 */
export interface CheckBlockData extends BaseBlockData {
  blockType: 'check';
  item: SurfaceItem;
  /** Why the answer is right; shown after the student answers. */
  explanation: string;
}

/** A related question the learner can open below the lesson; it runs through the follow-up path. */
export interface SeeAlsoLink {
  label: string;
  question: string;
}

/**
 * One step of the walk-through a pre-reader gets when the lesson's thing is in the drawing library (Chris, 2026-12-28:
 * "image library only please", "she is not really walking through deep dive, im just clicking next"). Pip says `line`
 * (teach, then the question) while `lit` glows on the drawing; the child answers by tapping, and code judges the tap.
 * Every word and shape comes from the library (`things/views.json`, `things/partQuestions.ts`): no model, no drawing made.
 */
export interface WalkStepBlockData extends BaseBlockData {
  blockType: 'walk-step';
  /** teach: a part is shown and named, then tapped. job: a part already taught is found by what it does. which: tap the thing that has a part. */
  step: 'teach' | 'job' | 'which';
  /** The drawing the step is on (library id). On `which`, every drawing shown. */
  things: string[];
  /** The part lit while Pip teaches, or null. */
  lit: string | null;
  /** What Pip teaches before the question, in the library's words; empty on a step that only asks. */
  teach: string;
  /** The question, a direction a pre-reader can act on ("Tap the bucket."). */
  ask: string;
  /** The part's name, or on `which` the thing's id. */
  answer: string;
  /** The wrong parts (or things) on screen. */
  others: string[];
}

export type DeepDiveBlock =
  | HeroImageBlockData
  | KeyFactsBlockData
  | DataTableBlockData
  | PullQuoteBlockData
  | ProseBlockData
  | MultipleChoiceBlockData
  | TimelineBlockData
  | FillInBlankBlockData
  | CompareContrastBlockData
  | DiagramBlockData
  | MiniSimBlockData
  | PerspectivesBlockData
  | HypothesisLabBlockData
  | ReflectionBlockData
  | DrawerBlockData
  | GenDisplayBlockData
  | ChartBlockData
  | NumberLineBlockData
  | DefinitionBlockData
  | PassageBlockData
  | WorkedExampleBlockData
  | ProcessBlockData
  | MisconceptionBlockData
  | FigureBlockData
  | CheckBlockData
  | WalkStepBlockData;

// ── Evaluable block type guard ──────────────────────────────────────

export function isEvaluableBlock(block: DeepDiveBlock): block is MultipleChoiceBlockData | FillInBlankBlockData | DiagramBlockData | MiniSimBlockData | PerspectivesBlockData | HypothesisLabBlockData | WorkedExampleBlockData | CheckBlockData | WalkStepBlockData {
  if (block.blockType === 'multiple-choice' || block.blockType === 'fill-in-blank' || block.blockType === 'check' || block.blockType === 'walk-step') return true;
  if (block.blockType === 'worked-example') return !!(block as WorkedExampleBlockData).tryStep;
  if (block.blockType === 'diagram') return (block as DiagramBlockData).interactionMode === 'label';
  if (block.blockType === 'mini-sim') return !!(block as MiniSimBlockData).prediction;
  if (block.blockType === 'perspectives') return !!(block as PerspectivesBlockData).comprehension;
  if (block.blockType === 'hypothesis-lab') return true;
  return false;
}

// ── Agent debug (tester only) ───────────────────────────────────────

export interface DeepDiveAgentDebug {
  turns: number;
  seconds: number;
  deadline: 'none' | 'soft' | 'hard';
  /** The lesson shape the agent chose and the seeded candidates it chose from. */
  shape: string;
  shapeCandidates: string[];
  objective: string;
  /** Advisory checks still open when the lesson shipped. */
  advisories: string[];
  toolCalls: Array<{ turn: number; name: string; ms: number; ok: boolean; note?: string }>;
  /** Estimated spend of this lesson: every model call it made, images and drawers included. */
  cost: { usd: number; calls: number; byModel: Record<string, { calls: number; usd: number }> };
  /** Reviewer calls, images started, and images started for a block the agent then replaced or removed. */
  reviews: number;
  imagesStarted: number;
  imagesDiscarded: number;
  /** Each time a blind reader looked at a drawing: what it was meant to show, what the reader saw, what it sent back. */
  drawingLooks?: Array<{ turn: number; block: string; shows: string; seen: string | null; problems: string[]; error?: string }>;
  /** What the author did, step by step. */
  events?: KitEvent[];
}

// ── DeepDive Data (Top-Level) ───────────────────────────────────────

export interface DeepDiveData {
  title: string;
  subtitle: string;
  topic: string;
  gradeLevel: string;
  blocks: DeepDiveBlock[];
  /** Narrative arc description for AI tutor context */
  narrativeArc?: string;
  /** Wrapper layout strategy — controls how blocks are spatially arranged */
  layout?: WrapperLayout;
  /** The outline (agentic author): blocks carry `section`; the page shows a heading per section and a contents list. */
  sections?: DeepDiveSection[];
  /** Related questions shown under the lesson (agentic author); each opens new sections through the follow-up path. */
  seeAlso?: SeeAlsoLink[];
  /** Set by the agentic author (service/core/deep-dive-agent); absent on the staged pipeline. */
  agentDebug?: DeepDiveAgentDebug;
  /** A pre-reader's walk through library drawings (`deep-dive-agent/walk.ts`): every block is a `walk-step`. */
  walk?: { things: string[] };

  // Evaluation props (auto-injected by ManifestOrderRenderer)
  instanceId?: string;
  skillId?: string;
  subskillId?: string;
  objectiveId?: string;
  exhibitId?: string;
  onEvaluationSubmit?: (result: PrimitiveEvaluationResult<DeepDiveMetrics>) => void;
}
