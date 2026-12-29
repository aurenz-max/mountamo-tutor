/**
 * Knowledge Check Generator - Dedicated service for assessment problem generation
 *
 * Extracted from lessonService.ts as part of the registry refactoring.
 * This reduces context window requirements when adding new primitives.
 *
 * Supports 6 problem types:
 * - Multiple Choice
 * - True/False
 * - Fill in Blanks
 * - Categorization Activity
 * - Matching Activity
 * - Sequencing Activity
 */

import { Type, Schema } from "../aiProvider/aiTypes";
import { ai } from "../aiClient";
import { difficultyBand, resolveItemSpace } from '../itemSpace';
import { buildKcTierPrompt, checkTierShape, normalizeKcTier, type KcTier, type KcTierRequest } from './knowledgeCheckTier';
import { needsDrawnEvidence, preReaderReasons } from './preReaderEvidence';
import { thingsWithParts } from '../../things/lessonThings';
import { madeUpParts, realPartsChoiceRule, withRealParts } from '../pictures/realParts';
import { buildItemSpaceMcProblems } from './itemSpaceProblems';
import {
  ProblemType,
  ProblemData,
  MultipleChoiceProblemData,
  TrueFalseProblemData,
  FillInBlanksProblemData,
  CategorizationActivityProblemData,
  MatchingActivityProblemData,
  SequencingActivityProblemData,
  InsetType,
  Inset,
  KnowledgeCheckPlan,
  KnowledgeCheckVisualType,
  VisualPrimitive,
  K_STIMULUS_INSET_TYPES,
} from "../../types";
import { runKnowledgeCheckOrchestrator, type KcLessonObjective } from './generate-knowledge-check-orchestrator';
// The shared inset module (KC redesign P0): schema fragment + author guidance
// were duplicated here and in annotated-example; now one copy.
import { getInsetSchema, buildInsetPrompt } from '../insets';
// The code-owned plan skeleton + production items (KC redesign P2/P3).
import { planKnowledgeCheckSlots, type KcLegacySlot, type KcPlanSkeleton } from './knowledgeCheckPlan';
import { drawsWithEmoji, missingPictureReasons } from './missingPicture';
import { partPicturesFor } from './partPictureProblems';
import { buildProductionProblem } from './productionGenerator';
// Jev judges each generated problem; a failing one is redrawn once with the reviewer's notes.
import { reviewKnowledgeCheckSet, type ProblemReview, type ReviewLesson } from './reviewKnowledgeCheck';

// ============================================================================
// BLOOM'S TAXONOMY TIERS (IRT §6.8)
// ============================================================================

/**
 * Bloom's taxonomy-aligned cognitive tiers for adaptive difficulty.
 * Maps to IRT parameters: recall (β=1.5, a=1.6), apply (β=3.0, a=1.4),
 * analyze (β=4.5, a=1.6), evaluate (β=6.0, a=1.8).
 */
export type BloomsTier = 'recall' | 'apply' | 'analyze' | 'evaluate';

/**
 * Tier-specific prompt instructions injected into each generator.
 * Controls cognitive demand, distractor quality, and option count.
 */
const BLOOMS_TIER_PROMPTS: Record<BloomsTier, {
  label: string;
  questionGuidance: string;
  distractorGuidance: string;
  mcOptionCount: number;
}> = {
  recall: {
    label: 'Recall (Bloom\'s Tier 1, β=1.5)',
    questionGuidance:
      'Generate questions testing DIRECT RECALL of facts, definitions, or simple recognition. '
      + 'Questions should start with "What is...", "Which of the following is...", "Name the...", '
      + '"True or false: [simple factual statement]". '
      + 'Test whether the student can retrieve basic information from memory.',
    distractorGuidance:
      'Distractors should be CLEARLY WRONG to someone who studied the material. '
      + 'They may be related terms but should not require deep reasoning to eliminate. '
      + 'The correct answer should be unambiguous.',
    mcOptionCount: 4,
  },
  apply: {
    label: 'Apply (Bloom\'s Tier 2, β=3.0)',
    questionGuidance:
      'Generate questions that ask students to USE a concept, procedure, or rule to solve a concrete problem. '
      + 'Good patterns: "What happens when…", "Which step comes next if…", "A student measured X — what is Y?", '
      + '"Which example shows [concept] in action?". '
      + 'Ground questions in realistic, specific situations — not hypothetical thought experiments. '
      + 'Do NOT use phrases like "apply what you know" or "how would you use" — just pose the problem directly.',
    distractorGuidance:
      'Distractors should be PLAUSIBLE results of common procedural errors or misconceptions. '
      + 'Each wrong answer should represent a specific mistake a student might make '
      + '(e.g., forgetting a step, applying the wrong formula, confusing similar concepts).',
    mcOptionCount: 4,
  },
  analyze: {
    label: 'Analyze (Bloom\'s Tier 3, β=4.5)',
    questionGuidance:
      'Generate questions requiring ANALYSIS, comparison, or multi-step reasoning. '
      + 'Questions should start with "Why does...", "What would happen if...", "Compare...", '
      + '"What is the relationship between...", "Which factor most influences...". '
      + 'Test whether the student can break down concepts and identify relationships.',
    distractorGuidance:
      'ALL distractors must be HIGHLY PLAUSIBLE, representing common analytical errors. '
      + 'Each wrong answer should sound defensible at first glance but fail under careful analysis. '
      + 'Students who don\'t deeply understand should be drawn to specific distractors.',
    mcOptionCount: 5,
  },
  evaluate: {
    label: 'Evaluate (Bloom\'s Tier 4, β=6.0)',
    questionGuidance:
      'Generate questions requiring JUDGMENT between competing approaches or SYNTHESIS of multiple concepts. '
      + 'Questions should start with "Which approach is most effective for...", "Evaluate whether...", '
      + '"What is the strongest argument for...", "Given [complex scenario], which strategy would...". '
      + 'Test whether the student can make informed judgments based on deep understanding.',
    distractorGuidance:
      'Distractors must be GENUINELY DEFENSIBLE but ultimately inferior positions. '
      + 'Each wrong answer should represent a reasonable viewpoint that fails under expert scrutiny. '
      + 'The distinction between correct and incorrect should require nuanced understanding. '
      + 'Random guessing should be nearly impossible — students are drawn to plausible-looking answers.',
    mcOptionCount: 5,
  },
};

/**
 * Normalize a raw eval-mode pin into a single valid Bloom's tier.
 *
 * The `targetEvalMode` channel carries single | blend ('a|b') | mixed (see
 * resolveLessonEvalModes / evalMode/index.ts). Knowledge-check's single eval-mode
 * keys happen to equal the Bloom's tiers, but a blend, 'mixed', or any unknown value
 * is NOT a valid BLOOMS_TIER_PROMPTS key — blindly indexing with it throws.
 * Returns the first valid tier found, or undefined (→ open / un-tiered) for
 * mixed / unknown / empty input.
 */
function normalizeBloomsTier(raw?: string): BloomsTier | undefined {
  if (!raw) return undefined;
  for (const key of raw.split('|').map(k => k.trim())) {
    if (key in BLOOMS_TIER_PROMPTS) return key as BloomsTier;
  }
  return undefined;
}

/**
 * Build the Bloom's tier prompt section for injection into any generator.
 * Returns empty string when no tier is specified (backward compatible).
 */
function buildBloomsTierPrompt(tier?: BloomsTier): string {
  if (!tier) return '';
  const t = BLOOMS_TIER_PROMPTS[tier];
  if (!t) return '';
  return `
## ADAPTIVE DIFFICULTY CONSTRAINT (IRT calibration)
**Cognitive Level: ${t.label}**

### QUESTION COGNITIVE DEMAND
${t.questionGuidance}

### DISTRACTOR / WRONG-ANSWER QUALITY
${t.distractorGuidance}

IMPORTANT: Every question in this batch MUST be at the ${tier.toUpperCase()} cognitive level. Do NOT mix tiers.

### GRADE TAKES PRECEDENCE OVER TIER
This tier sets the KIND of thinking ONLY — it must NOT raise the reading level. Keep vocabulary, sentence length, and scenario complexity locked to the TARGET AUDIENCE grade band stated above, even at higher tiers. A higher tier means a harder JUDGMENT *for that grade* (e.g. "which truck is better for a small, crowded street — the big one or the small one?"), never harder WORDS or an adult scenario. Where the tier phrasing ("expert reasoning", "synthesis of multiple concepts", "mostly hard", "5 highly plausible options") conflicts with the grade band, the GRADE WINS: express the same cognitive move with grade-appropriate words, concrete and familiar contexts, and short sentences.
`;
}

/**
 * Grade bands in ascending developmental order (canonical keys from
 * normalizeGradeLevel). Used to make grade a real ceiling on structural load.
 */
const GRADE_BAND_ORDER = [
  'toddler', 'preschool', 'kindergarten', 'elementary',
  'middle-school', 'high-school', 'undergraduate', 'graduate', 'phd',
];

function gradeRank(gradeLevel?: string): number {
  const i = GRADE_BAND_ORDER.indexOf(gradeLevel ?? '');
  return i === -1 ? GRADE_BAND_ORDER.indexOf('elementary') : i;
}

/**
 * Grade governs structural load, not just the eval tier. A young student should
 * never face 5 defensible options just because the resolved tier is `evaluate`.
 * kindergarten & below → 3; elementary → 4; middle-school and up → tier's count.
 */
function maxOptionsForGrade(gradeLevel?: string): number {
  const r = gradeRank(gradeLevel);
  if (r <= GRADE_BAND_ORDER.indexOf('kindergarten')) return 3;
  if (r === GRADE_BAND_ORDER.indexOf('elementary')) return 4;
  return 5;
}

/**
 * Get MC option letters, capped by BOTH the tier and the grade band. The tier
 * proposes an option count (recall/apply=4, analyze/evaluate=5); the grade caps
 * it so early grades never exceed a developmentally sensible number.
 */
function getMcOptionLabels(tier?: BloomsTier, gradeLevel?: string): string[] {
  const tierCount = (tier && BLOOMS_TIER_PROMPTS[tier]?.mcOptionCount) || 4;
  const count = Math.max(2, Math.min(tierCount, maxOptionsForGrade(gradeLevel)));
  return ['A', 'B', 'C', 'D', 'E'].slice(0, count);
}

/**
 * Pre-reader grade keys (reader-fit PRE band). At these grades a student cannot
 * decode option labels, so MCQ options must be PICTURE-PRIMARY (each carries an
 * emoji) and the question must be short and self-contained (no reference to a
 * visual the generator does not produce). See reader-fit knowledge-check @ PRE.
 */
const PRE_READER_GRADE_KEYS = new Set(['toddler', 'preschool', 'kindergarten']);
function isPreReaderGradeKey(gradeLevel?: string): boolean {
  return PRE_READER_GRADE_KEYS.has(gradeLevel ?? '');
}

/**
 * Problem types a pre-reader can actually complete. matching/categorization/
 * sequencing/fill_in_blanks/short_answer/scenario are text-column, drag, or
 * typing shapes = WRONG-BAND at PRE, so at K we floor the type to a
 * picture-primary MCQ (or an already-spoken true/false). reader-fit routing fix.
 */
const PRE_READER_PROBLEM_TYPES = new Set<ProblemType>(['multiple_choice', 'true_false']);

/**
 * PRE-band palette injected into the MCQ prompt at pre-reader grades. Forces
 * picture-primary options and forbids the phantom-visual references the census
 * caught ("the box", "the picture below", "the math sentence below").
 */
const preReaderMcPalette = (insetType?: InsetType): string => `
## PRE-READER (KINDERGARTEN) PALETTE — MANDATORY
This question is READ ALOUD to a 5-year-old who CANNOT read. Obey ALL rules:
- The QUESTION is at most 12 words, one short spoken sentence.
${insetType
    ? `- The ONLY picture on screen is the ${insetType} rendered above the question (the "inset"). The question may refer to it plainly ("on the number line") and MUST be unanswerable without it. Do NOT reference any OTHER picture, diagram, box, or "below/here".`
    : `- Do NOT reference any picture, diagram, chart, box, or "below/above/here" — NO
  visual is shown on screen. The ONLY picture is the emoji on each option. Never
  ask about a number line, a hop, a "landing" spot, or anything the child would
  have to see.`}
- Each option is a single concrete, picturable thing (1-3 words) that a
  kindergartner knows.
- The child must be able to work the answer out from what they already know or
  what is drawn. Never ask how long, big, or heavy something is in units unless
  the things are drawn; for "which needs more / is easier", say every condition
  (the same load, the same size) so exactly one option is right.
- Provide an "emoji" for EVERY option — one obvious emoji that depicts that
  option (e.g. cat → 🐱, hat → 🎩, dog → 🐶, three → 3️⃣). Emoji is REQUIRED.
  The child chooses by the picture, so it must show that thing, never a
  neighbouring object (a wheel for a doorknob) or a hand gesture standing for a
  number of something else. If no emoji shows an option, choose another option.
- Never state, spell, or describe the answer inside the question (no "the shape
  with 3 sides" when the answer is triangle).
- For sound/rhyme/phonics topics, options must be picturable OBJECTS with emoji,
  never letters or slash-notation.`;

// ============================================================================
// INSET SCHEMAS (Rich inline content generated atomically with problems)
// ============================================================================

// The schema fragment + author guidance moved to the shared module
// (service/insets — KC redesign P0, 2026-09-05). getInsetSchema / buildInsetPrompt
// keep their optional signatures; the implementation is imported above.

/**
 * Inject the inset schema property into a problem schema.
 * Mutates the schema's properties and required arrays.
 */
function injectInsetIntoSchema(
  problemSchema: Schema,
  insetType?: InsetType
): void {
  const insetSchema = getInsetSchema(insetType);
  if (!insetSchema || !problemSchema.properties) return;

  (problemSchema.properties as Record<string, Schema>)['inset'] = insetSchema;
  // Don't add to required — the model must produce it when instructed but schema flexibility helps
}

/**
 * Extract and type the inset from a raw AI response problem object.
 * Returns undefined if no inset data present.
 */
function extractInset(raw: any, insetType?: InsetType): Inset | undefined {
  if (!insetType || !raw.inset) return undefined;
  return {
    ...raw.inset,
    insetType: insetType, // Ensure type is set even if the model omits it
  } as Inset;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Convert grade level to descriptive educational context for prompts
 */
const getGradeLevelContext = (gradeLevel: string, preciseGrade?: string): string => {
  if (preciseGrade === '1') {
    return 'Grade 1 emerging readers (ages 6-7) - Use familiar words, one short sentence at a time, one concept per problem, and concrete examples. The student can read short text independently but should not decode multi-clause scenarios.';
  }
  const contexts: Record<string, string> = {
    'toddler': 'toddlers (ages 1-3) - Use very simple language, basic concepts, concrete examples, and playful engagement. Focus on sensory experiences and foundational learning.',
    'preschool': 'preschool children (ages 3-5) - Use simple sentences, colorful examples, storytelling, and hands-on concepts. Build curiosity and wonder.',
    'kindergarten': 'kindergarten students (ages 5-6) - Use clear language, relatable examples, foundational skills, and engaging visuals. Encourage exploration and basic problem-solving.',
    'elementary': 'elementary students (grades 1-5) - Use age-appropriate vocabulary, concrete examples, structured learning objectives, and interactive elements. Build fundamental understanding.',
    'middle-school': 'middle school students (grades 6-8) - Use more complex vocabulary, abstract concepts, real-world applications, and critical thinking opportunities. Encourage deeper analysis.',
    'high-school': 'high school students (grades 9-12) - Use advanced vocabulary, sophisticated concepts, academic rigor, and college-prep content. Foster analytical and creative thinking.',
    'undergraduate': 'undergraduate college students - Use academic language, theoretical frameworks, research-based content, and interdisciplinary connections. Promote scholarly engagement.',
    'graduate': 'graduate students (Master\'s level) - Use specialized terminology, advanced theoretical concepts, research methodologies, and professional applications. Encourage critical scholarship.',
    'phd': 'doctoral students and researchers - Use expert-level terminology, cutting-edge research, theoretical depth, and scholarly discourse. Foster original thinking and research contributions.'
  };

  return contexts[gradeLevel] || contexts['elementary'];
};

type GradeOneProblemShape =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_in_blanks'
  | 'matching_activity'
  | 'categorization_activity'
  | 'sequencing_activity';

/** Precise Grade-1 constraints are deliberately presentation-neutral: unlike K,
 *  they do not floor problem types or turn the whole surface picture-primary. */
function buildGradeOneReaderPrompt(
  preciseGrade: string | undefined,
  shape: GradeOneProblemShape,
): string {
  if (preciseGrade !== '1') return '';
  const shapeRule: Record<GradeOneProblemShape, string> = {
    multiple_choice: 'Question: at most 16 words and one clause. Each option: 1-5 words. Use 3-4 options.',
    true_false: 'Statement: at most 16 words and one clause.',
    fill_in_blanks: 'Use exactly ONE blank in one sentence of at most 16 words. Word bank: 3-4 short words.',
    matching_activity: 'Use exactly 3 pairs. Prompt: at most 8 words. Each side: 1-3 words.',
    categorization_activity: 'Use exactly 2 categories and 4-6 items. Instruction: at most 8 words. Each label: 1-3 words.',
    sequencing_activity: 'Use 3-4 steps. Instruction: at most 8 words. Each step: 1-4 words.',
  };
  return `
## PRECISE GRADE 1 / EMERGING READER — HARD CONSTRAINT
The learner is in Grade 1, not the broad grades 1-5 elementary average.
- Use familiar, decodable words and ONE short sentence/instruction at a time.
- No semicolons, parenthetical explanations, stacked conditions, or multi-clause scenarios.
- Test ONE concept and ONE reasoning move. Analyze/evaluate means compare or judge concrete evidence, not read more text.
- ${shapeRule[shape]}
- Rationale: at most two short sentences; teachingNote and successCriteria do not add student-facing reading load.
`;
}

function injectVisualFields(
  problemSchema: Schema,
  visualType?: KnowledgeCheckVisualType,
): void {
  if (!visualType || !problemSchema.properties) return;
  const properties = problemSchema.properties as Record<string, Schema>;
  const required = (problemSchema.required ??= []);
  const add = (name: string, schema: Schema) => {
    properties[name] = schema;
    required.push(name);
  };

  if (visualType === 'object-collection') {
    add('visualInstruction', { type: Type.STRING, description: 'Short optional caption for the visible picture key; use an empty string when the question is sufficient.' });
    for (let i = 0; i < 3; i++) {
      add(`visualItem${i}Name`, { type: Type.STRING, description: `Visible object/symbol ${i + 1} short name` });
      add(`visualItem${i}Icon`, { type: Type.STRING, description: `ONE distinct emoji that visibly depicts object/symbol ${i + 1}` });
      add(`visualItem${i}Count`, { type: Type.NUMBER, description: `How many copies of object/symbol ${i + 1} to render (1-6)` });
    }
    return;
  }

  add('visualLeftLabel', { type: Type.STRING, description: 'Left scene label, 1-3 words (for example Before)' });
  add('visualLeftName', { type: Type.STRING, description: 'Left visible scene/object short name' });
  add('visualLeftIcon', { type: Type.STRING, description: 'ONE emoji depicting the left scene/object' });
  add('visualRightLabel', { type: Type.STRING, description: 'Right scene label, 1-3 words (for example After)' });
  add('visualRightName', { type: Type.STRING, description: 'Right visible scene/object short name' });
  add('visualRightIcon', { type: Type.STRING, description: 'ONE distinct emoji depicting the right scene/object' });
}

function buildVisualPrompt(visualType?: KnowledgeCheckVisualType): string {
  if (!visualType) return '';
  if (visualType === 'object-collection') {
    return `
## REQUIRED VISUAL: OBJECT COLLECTION
The response schema has exactly 3 flat visualItem fields. Fill every name/icon/count.
The three DISTINCT emojis are the evidence shown above the question (for example a map key or coin groups).
Ask a question that requires LOOKING at those rendered symbols/objects. Never replace an emoji with prose such as "a green tree icon". Keep each count from 1-6.
`;
  }
  return `
## REQUIRED VISUAL: COMPARISON PANEL
Fill both flat scene records (left label/name/icon and right label/name/icon).
The two DISTINCT emojis are rendered side by side above the question. Ask about the visible before/after or comparison; never merely describe the promised pictures in text.
`;
}

function extractVisual(
  raw: Record<string, unknown>,
  visualType?: KnowledgeCheckVisualType,
): VisualPrimitive | undefined {
  const text = (key: string) => typeof raw[key] === 'string' ? raw[key].trim() : '';
  if (!visualType) return undefined;
  if (visualType === 'object-collection') {
    const items = [0, 1, 2].map((i) => ({
      name: text(`visualItem${i}Name`),
      icon: text(`visualItem${i}Icon`),
      count: Math.max(1, Math.min(6, Math.round(Number(raw[`visualItem${i}Count`]) || 1))),
    }));
    if (items.some((item) => !item.name || !item.icon)) return undefined;
    if (new Set(items.map((item) => item.icon)).size !== items.length) return undefined;
    return {
      type: 'object-collection',
      data: {
        instruction: text('visualInstruction') || undefined,
        items,
        layout: 'row',
      },
    };
  }

  const left = { label: text('visualLeftLabel'), name: text('visualLeftName'), icon: text('visualLeftIcon') };
  const right = { label: text('visualRightLabel'), name: text('visualRightName'), icon: text('visualRightIcon') };
  if (Object.values(left).some((v) => !v) || Object.values(right).some((v) => !v)) return undefined;
  if (left.icon === right.icon) return undefined;
  return {
    type: 'comparison-panel',
    data: {
      panels: [
        { label: left.label, collection: { items: [{ name: left.name, icon: left.icon, count: 1 }], layout: 'row' } },
        { label: right.label, collection: { items: [{ name: right.name, icon: right.icon, count: 1 }], layout: 'row' } },
      ],
    },
  };
}

// ============================================================================
// MULTIPLE CHOICE PROBLEMS
// ============================================================================

/**
 * Generate multiple choice problems for KnowledgeCheck component
 * Following the problem registry architecture from KNOWLEDGE_CHECK_SYSTEM.md
 */
export const generateMultipleChoiceProblems = async (
  topic: string,
  gradeLevel: string,
  count: number = 1,
  context?: string,
  bloomsTier?: BloomsTier,
  insetType?: InsetType,
  preciseGrade?: string,
  visualType?: KnowledgeCheckVisualType,
  tier?: KcTierRequest,
): Promise<MultipleChoiceProblemData[]> => {
  const gradeLevelContext = getGradeLevelContext(gradeLevel, preciseGrade);
  const optionLabels = getMcOptionLabels(bloomsTier, gradeLevel);
  const optionCount = optionLabels.length;
  const isPreReader = isPreReaderGradeKey(gradeLevel);

  const optionProps: Record<string, Schema> = {
    id: { type: Type.STRING, description: `Option letter (${optionLabels.join(', ')})` },
    text: { type: Type.STRING, description: "Option text" },
  };
  if (isPreReader) {
    // Picture-primary at K: every option carries an emoji the pre-reader taps.
    optionProps.emoji = { type: Type.STRING, description: 'ONE emoji that depicts this option (e.g. cat → 🐱). Required.' };
  }
  // Support levers (handoff 25): which wrong options a learner who half-understood would rule out.
  optionProps.distance = {
    type: Type.STRING,
    enum: ['key', 'near', 'far'],
    description: '"key" for the correct option. A wrong option: "near" if it is a tempting mistake (same kind of thing, a '
      + 'common error), "far" if a learner who understood the question even a little would rule it out.',
  };
  // A picture of what the question is about, for recall/apply only (the `cue_picture` lever), never on symbol menus.
  const wantsCue = (!bloomsTier || bloomsTier === 'recall' || bloomsTier === 'apply') && insetType !== 'katex';

  const multipleChoiceSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      problems: {
        type: Type.ARRAY,
        description: `Array of ${count} multiple choice problems`,
        items: {
          type: Type.OBJECT,
          properties: {
            id: {
              type: Type.STRING,
              description: "Unique identifier (e.g., 'mc_1', 'mc_2')"
            },
            difficulty: {
              type: Type.STRING,
              enum: ["easy", "medium", "hard"],
              description: "Problem difficulty level"
            },
            question: {
              type: Type.STRING,
              description: "The multiple choice question"
            },
            options: {
              type: Type.ARRAY,
              description: `Array of ${optionCount} answer options`,
              minItems: String(optionCount),
              maxItems: String(optionCount),
              items: {
                type: Type.OBJECT,
                properties: optionProps,
                required: isPreReader ? ["id", "text", "emoji", "distance"] : ["id", "text", "distance"]
              }
            },
            correctOptionId: {
              type: Type.STRING,
              description: `The correct option ID (${optionLabels.join(', ')})`
            },
            rationale: {
              type: Type.STRING,
              description: "Detailed explanation of the correct answer and why it's correct (2-3 sentences)"
            },
            teachingNote: {
              type: Type.STRING,
              description: "Optional teaching tip or additional context for educators (can be empty string)"
            },
            successCriteria: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Learning objectives this problem assesses (1-3 criteria)"
            }
          },
          required: ["id", "difficulty", "question", "options", "correctOptionId", "rationale", "teachingNote", "successCriteria"]
        }
      }
    },
    required: ["problems"]
  };

  // Inject inset schema into each problem item when insetType is specified
  const itemSchema = (multipleChoiceSchema.properties as any).problems.items;
  injectInsetIntoSchema(itemSchema, insetType);
  injectVisualFields(itemSchema, visualType);
  if (wantsCue) {
    const props = itemSchema.properties as Record<string, Schema>;
    props.cuePicture = { type: Type.STRING, description: '1-2 emoji picturing what the QUESTION is about (its subject or setting). '
      + 'Never the correct answer, any option, or a hint at why the answer is right. Empty string when the answer is a number, '
      + 'the question is about words or sentences themselves, or no picture helps.' };
    props.cueShows = { type: Type.STRING, description: '2-5 words naming what cuePicture shows (empty when cuePicture is empty). '
      + 'Must not contain the words of any option.' };
    itemSchema.required.push('cuePicture', 'cueShows');
  }

  // Add optionFormat to schema when katex inset (options may also be LaTeX)
  if (insetType === 'katex') {
    (itemSchema.properties as Record<string, Schema>)['optionFormat'] = {
      type: Type.STRING,
      enum: ['text', 'katex'],
      description: 'Set to "katex" if answer options contain LaTeX expressions, otherwise "text"',
    };
  }

  const bloomsPrompt = buildBloomsTierPrompt(bloomsTier);
  const insetPrompt = buildInsetPrompt(insetType);
  const visualPrompt = buildVisualPrompt(visualType);
  const readerFitPrompt = buildGradeOneReaderPrompt(preciseGrade, 'multiple_choice');

  const prompt = `You are an expert educational assessment designer creating multiple choice questions for a knowledge check.

TOPIC: ${topic}
TARGET AUDIENCE: ${gradeLevelContext}
${context ? `ADDITIONAL CONTEXT: ${context}\n` : ''}
NUMBER OF PROBLEMS: ${count}
${bloomsPrompt}${readerFitPrompt}${buildKcTierPrompt(tier, 'multiple_choice', gradeLevel, preciseGrade, optionCount)}${insetPrompt}${visualPrompt}${isPreReader ? preReaderMcPalette(insetType) : ''}
## Your Mission:
Create ${count} high-quality multiple choice question${count > 1 ? 's' : ''} that effectively assess understanding of "${topic}".${insetType ? `\nEach problem MUST include an "inset" object with rich inline content (type: "${insetType}") that the question directly references.` : ''}${visualType ? `\nEach problem MUST populate the schema's flat ${visualType} fields; the rendered visual is the evidence the question asks about.` : ''}

## Quality Standards:

### 1. QUESTION DESIGN
- Write clear, unambiguous questions appropriate for the grade level
- Focus on conceptual understanding, not just memorization
- Use age-appropriate vocabulary and sentence structure
- Questions should test genuine comprehension, not trick students

### 2. ANSWER OPTIONS
- Provide exactly ${optionCount} options labeled ${optionLabels.join(', ')}
- Make all distractors (wrong answers) plausible
- Avoid "all of the above" or "none of the above" options
- Ensure options are parallel in structure and length
- Mix up the position of the correct answer (don't always make it B or C)
- Tag every option's "distance": "key" on the correct one; each wrong one "near" (tempting) or "far" (easy to rule out).
  Include at least one "far" option when there are 3 or more options.${wantsCue ? `
- "cuePicture": 1-2 emoji of what the question is ABOUT, so a learner who is stuck understands what is asked.
  It must NOT picture the answer or any option (question "Which animal makes honey?": 🍯 is fine, 🐝 is not).
  Leave it empty when the answer is a number, when the question is about words, letters or sentences themselves,
  or when the picture would hint at why the answer is right.` : ''}

### 3. DIFFICULTY PROGRESSION
${count > 1 ? `- Start with easier questions, build to harder ones
- Balance difficulty: some easy, some medium, some hard` : '- Set appropriate difficulty for the topic and grade level'}

### 4. RATIONALE (Most Important!)
- Explain WHY the correct answer is right (not just repeating it)
- Connect to broader concepts or principles
- Address common misconceptions if relevant
- Use encouraging, educational language
- 2-3 sentences that genuinely teach

### 5. TEACHING NOTE
- Provide optional pedagogical context or teaching strategies
- Suggest connections to other concepts
- Highlight common student difficulties
- Can be empty if no special note needed

### 6. SUCCESS CRITERIA
- List 1-3 specific learning objectives this problem assesses
- Use action verbs (identify, explain, apply, analyze, etc.)
- Make criteria measurable and specific to the problem

Now generate ${count} problem${count > 1 ? 's' : ''}.`;

  try {
    const response = await ai.models.generateContent({
      model: "smart",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: multipleChoiceSchema,
      },
    });

    if (!response.text) throw new Error("No content generated");
    const data = JSON.parse(response.text);

    const problems = data.problems.map((problem: any) => {
      const visual = extractVisual(problem, visualType);
      if (visualType && !visual) {
        throw new Error(`[Knowledge Check] Planned ${visualType} was missing required picture fields`);
      }
      const { options, correctOptionId } = uniqueOptionIds(mathSymbolOptions(problem.options, problem.correctOptionId), problem.correctOptionId, optionLabels);
      return {
        type: 'multiple_choice' as const,
        id: problem.id,
        difficulty: problem.difficulty,
        gradeLevel: gradeLevel,
        question: problem.question,
        options,
        correctOptionId,
        rationale: problem.rationale,
        teachingNote: problem.teachingNote,
        successCriteria: problem.successCriteria,
        ...(extractInset(problem, insetType) ? { inset: extractInset(problem, insetType) } : {}),
        ...(visual ? { visual } : {}),
        ...(problem.optionFormat === 'katex' ? { optionFormat: 'katex' as const } : {}),
        ...(wantsCue && problem.cuePicture?.trim() && problem.cueShows?.trim()
          ? { cue: { picture: problem.cuePicture.trim(), shows: problem.cueShows.trim() } } : {}),
      };
    });

    console.log('Multiple Choice Generated from dedicated service:', {
      topic,
      count: problems.length,
      hasInsets: problems.some((p: any) => p.inset),
    });

    return problems;
  } catch (error) {
    console.error("Multiple choice problem generation error:", error);
    throw error;
  }
};

const MATH_SYMBOLS = ['<', '>', '=', '+', '−', '×', '÷'];
const SYMBOL_ALIASES: Record<string, string> = { '-': '−', '–': '−', x: '×', '*': '×', '/': '÷' };
const asSymbol = (text: unknown) => {
  const t = String(text ?? '').trim();
  const sym = SYMBOL_ALIASES[t] ?? t;
  return MATH_SYMBOLS.includes(sym) || ['≤', '≥', '≠'].includes(sym) ? sym : null;
};

/**
 * When the key is one math symbol (47 __ 74: "<"), every wrong option must be a math symbol too. The model
 * filled far options with any glyph ("十", "हू", 8.1c), which no learner weighs against "<"; a wrong option
 * that is not a math symbol is replaced with one the set does not use yet, keeping its distance tag.
 */
export function mathSymbolOptions<O extends { id: string; text?: string }>(options: O[], correctOptionId: string): O[] {
  if (!Array.isArray(options)) return options;
  const key = options.find((o) => o.id === correctOptionId);
  if (!key || !asSymbol(key.text)) return options;
  const used = new Set(options.map((o) => asSymbol(o.text)).filter(Boolean));
  const spare = MATH_SYMBOLS.filter((m) => !used.has(m));
  let replaced = 0;
  const out = options.map((o) => {
    if (o === key || asSymbol(o.text)) return o;
    const next = spare.shift();
    if (!next) return o;
    replaced++;
    return { ...o, text: next };
  });
  if (replaced) console.warn(`[Knowledge Check] ${replaced} non-symbol option(s) on a symbol question replaced with math symbols`);
  return out;
}

/**
 * Two options sharing an id make the key ambiguous: a tap on either is graded correct (seen at K: "A" on both
 * Water and Rocks). Ids are re-lettered by position and the key follows the one option tagged `distance: key`.
 * With no single key tag the set is left as generated and the oracle's answer-key check catches it.
 */
export function uniqueOptionIds(
  options: Array<{ id: string; distance?: string }>, correctOptionId: string, labels: string[],
): { options: any[]; correctOptionId: string } {
  if (!Array.isArray(options) || new Set(options.map((o) => o.id)).size === options.length) return { options, correctOptionId };
  const keys = options.filter((o) => o.distance === 'key');
  if (keys.length !== 1) return { options, correctOptionId };
  const relettered = options.map((o, i) => ({ ...o, id: labels[i] ?? String.fromCharCode(65 + i) }));
  console.warn(`[Knowledge Check] duplicate option ids ${options.map((o) => o.id).join(',')} re-lettered; key from distance tag`);
  return { options: relettered, correctOptionId: relettered[options.indexOf(keys[0])].id };
}

// ============================================================================
// TRUE/FALSE PROBLEMS
// ============================================================================

/**
 * Generate true/false problems for KnowledgeCheck component
 */
export const generateTrueFalseProblems = async (
  topic: string,
  gradeLevel: string,
  count: number = 1,
  context?: string,
  bloomsTier?: BloomsTier,
  insetType?: InsetType,
  preciseGrade?: string,
  _visualType?: KnowledgeCheckVisualType,
  tier?: KcTierRequest,
): Promise<TrueFalseProblemData[]> => {
  const gradeLevelContext = getGradeLevelContext(gradeLevel, preciseGrade);

  const trueFalseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      problems: {
        type: Type.ARRAY,
        description: `Array of ${count} true/false problems`,
        items: {
          type: Type.OBJECT,
          properties: {
            id: {
              type: Type.STRING,
              description: "Unique identifier (e.g., 'tf_1', 'tf_2')"
            },
            difficulty: {
              type: Type.STRING,
              enum: ["easy", "medium", "hard"],
              description: "Problem difficulty level"
            },
            statement: {
              type: Type.STRING,
              description: "A clear declarative statement that is either true or false"
            },
            correct: {
              type: Type.BOOLEAN,
              description: "Whether the statement is true (true) or false (false)"
            },
            rationale: {
              type: Type.STRING,
              description: "Detailed explanation of why the statement is true or false, addressing potential misconceptions (2-3 sentences)"
            },
            teachingNote: {
              type: Type.STRING,
              description: "Optional teaching tip, real-world connection, or common student misconception to address (can be empty string)"
            },
            successCriteria: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Learning objectives this problem assesses (1-3 criteria)"
            }
          },
          required: ["id", "difficulty", "statement", "correct", "rationale", "teachingNote", "successCriteria"]
        }
      }
    },
    required: ["problems"]
  };

  // Inject inset schema into each problem item
  const tfItemSchema = (trueFalseSchema.properties as any).problems.items;
  injectInsetIntoSchema(tfItemSchema, insetType);

  const bloomsPrompt = buildBloomsTierPrompt(bloomsTier);
  const insetPrompt = buildInsetPrompt(insetType);
  const readerFitPrompt = buildGradeOneReaderPrompt(preciseGrade, 'true_false');
  const tierPrompt = buildKcTierPrompt(tier, 'true_false', gradeLevel, preciseGrade);

  const prompt = `You are an expert educational assessment designer creating true/false questions for a knowledge check.

TOPIC: ${topic}
TARGET AUDIENCE: ${gradeLevelContext}
${context ? `ADDITIONAL CONTEXT: ${context}\n` : ''}
NUMBER OF PROBLEMS: ${count}
${bloomsPrompt}${readerFitPrompt}${tierPrompt}${insetPrompt}
## Your Mission:
Create ${count} high-quality true/false statement${count > 1 ? 's' : ''} that effectively assess understanding of "${topic}".${insetType ? `\nEach problem MUST include an "inset" object with rich inline content (type: "${insetType}") that the statement directly references.` : ''}

## Quality Standards:

### 1. STATEMENT DESIGN
- Write clear, unambiguous declarative statements
- Each statement should be definitively true or false (no "sometimes" or "maybe")
- Focus on important concepts, not trivial facts
- Avoid trick questions or overly complex wording
- Use age-appropriate vocabulary and sentence structure
- Avoid absolute words like "always," "never," "all," "none" unless genuinely accurate

### 2. BALANCE TRUE AND FALSE
${count > 1 ? `- Mix true and false statements roughly equally
- Don't create patterns (e.g., T, F, T, F or all true)
- Randomize the distribution naturally` : '- Make it either true or false based on what best assesses understanding'}

### 3. MISCONCEPTION TARGETING
- Target common student misconceptions with false statements
- Use false statements that reflect plausible but incorrect thinking
- Avoid obscure or trick false statements
- True statements should reinforce key accurate understandings

### 4. RATIONALE (Most Important!)
- Explain WHY the statement is true or false
- For FALSE statements: explain what makes it false AND what the truth is
- For TRUE statements: explain what makes it accurate and important
- Address any misconceptions the statement targets
- Use clear, educational language
- 2-3 sentences that genuinely teach

Now generate ${count} problem${count > 1 ? 's' : ''}.`;

  try {
    const response = await ai.models.generateContent({
      model: "fast",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: trueFalseSchema,
      },
    });

    if (!response.text) throw new Error("No content generated");
    const data = JSON.parse(response.text);

    const problems = data.problems.map((problem: any) => ({
      type: 'true_false' as const,
      id: problem.id,
      difficulty: problem.difficulty,
      gradeLevel: gradeLevel,
      statement: problem.statement,
      correct: problem.correct,
      rationale: problem.rationale,
      teachingNote: problem.teachingNote,
      successCriteria: problem.successCriteria,
      ...(extractInset(problem, insetType) ? { inset: extractInset(problem, insetType) } : {}),
    }));

    console.log('True/False Generated from dedicated service:', {
      topic,
      count: problems.length,
      hasInsets: problems.some((p: any) => p.inset),
    });

    return problems;
  } catch (error) {
    console.error("True/false problem generation error:", error);
    throw error;
  }
};

// ============================================================================
// FILL IN BLANKS PROBLEMS
// ============================================================================

/**
 * Generate fill in blanks problems for KnowledgeCheck component
 */
export const generateFillInBlanksProblems = async (
  topic: string,
  gradeLevel: string,
  count: number = 1,
  context?: string,
  bloomsTier?: BloomsTier,
  insetType?: InsetType,
  preciseGrade?: string,
  _visualType?: KnowledgeCheckVisualType,
  tier?: KcTierRequest,
): Promise<FillInBlanksProblemData[]> => {
  const gradeLevelContext = getGradeLevelContext(gradeLevel, preciseGrade);

  const fillInBlanksSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      problems: {
        type: Type.ARRAY,
        description: `Array of ${count} fill in blanks problems`,
        items: {
          type: Type.OBJECT,
          properties: {
            id: {
              type: Type.STRING,
              description: "Unique identifier (e.g., 'fib_1', 'fib_2')"
            },
            difficulty: {
              type: Type.STRING,
              enum: ["easy", "medium", "hard"],
              description: "Problem difficulty level - Easy: 1 blank, Medium: 2 blanks, Hard: 3 blanks"
            },
            textWithBlanks: {
              type: Type.STRING,
              description: "Complete sentence or passage with blanks marked as [blank_1], [blank_2], etc. The blanks should test key vocabulary or concepts."
            },
            blanks: {
              type: Type.ARRAY,
              description: preciseGrade === '1'
                ? "Exactly one blank definition for [blank_1]."
                : "Array of blank definitions, one for each [blank_N] in the text. Easy should have 1 blank, Medium 2 blanks, Hard 3 blanks.",
              ...(preciseGrade === '1' ? { minItems: "1", maxItems: "1" } : {}),
              items: {
                type: Type.OBJECT,
                properties: {
                  id: {
                    type: Type.STRING,
                    description: "Blank identifier matching the text (e.g., 'blank_1', 'blank_2')"
                  },
                  correctAnswer: {
                    type: Type.STRING,
                    description: "The single correct answer for this blank (will be included in word bank)"
                  },
                  caseSensitive: {
                    type: Type.BOOLEAN,
                    description: "Whether answers should be case-sensitive (usually false)"
                  }
                },
                required: ["id", "correctAnswer", "caseSensitive"]
              }
            },
            wordBank: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Word bank containing all correct answers PLUS plausible distractors. Distractors should be related to the topic but clearly incorrect for the given context.",
              ...(preciseGrade === '1' ? { minItems: "3", maxItems: "4" } : {}),
            },
            rationale: {
              type: Type.STRING,
              description: "Detailed explanation of the correct answers and why they're important (2-3 sentences)"
            },
            teachingNote: {
              type: Type.STRING,
              description: "Optional teaching tip about vocabulary usage, context clues, or common errors (can be empty string)"
            },
            successCriteria: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Learning objectives this problem assesses (1-3 criteria)"
            }
          },
          required: ["id", "difficulty", "textWithBlanks", "blanks", "wordBank", "rationale", "teachingNote", "successCriteria"]
        }
      }
    },
    required: ["problems"]
  };

  // Inject inset schema into each problem item when insetType is specified
  const fibItemSchema = (fillInBlanksSchema.properties as any).problems.items;
  injectInsetIntoSchema(fibItemSchema, insetType);

  const bloomsPrompt = buildBloomsTierPrompt(bloomsTier);
  const insetPrompt = buildInsetPrompt(insetType);
  const readerFitPrompt = buildGradeOneReaderPrompt(preciseGrade, 'fill_in_blanks');
  const tierPrompt = buildKcTierPrompt(tier, 'fill_in_blanks', gradeLevel, preciseGrade);

  const prompt = `You are an expert educational assessment designer creating fill-in-the-blank questions with drag-and-drop word banks.

TOPIC: ${topic}
TARGET AUDIENCE: ${gradeLevelContext}
${context ? `ADDITIONAL CONTEXT: ${context}\n` : ''}
NUMBER OF PROBLEMS: ${count}
${bloomsPrompt}${readerFitPrompt}${tierPrompt}${insetPrompt}
## Your Mission:
Create ${count} high-quality fill-in-the-blank problem${count > 1 ? 's' : ''} with word banks that effectively assess understanding of "${topic}".${insetType ? `\nEach problem MUST include an "inset" object with rich inline content (type: "${insetType}") that the question directly references.` : ''}

## Quality Standards:

### 1. TEXT DESIGN
- Create complete, meaningful sentences or short passages (1-3 sentences)
- Use age-appropriate vocabulary and complexity
- Make the context clear enough that students can use context clues
- Ensure the sentence makes sense with the blanks filled in
- Use natural, flowing language (not awkward or forced)

### 2. DIFFICULTY LEVELS (CRITICAL - FOLLOW EXACTLY)
- **EASY**: Exactly 1 blank per problem
- **MEDIUM**: Exactly 2 blanks per problem
- **HARD**: Exactly 3 blanks per problem
- Mark blanks using the format [blank_1], [blank_2], [blank_3], etc.

### 3. BLANK PLACEMENT
- Place blanks strategically at KEY TERMS or CONCEPTS (not trivial words)
- Don't blank out articles (a, an, the) or prepositions unless testing those specifically
- Space blanks out - don't put them right next to each other

### 4. WORD BANK DESIGN (CRITICAL)
- Include ALL correct answers in the word bank
- Add 2-3 PLAUSIBLE DISTRACTORS (wrong answers that seem related)
- Distractors should be:
  * Related to the same topic/subject area
  * Similar part of speech as the correct answers
  * Tempting but clearly incorrect in context
- Total word bank size: (number of blanks) + 2 or 3 distractors

### 5. CASE SENSITIVITY
- Usually set caseSensitive to false (most forgiving for students)
- Only use caseSensitive: true when testing proper nouns or when case genuinely matters

Now generate ${count} problem${count > 1 ? 's' : ''}.`;

  try {
    const response = await ai.models.generateContent({
      model: "fast",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: fillInBlanksSchema,
      },
    });

    if (!response.text) throw new Error("No content generated");
    const data = JSON.parse(response.text);

    const problems = data.problems.map((problem: any) => ({
      type: 'fill_in_blanks' as const,
      id: problem.id,
      difficulty: problem.difficulty,
      gradeLevel: gradeLevel,
      textWithBlanks: problem.textWithBlanks,
      blanks: problem.blanks,
      wordBank: problem.wordBank,
      rationale: problem.rationale,
      teachingNote: problem.teachingNote,
      successCriteria: problem.successCriteria,
      ...(extractInset(problem, insetType) ? { inset: extractInset(problem, insetType) } : {}),
    }));

    console.log('Fill in Blanks Generated from dedicated service:', {
      topic,
      count: problems.length,
      hasInsets: problems.some((p: any) => p.inset),
    });

    return problems;
  } catch (error) {
    console.error("Fill in blanks problem generation error:", error);
    throw error;
  }
};

// ============================================================================
// CATEGORIZATION PROBLEMS
// ============================================================================

/**
 * Generate categorization activity problems for KnowledgeCheck component
 */
export const generateCategorizationProblems = async (
  topic: string,
  gradeLevel: string,
  count: number = 1,
  context?: string,
  bloomsTier?: BloomsTier,
  insetType?: InsetType,
  preciseGrade?: string,
  _visualType?: KnowledgeCheckVisualType,
  tier?: KcTierRequest,
): Promise<CategorizationActivityProblemData[]> => {
  const gradeLevelContext = getGradeLevelContext(gradeLevel, preciseGrade);

  const categorizationSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      problems: {
        type: Type.ARRAY,
        description: `Array of ${count} categorization activity problems`,
        items: {
          type: Type.OBJECT,
          properties: {
            id: {
              type: Type.STRING,
              description: "Unique identifier (e.g., 'cat_1', 'cat_2')"
            },
            difficulty: {
              type: Type.STRING,
              enum: ["easy", "medium", "hard"],
              description: "Problem difficulty level"
            },
            instruction: {
              type: Type.STRING,
              description: "Clear instruction telling students what to categorize and how (e.g., 'Sort these words by part of speech')"
            },
            categories: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: preciseGrade === '1'
                ? "Exactly 2 short category names"
                : "2-4 category names that items will be sorted into",
              ...(preciseGrade === '1' ? { minItems: "2", maxItems: "2" } : {}),
            },
            categorizationItems: {
              type: Type.ARRAY,
              description: preciseGrade === '1'
                ? "4-6 short items, balanced across the two categories"
                : "6-12 items to be categorized (should be balanced across categories)",
              ...(preciseGrade === '1' ? { minItems: "4", maxItems: "6" } : {}),
              items: {
                type: Type.OBJECT,
                properties: {
                  itemText: {
                    type: Type.STRING,
                    description: "The text/word/concept to be categorized"
                  },
                  correctCategory: {
                    type: Type.STRING,
                    description: "The category this item belongs to (must match one of the categories exactly)"
                  }
                },
                required: ["itemText", "correctCategory"]
              }
            },
            rationale: {
              type: Type.STRING,
              description: "Educational explanation of the categorization logic, common patterns, and why items belong in their categories (2-3 sentences)"
            },
            teachingNote: {
              type: Type.STRING,
              description: "Optional teaching tip, common categorization errors to watch for, or scaffolding suggestions (can be empty string)"
            },
            successCriteria: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Learning objectives this problem assesses (1-3 criteria)"
            }
          },
          required: ["id", "difficulty", "instruction", "categories", "categorizationItems", "rationale", "teachingNote", "successCriteria"]
        }
      }
    },
    required: ["problems"]
  };

  // Inject inset schema into each problem item when insetType is specified
  const catItemSchema = (categorizationSchema.properties as any).problems.items;
  injectInsetIntoSchema(catItemSchema, insetType);

  const bloomsPrompt = buildBloomsTierPrompt(bloomsTier);
  const insetPrompt = buildInsetPrompt(insetType);
  const readerFitPrompt = buildGradeOneReaderPrompt(preciseGrade, 'categorization_activity');
  const tierPrompt = buildKcTierPrompt(tier, 'categorization_activity', gradeLevel, preciseGrade);

  const prompt = `You are an expert educational assessment designer creating categorization activities for a knowledge check.

TOPIC: ${topic}
TARGET AUDIENCE: ${gradeLevelContext}
${context ? `ADDITIONAL CONTEXT: ${context}\n` : ''}
NUMBER OF PROBLEMS: ${count}
${bloomsPrompt}${readerFitPrompt}${tierPrompt}${insetPrompt}
## Your Mission:
Create ${count} high-quality categorization activit${count > 1 ? 'ies' : 'y'} that effectively assess understanding of "${topic}".${insetType ? `\nEach problem MUST include an "inset" object with rich inline content (type: "${insetType}") that the activity directly references.` : ''}

## Quality Standards:

### 1. INSTRUCTION DESIGN
- Write clear, concise instructions that explain the categorization task
- Be specific about what attribute/characteristic determines the categories
- Use age-appropriate language
- Make the task unambiguous (students should know exactly what to do)

### 2. CATEGORY SELECTION
- Choose 2-4 distinct, well-defined categories
- Categories should be mutually exclusive (no overlap)
- Categories should be collectively exhaustive for the given items
- Use clear, recognizable category labels
- Ensure categories are appropriate for the grade level

### 3. ITEM SELECTION (6-12 items per problem)
- Choose items that clearly belong to one category
- Distribute items relatively evenly across categories (avoid having all items in one category)
- Include some items that might be tempting to miscategorize (to assess deeper understanding)
- Use items that are familiar to students at the target grade level
- Vary complexity within items (some obvious, some requiring more thought)
- Ensure each item has exactly ONE correct category

### 4. BALANCED DISTRIBUTION
- Aim for roughly equal numbers of items per category
- For 2 categories: 3-6 items each (6-12 total)
- For 3 categories: 2-4 items each (6-12 total)
- For 4 categories: 2-3 items each (8-12 total)

### 5. RATIONALE (Most Important!)
- Explain the logic behind the categorization system
- Highlight key distinguishing features of each category
- Address common categorization errors students might make
- Explain why tricky items belong where they do
- Use clear, educational language
- 2-3 sentences that genuinely teach the categorization skill

Now generate ${count} problem${count > 1 ? 's' : ''}.`;

  try {
    const response = await ai.models.generateContent({
      model: "fast",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: categorizationSchema,
      },
    });

    if (!response.text) throw new Error("No content generated");
    const data = JSON.parse(response.text);

    const problems = data.problems.map((problem: any) => ({
      type: 'categorization_activity' as const,
      id: problem.id,
      difficulty: problem.difficulty,
      gradeLevel: gradeLevel,
      instruction: problem.instruction,
      categories: problem.categories,
      categorizationItems: problem.categorizationItems,
      rationale: problem.rationale,
      teachingNote: problem.teachingNote,
      successCriteria: problem.successCriteria,
      ...(extractInset(problem, insetType) ? { inset: extractInset(problem, insetType) } : {}),
    }));

    console.log('Categorization Generated from dedicated service:', {
      topic,
      count: problems.length,
      hasInsets: problems.some((p: any) => p.inset),
    });

    return problems;
  } catch (error) {
    console.error("Categorization problem generation error:", error);
    throw error;
  }
};

// ============================================================================
// MATCHING PROBLEMS
// ============================================================================

/**
 * Generate matching activity problems for KnowledgeCheck component
 */
export const generateMatchingProblems = async (
  topic: string,
  gradeLevel: string,
  count: number = 1,
  context?: string,
  bloomsTier?: BloomsTier,
  insetType?: InsetType,
  preciseGrade?: string,
  _visualType?: KnowledgeCheckVisualType,
  tier?: KcTierRequest,
): Promise<MatchingActivityProblemData[]> => {
  const gradeLevelContext = getGradeLevelContext(gradeLevel, preciseGrade);

  const matchingSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      problems: {
        type: Type.ARRAY,
        description: `Array of ${count} matching activity problems`,
        items: {
          type: Type.OBJECT,
          properties: {
            id: {
              type: Type.STRING,
              description: "Unique identifier (e.g., 'match_1', 'match_2')"
            },
            difficulty: {
              type: Type.STRING,
              enum: ["easy", "medium", "hard"],
              description: "Problem difficulty level - Easy: 3-4 matches, Medium: 5-6 matches, Hard: 7-8 matches"
            },
            prompt: {
              type: Type.STRING,
              description: "Clear instruction for the matching task (e.g., 'Match each scientist to their discovery', 'Connect each country with its capital')"
            },
            leftItems: {
              type: Type.ARRAY,
              description: preciseGrade === '1'
                ? "Exactly 3 short items in the left column."
                : "Items in the left column (3-8 items depending on difficulty). These are what students will select first.",
              ...(preciseGrade === '1' ? { minItems: "3", maxItems: "3" } : {}),
              items: {
                type: Type.OBJECT,
                properties: {
                  id: {
                    type: Type.STRING,
                    description: "Unique identifier (e.g., 'L1', 'L2', 'L3')"
                  },
                  text: {
                    type: Type.STRING,
                    description: "The text to display"
                  }
                },
                required: ["id", "text"]
              }
            },
            rightItems: {
              type: Type.ARRAY,
              description: "Items in the right column (same count as leftItems). These are the matching targets.",
              ...(preciseGrade === '1' ? { minItems: "3", maxItems: "3" } : {}),
              items: {
                type: Type.OBJECT,
                properties: {
                  id: {
                    type: Type.STRING,
                    description: "Unique identifier (e.g., 'R1', 'R2', 'R3')"
                  },
                  text: {
                    type: Type.STRING,
                    description: "The text to display"
                  }
                },
                required: ["id", "text"]
              }
            },
            mappings: {
              type: Type.ARRAY,
              description: "Correct mappings from left items to right items. Each left item maps to exactly one right item (1:1 relationship).",
              ...(preciseGrade === '1' ? { minItems: "3", maxItems: "3" } : {}),
              items: {
                type: Type.OBJECT,
                properties: {
                  leftId: {
                    type: Type.STRING,
                    description: "ID of the left item"
                  },
                  rightIds: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Array containing exactly ONE right item ID (use array format for consistency, but only include one ID)"
                  }
                },
                required: ["leftId", "rightIds"]
              }
            },
            rationale: {
              type: Type.STRING,
              description: "Detailed explanation of the relationships and why they're important (2-4 sentences)"
            },
            teachingNote: {
              type: Type.STRING,
              description: "Optional teaching tip about the relationships, common confusions, or mnemonic devices (can be empty string)"
            },
            successCriteria: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Learning objectives this problem assesses (1-3 criteria)"
            }
          },
          required: ["id", "difficulty", "prompt", "leftItems", "rightItems", "mappings", "rationale", "teachingNote", "successCriteria"]
        }
      }
    },
    required: ["problems"]
  };

  // Inject inset schema into each problem item when insetType is specified
  const matchItemSchema = (matchingSchema.properties as any).problems.items;
  injectInsetIntoSchema(matchItemSchema, insetType);

  const bloomsPrompt = buildBloomsTierPrompt(bloomsTier);
  const insetPrompt = buildInsetPrompt(insetType);
  const readerFitPrompt = buildGradeOneReaderPrompt(preciseGrade, 'matching_activity');
  const tierPrompt = buildKcTierPrompt(tier, 'matching_activity', gradeLevel, preciseGrade);

  const prompt = `You are an expert educational assessment designer creating matching activities for knowledge checks.

TOPIC: ${topic}
TARGET AUDIENCE: ${gradeLevelContext}
${context ? `ADDITIONAL CONTEXT: ${context}\n` : ''}
NUMBER OF PROBLEMS: ${count}
${bloomsPrompt}${readerFitPrompt}${tierPrompt}${insetPrompt}
## Your Mission:
Create ${count} high-quality matching activity problem${count > 1 ? 's' : ''} that effectively assess understanding of "${topic}".${insetType ? `\nEach problem MUST include an "inset" object with rich inline content (type: "${insetType}") that the activity directly references.` : ''}

## Quality Standards:

### 1. PROMPT DESIGN
- Write a clear, specific instruction (e.g., "Match each scientist to their discovery")
- Make it obvious what kind of relationship to look for
- Use age-appropriate language
- Be specific about what's being matched

### 2. DIFFICULTY LEVELS (CRITICAL - FOLLOW EXACTLY)
- **EASY**: Exactly 3-4 matching pairs
- **MEDIUM**: Exactly 5-6 matching pairs
- **HARD**: Exactly 7-8 matching pairs
- More pairs = harder because there are more options to choose from

### 3. ITEM DESIGN (Left Column)
- Use clear, concise labels
- Keep items parallel in structure (all nouns, all people, all concepts, etc.)
- Make items distinct from each other
- Avoid overly similar items that would cause confusion
- Left items are typically the "key" items (e.g., scientists, countries, terms)

### 4. ITEM DESIGN (Right Column)
- Should match the grammatical structure needed for the relationship
- Keep parallel structure across all right items
- Make each right item clearly distinct
- Right items are typically the "values" (e.g., discoveries, capitals, definitions)

### 5. RELATIONSHIP DESIGN
- Create ONE-TO-ONE relationships (each left item matches to exactly ONE right item)
- Even though rightIds is an array, ONLY include ONE ID per mapping
- Ensure all relationships are factually correct and unambiguous
- Test important, meaningful relationships (not trivial connections)
- All left items must have a match (no unmatched items)
- All right items must have a match (no extra distractors)

### 6. RATIONALE (Most Important!)
- Explain the nature of the relationships
- Highlight why these connections matter
- Connect to broader concepts or patterns
- Address any potentially confusing pairs
- Use clear, educational language
- 2-4 sentences that genuinely teach

Now generate ${count} problem${count > 1 ? 's' : ''}.`;

  try {
    const response = await ai.models.generateContent({
      model: "smart",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: matchingSchema,
      },
    });

    if (!response.text) throw new Error("No content generated");
    const data = JSON.parse(response.text);

    const problems = data.problems.map((problem: any) => ({
      type: 'matching_activity' as const,
      id: problem.id,
      difficulty: problem.difficulty,
      gradeLevel: gradeLevel,
      prompt: problem.prompt,
      leftItems: problem.leftItems,
      rightItems: problem.rightItems,
      mappings: problem.mappings,
      rationale: problem.rationale,
      teachingNote: problem.teachingNote,
      successCriteria: problem.successCriteria,
      ...(extractInset(problem, insetType) ? { inset: extractInset(problem, insetType) } : {}),
    }));

    console.log('Matching Generated from dedicated service:', {
      topic,
      count: problems.length,
      hasInsets: problems.some((p: any) => p.inset),
    });

    return problems;
  } catch (error) {
    console.error("Matching activity problem generation error:", error);
    throw error;
  }
};

// ============================================================================
// SEQUENCING PROBLEMS
// ============================================================================

/**
 * Generate sequencing activity problems for KnowledgeCheck component
 */
export const generateSequencingProblems = async (
  topic: string,
  gradeLevel: string,
  count: number = 1,
  context?: string,
  bloomsTier?: BloomsTier,
  insetType?: InsetType,
  preciseGrade?: string,
  _visualType?: KnowledgeCheckVisualType,
  tier?: KcTierRequest,
): Promise<SequencingActivityProblemData[]> => {
  const gradeLevelContext = getGradeLevelContext(gradeLevel, preciseGrade);

  const sequencingSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      problems: {
        type: Type.ARRAY,
        description: `Array of ${count} sequencing activity problems`,
        items: {
          type: Type.OBJECT,
          properties: {
            id: {
              type: Type.STRING,
              description: "Unique identifier (e.g., 'seq_1', 'seq_2')"
            },
            difficulty: {
              type: Type.STRING,
              enum: ["easy", "medium", "hard"],
              description: "Problem difficulty level"
            },
            instruction: {
              type: Type.STRING,
              description: "Clear instruction telling students what to sequence and how (e.g., 'Arrange the life cycle stages of a butterfly in order')"
            },
            items: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: preciseGrade === '1'
                ? "3-4 brief items in the CORRECT ORDER. These will be shuffled for students."
                : "4-8 items in the CORRECT ORDER. These will be shuffled when presented to students. Each item should be a clear, concise step or stage.",
              ...(preciseGrade === '1' ? { minItems: "3", maxItems: "4" } : {}),
            },
            rationale: {
              type: Type.STRING,
              description: "Educational explanation of why this is the correct sequence, the logic or principle that determines the order (2-3 sentences)"
            },
            teachingNote: {
              type: Type.STRING,
              description: "Optional teaching tip, common sequencing errors students make, or scaffolding suggestions (can be empty string)"
            },
            successCriteria: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Learning objectives this problem assesses (1-3 criteria)"
            }
          },
          required: ["id", "difficulty", "instruction", "items", "rationale", "teachingNote", "successCriteria"]
        }
      }
    },
    required: ["problems"]
  };

  // Inject inset schema into each problem item when insetType is specified
  const seqItemSchema = (sequencingSchema.properties as any).problems.items;
  injectInsetIntoSchema(seqItemSchema, insetType);

  const bloomsPrompt = buildBloomsTierPrompt(bloomsTier);
  const insetPrompt = buildInsetPrompt(insetType);
  const readerFitPrompt = buildGradeOneReaderPrompt(preciseGrade, 'sequencing_activity');
  const tierPrompt = buildKcTierPrompt(tier, 'sequencing_activity', gradeLevel, preciseGrade);

  const prompt = `You are an expert educational assessment designer creating sequencing activities for a knowledge check.

TOPIC: ${topic}
TARGET AUDIENCE: ${gradeLevelContext}
${context ? `ADDITIONAL CONTEXT: ${context}\n` : ''}
NUMBER OF PROBLEMS: ${count}
${bloomsPrompt}${readerFitPrompt}${tierPrompt}${insetPrompt}
## Your Mission:
Create ${count} high-quality sequencing activit${count > 1 ? 'ies' : 'y'} that effectively assess understanding of "${topic}".${insetType ? `\nEach problem MUST include an "inset" object with rich inline content (type: "${insetType}") that the activity directly references.` : ''}

## Quality Standards:

### 1. INSTRUCTION DESIGN
- Write clear, concise instructions that explain what needs to be sequenced
- Be specific about the ordering principle (chronological, procedural, logical, etc.)
- Use age-appropriate language
- Make the task unambiguous (students should know exactly what to do)

### 2. ITEM SELECTION (4-8 items per problem)
- Choose items that have a clear, logical sequence
- Each item should be distinct and necessary for the sequence
- Items should be concise (1-2 short sentences or a brief phrase)
- Use parallel structure (all items formatted similarly)
- Ensure the sequence has ONE correct order (not multiple valid orderings)
- Avoid items that could logically go in multiple positions

### 3. SEQUENCE TYPES TO CONSIDER
- **Chronological**: Events in time order (historical events, life cycles, timelines)
- **Procedural**: Steps in a process (scientific method, recipe, instructions)
- **Logical**: Progression of ideas (simple to complex, cause to effect)
- **Developmental**: Stages of growth or development (life cycles, skill progression)
- **Narrative**: Story sequence (plot events, problem-solving steps)

### 4. DIFFICULTY PROGRESSION
- Easy: Obvious sequences with distinct stages (4-5 items)
- Medium: Familiar sequences requiring some thought (5-6 items)
- Hard: Complex sequences with subtle distinctions (6-8 items)

### 5. RATIONALE (Most Important!)
- Explain WHY this is the correct sequence
- Describe the principle or logic that determines the order
- Highlight key transitions or turning points in the sequence
- Address why certain items must come before or after others
- Use clear, educational language
- 2-3 sentences that genuinely teach the sequencing logic

## Key Insight:
The ITEMS array you provide must be in the CORRECT ORDER. The frontend will shuffle them for display, and students will drag them to recreate your correct sequence.

Now generate ${count} problem${count > 1 ? 's' : ''}.`;

  try {
    const response = await ai.models.generateContent({
      model: "smart",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: sequencingSchema,
      },
    });

    if (!response.text) throw new Error("No content generated");
    const data = JSON.parse(response.text);

    const problems = data.problems.map((problem: any) => ({
      type: 'sequencing_activity' as const,
      id: problem.id,
      difficulty: problem.difficulty,
      gradeLevel: gradeLevel,
      instruction: problem.instruction,
      items: problem.items,
      rationale: problem.rationale,
      teachingNote: problem.teachingNote,
      successCriteria: problem.successCriteria,
      ...(extractInset(problem, insetType) ? { inset: extractInset(problem, insetType) } : {}),
    }));

    console.log('Sequencing Generated from dedicated service:', {
      topic,
      count: problems.length,
      hasInsets: problems.some((p: any) => p.inset),
    });

    return problems;
  } catch (error) {
    console.error("Sequencing problem generation error:", error);
    throw error;
  }
};

// ============================================================================
// MAIN DISPATCHER
// ============================================================================

const reviewLessonFor = (topic: string, gradeLevel: string, preciseGrade?: string): ReviewLesson => ({
  topic,
  grade: preciseGrade === 'K' ? 'Kindergarten' : preciseGrade ? `Grade ${preciseGrade}` : gradeLevel,
});

/**
 * One review pass over the generated problems (index-aligned with the plan), then one redraw of each failing problem
 * with the reviewer's notes. A redraw is kept unless its own review is worse than the original's. Without Jev the
 * problems ship as generated.
 */
export async function reviewAndRedraw(
  results: Array<ProblemData | null>,
  lesson: ReviewLesson,
  redraw: (index: number, notes: string[]) => Promise<ProblemData | null>,
): Promise<Array<ProblemData | null>> {
  const present = results.flatMap((p, i) => (p ? [i] : []));
  const first = await reviewKnowledgeCheckSet(present.map((i) => results[i]!), lesson);
  if (!first) return results;
  const reviewOf = (reviews: ProblemReview[], index: number) => reviews[present.indexOf(index)];
  const failing = present.filter((i) => !reviewOf(first, i).pass);
  console.log('[KC Review]', {
    reviewed: present.length,
    failing: failing.map((i) => ({ index: i, type: results[i]!.type, notes: reviewOf(first, i).notes.map((n) => n.split(':')[0]) })),
  });
  if (!failing.length) return results;
  const redrawn = await Promise.all(failing.map((i) => redraw(i, reviewOf(first, i).notes).catch(() => null)));
  const next = [...results];
  failing.forEach((i, k) => { if (redrawn[k]) next[i] = redrawn[k]; });
  const second = await reviewKnowledgeCheckSet(present.map((i) => next[i]!), lesson);
  const kept: number[] = [];
  // The review of the version that ships: the redraw's when it is kept, else the original's.
  const final = new Map(failing.map((i) => [i, reviewOf(first, i)]));
  failing.forEach((i, k) => {
    if (!redrawn[k]) return;
    const after = second ? reviewOf(second, i) : null;
    if (after && after.notes.length > reviewOf(first, i).notes.length) next[i] = results[i];
    else {
      kept.push(i);
      if (after) final.set(i, after);
      else final.delete(i); // the redraw was never reviewed: nothing says it still blocks
    }
  });
  // A problem with no single right answer is dropped, not shipped, as long as the set keeps at least one problem.
  const dropped: number[] = [];
  for (const i of failing) {
    if (!final.get(i)?.blocking || next.filter(Boolean).length <= 1) continue;
    next[i] = null;
    dropped.push(i);
  }
  console.log('[KC Review] redraws kept:', kept.length, 'of', failing.length,
    second ? `; still failing after redraw: ${failing.filter((i) => !reviewOf(second, i).pass).length}` : '',
    dropped.length ? `; dropped with no single right answer: ${dropped.join(', ')}` : '');
  return next;
}

type GenFn = (
  topic: string,
  gradeLevel: string,
  count: number,
  context?: string,
  bloomsTier?: BloomsTier,
  insetType?: InsetType,
  preciseGrade?: string,
  visualType?: KnowledgeCheckVisualType,
  tier?: KcTierRequest,
) => Promise<ProblemData[]>;

const GENERATOR_MAP: Record<string, GenFn> = {
  'multiple_choice': generateMultipleChoiceProblems,
  'true_false': generateTrueFalseProblems,
  'fill_in_blanks': generateFillInBlanksProblems,
  'matching_activity': generateMatchingProblems,
  'sequencing_activity': generateSequencingProblems,
  'categorization_activity': generateCategorizationProblems,
};

const VALID_GRADE_KEYS = new Set(['toddler', 'preschool', 'kindergarten', 'elementary', 'middle-school', 'high-school', 'undergraduate', 'graduate', 'phd']);

/**
 * A requested tier is owned by code: every problem carries it, whatever the model wrote in its own
 * `difficulty` field, and the countable shape it missed (blanks, pairs, items, steps, near options) is logged.
 */
function stampTier(problem: ProblemData | null, tier: KcTierRequest | undefined, gradeLevel: string, preciseGrade?: string): ProblemData | null {
  if (!problem || !tier) return problem;
  const misses = checkTierShape(problem, tier.difficulty, gradeLevel, preciseGrade);
  if (misses.length) console.warn(`[KC Tier] ${problem.type} @ ${tier.difficulty} off shape: ${misses.join('; ')}`);
  (problem as { difficulty?: string }).difficulty = tier.difficulty;
  return problem;
}

/**
 * Generate a single problem from an orchestrator plan item.
 * Each planned problem is dispatched to its per-type generator.
 */
async function generateFromPlan(
  plan: KnowledgeCheckPlan['problems'][0],
  topic: string,
  gradeLevel: string,
  bloomsTier?: BloomsTier,
  preciseGrade?: string,
  reviewNotes?: string[],
  tier?: KcTierRequest,
  /** The things we have drawn in parts that the lesson is about: questions use their real parts. */
  drawn: readonly { thing: string }[] = [],
): Promise<ProblemData | null> {
  const generator = GENERATOR_MAP[plan.problemType];
  const brief = plan.brief + realPartsChoiceRule(drawn), things = drawn.map((d) => d.thing);
  if (!generator) {
    console.warn(`[KC Dispatch] No generator for type: ${plan.problemType}`);
    return null;
  }

  const draw = async (notes: string[] | undefined, insetType: InsetType | undefined) => (await generator(
    topic,
    gradeLevel,
    1,
    // The orchestrator brief becomes the context; a redraw adds what the reviewer rejected.
    notes?.length
      ? `${brief}\n\nA reviewer rejected an earlier draft of this problem. Fix exactly this:\n`
        + notes.map((n) => `- ${n}`).join('\n')
      : brief,
    bloomsTier,
    insetType,
    preciseGrade,
    plan.visualType || undefined,
    tier,
  ))[0] || null;

  try {
    let problem = await draw(reviewNotes, plan.insetType || undefined);
    const wrongParts = (p: ProblemData | null) => (p?.type === 'multiple_choice' ? madeUpParts(p, things) : []);
    const madeUp = wrongParts(problem);
    if (madeUp.length) {
      console.warn(`[KC Parts] redraw: ${madeUp.join(', ')} not a part of the ${things.join(' or ')}`);
      const again = await draw([...(reviewNotes ?? []), `${madeUp.join(', ')}: not in the REAL PARTS list. Ask which part does a job; every choice must be a part from that list.`],
        plan.insetType || undefined).catch(() => null);
      problem = again ?? problem;
      if (problem?.type === 'multiple_choice') problem = withRealParts(problem, things) ?? problem;
    }
    if (problem && isPreReaderGradeKey(gradeLevel)) {
      // A pre-reader sees only the option pictures and the inset: a question about anything else is redrawn once,
      // a counting question with its objects drawn (arrangement), and dropped if it still cannot be answered.
      const reasons = preReaderReasons(problem);
      if (reasons.length) {
        const count = needsDrawnEvidence(String((problem as any).question ?? (problem as any).statement ?? '')) === 'count';
        const insetType = plan.insetType || (count ? 'arrangement' as InsetType : undefined);
        console.warn(`[KC PRE] redraw ${plan.problemType}: ${reasons.join('; ')}`);
        problem = await draw([...(reviewNotes ?? []), ...reasons,
          count ? 'Draw the objects to count in the arrangement inset; the key is the number drawn.'
            : 'Nothing is shown except the option pictures: do not refer to any picture, group, or box.'], insetType);
        const still = problem ? preReaderReasons(problem) : [];
        if (still.length) {
          console.warn(`[KC PRE] dropped ${plan.problemType}: ${still.join('; ')}`);
          return null;
        }
      }
    }
    if (problem && !isPreReaderGradeKey(gradeLevel)) {
      const missing = missingPictureReasons(problem);
      if (missing.length) {
        console.warn(`[KC] redraw ${plan.problemType}: it points at a picture that is not shown`);
        const again = await draw([...(reviewNotes ?? []), ...missing], plan.insetType || undefined).catch(() => null);
        if (again && !missingPictureReasons(again).length) problem = again;
        else if (!drawsWithEmoji(problem)) {
          console.warn(`[KC] dropped ${plan.problemType}: it still points at a picture that is not shown`);
          return null;
        }
      }
    }
    return stampTier(problem, tier, gradeLevel, preciseGrade);
  } catch (err) {
    console.warn(`[KC Dispatch] Generator failed for ${plan.problemType}:`, err);
    return null;
  }
}

/**
 * Generate knowledge check problems — two modes:
 *
 * 1. **Orchestrated** (default): Orchestrator plans optimal problem type mix,
 *    insets, and difficulty progression. Parallel generators produce each problem.
 *    Triggered when `problemType` is omitted or `useOrchestrator` is true.
 *
 * 2. **Direct**: Caller specifies exact problemType — bypasses orchestrator.
 *    Used for backward compat (tester, legacy call sites).
 */
export const generateKnowledgeCheck = async (
  topic: string,
  gradeContext: string,
  config?: {
    problemType?: ProblemType;
    count?: number;
    difficulty?: string;
    context?: string;
    objectiveText?: string;
    /** Raw eval-mode pin (single | blend 'a|b' | mixed). Normalized to one tier internally. */
    bloomsTier?: BloomsTier | string;
    insetType?: InsetType;
    /** Canonical curriculum grade (`K` | `1`..`12`) supplied by the registry. */
    preciseGrade?: string;
    /** Force orchestrator even when problemType is set */
    useOrchestrator?: boolean;
    /** Lesson objectives (with curriculum IDs) — the orchestrator tags each
     *  problem with the objective it assesses, and the ids are stamped onto
     *  the problem so its evaluation attributes to THAT objective's subskill. */
    objectives?: KcLessonObjective[];
  }
): Promise<ProblemData[]> => {
  const count = config?.count || 1;
  const context = config?.context || config?.objectiveText;
  // Requested difficulty for the problems the LLM writes (knowledgeCheckTier.ts); item-space problems use `band`.
  const requestedTier: KcTier | undefined = normalizeKcTier(config?.difficulty);
  const bloomsTier = normalizeBloomsTier(config?.bloomsTier);
  const gradeLevel = VALID_GRADE_KEYS.has(gradeContext) ? gradeContext : 'elementary';

  // Item space: when difficulty is asked for and the objective is a strand code owns, code picks
  // every problem at that difficulty and the LLM only words it. A check spanning several
  // objectives, a pre-reader, or an objective no strand fits keeps the paths below.
  const band = difficultyBand(config?.difficulty);
  const objectiveList = config?.objectives ?? [];
  // analyze / evaluate pins ask for an explanation or a judgment (contract R4), a different task from
  // computing the problem, so they keep the generated path.
  const computeTask = !bloomsTier || bloomsTier === 'recall' || bloomsTier === 'apply';
  if (band && computeTask && objectiveList.length <= 1 && !isPreReaderGradeKey(gradeLevel)) {
    const space = await resolveItemSpace(objectiveList[0]?.text || config?.objectiveText || topic, config?.preciseGrade);
    if (space) {
      const problems = await buildItemSpaceMcProblems({
        space, count, band, gradeLevel, tier: requestedTier,
        objective: objectiveList[0]?.text || config?.objectiveText || topic,
      });
      if (problems.length) {
        const only = objectiveList[0];
        console.log(`[Knowledge Check] Item space ${space}: ${problems.length} problems in beta [${band.join(', ')}]`);
        return problems.map((p) => (only ? { ...p, objectiveId: only.id, subskillId: only.subskillId, skillId: only.skillId } : p));
      }
    }
  }

  // Orchestrated path: no explicit problemType, or caller opted in
  const useOrchestrator = config?.useOrchestrator || !config?.problemType;

  if (useOrchestrator) {
    console.log('[Knowledge Check] Orchestrated mode:', {
      topic, gradeLevel, preciseGrade: config?.preciseGrade, count, bloomsTier,
    });

    // ── KC redesign P3: the plan is SET-SIZED in code, not `count`-sized. ──
    // With lesson objectives, code builds the slot list (≥2 per objective, one
    // per named element); production slots are built here with no model call,
    // and only the remaining `legacy` slots go to the orchestrator. Without
    // objectives (tester / direct callers) the path is unchanged.
    const preReader = isPreReaderGradeKey(gradeLevel);
    const objectives = config?.objectives ?? [];
    const productionProblems: ProblemData[] = [];
    const legacySlots: KcLegacySlot[] = [];
    let skeleton: KcPlanSkeleton | null = null;
    if (objectives.length > 0) {
      skeleton = planKnowledgeCheckSlots(
        objectives.map((o) => ({ id: o.id, text: o.text, subskillId: o.subskillId, skillId: o.skillId, grade: o.grade })),
        { preReader, count },
      );
      const used = new Set<string>();
      const dropped: string[] = [];
      for (const slot of skeleton.slots) {
        if (slot.kind === 'legacy') { legacySlots.push(slot); continue; }
        const objective = objectives.find((o) => o.id === slot.objectiveId);
        const built = buildProductionProblem(slot, {
          gradeLevel,
          preReader,
          grade: config?.preciseGrade,
          objectiveText: objective?.text ?? topic,
          used,
        });
        if (built) {
          if (objective?.subskillId) { built.subskillId = objective.subskillId; built.skillId = objective.skillId; }
          productionProblems.push(built);
        } else {
          // A slot that could not be built honestly becomes a legacy slot so
          // the objective still gets its two opportunities — and is reported.
          dropped.push(`${slot.productionKind}/${slot.stimulus}${slot.element ? `:${slot.element}` : ''}@${slot.objectiveId}`);
          legacySlots.push({ kind: 'legacy', objectiveId: slot.objectiveId, angle: slot.angle });
        }
      }
      console.log('[Knowledge Check] Set-sized plan:', {
        requestedCount: count,
        planned: skeleton.slots.length,
        production: productionProblems.length,
        legacy: legacySlots.length,
        budget: skeleton.budget,
        droppedGeneric: skeleton.droppedGeneric,
        legacyObjectives: skeleton.legacyObjectiveIds,
        namedSets: Object.fromEntries(Object.entries(skeleton.namedSets).map(([k, v]) => [k, `${v.kind}:${v.elements.join(',')}`])),
        ...(dropped.length ? { unbuildable: dropped } : {}),
        countDelta: skeleton.slots.length - count,
      });
    }

    // A lesson on a thing we have drawn in parts gets a question answered on that picture, in place of one the model would
    // write. Every objective, and a check with none, keeps at least one written question.
    const pictureProblems: ProblemData[] = [];
    if (skeleton) {
      const spare = objectives.filter((o) => legacySlots.filter((s) => s.objectiveId === o.id).length > 1);
      partPicturesFor(spare.map((o) => o.text), { topic, gradeLevel, bloomsTier, tier: requestedTier }).forEach((p, i) => {
        if (!p) return;
        const { id, subskillId, skillId } = spare[i];
        legacySlots.splice(legacySlots.findIndex((s) => s.objectiveId === id), 1);
        pictureProblems.push({ ...p, objectiveId: id, ...(subskillId ? { subskillId, skillId } : {}) });
      });
    } else if (count > 1) {
      pictureProblems.push(...partPicturesFor([config?.objectiveText || topic], { topic, gradeLevel, bloomsTier, tier: requestedTier }).flatMap((p) => p ?? []));
    }

    const legacyCount = skeleton ? legacySlots.length : count - pictureProblems.length;
    const legacyObjectiveIds = new Set(legacySlots.map((s) => s.objectiveId));
    // The orchestrator briefs the legacy slots; it does not size them — each
    // objective carries the exact count the skeleton assigned it.
    const legacyObjectives = skeleton
      ? objectives
        .filter((o) => legacyObjectiveIds.has(o.id))
        .map((o) => ({ ...o, problemCount: legacySlots.filter((s) => s.objectiveId === o.id).length }))
      : config?.objectives;

    if (legacyCount === 0 && productionProblems.length > 0) {
      // Every slot was a production item — no orchestrator call at all.
      console.log(`[Knowledge Check] Orchestrated: ${productionProblems.length} production problems, 0 legacy`);
      return productionProblems;
    }

    const plan = await runKnowledgeCheckOrchestrator(
      topic, gradeLevel, legacyCount, bloomsTier, context, legacyObjectives, config?.preciseGrade, requestedTier,
    );
    const tierRequest: KcTierRequest | undefined = requestedTier ? { difficulty: requestedTier, subject: plan.subject } : undefined;

    // PRE-band routing floor: a pre-reader cannot do text-column / drag / typing
    // problem shapes, so coerce any non-MCQ/TF planned type to a picture-primary
    // MCQ before generation. reader-fit knowledge-check @ PRE (WRONG-BAND fix).
    if (isPreReaderGradeKey(gradeLevel)) {
      for (const p of plan.problems) {
        if (!PRE_READER_PROBLEM_TYPES.has(p.problemType as ProblemType)) {
          p.problemType = 'multiple_choice';
          p.insetType = null; // insets (tables/charts/passages) are also non-band at K
          p.visualType = null; // K keeps its proven picture-primary option surface
        }
        // Reading insets (katex, passage, table, chart, code, definition) are
        // band-gated out at K in CODE (KC redesign §3); a picturable, sayable
        // number line stays. Both surfaces render whatever survives here.
        if (p.insetType && !K_STIMULUS_INSET_TYPES.includes(p.insetType)) {
          p.insetType = null;
        }
        // Even an allowed MCQ/TF keeps the existing K contract: picture options,
        // not an added Grade-1 visual evidence panel.
        p.visualType = null;
      }
    }

    // Stage 2: parallel generation from the plan, then Stage 3: the Jev review and one redraw of failing problems.
    const drawn = thingsWithParts(topic, objectives.length ? objectives.map((o) => o.text) : [context ?? '']);
    const results = await reviewAndRedraw(
      await Promise.all(plan.problems.map((p) => generateFromPlan(p, topic, gradeLevel, bloomsTier, config?.preciseGrade, undefined, tierRequest, drawn))),
      reviewLessonFor(topic, gradeLevel, config?.preciseGrade),
      (index, notes) => generateFromPlan(plan.problems[index], topic, gradeLevel, bloomsTier, config?.preciseGrade, notes, tierRequest, drawn),
    );

    // Per-problem objective attribution: stamp BEFORE filtering nulls so the
    // index join with plan.problems stays aligned. The ids ride the problem
    // into its evaluation submission (inner primitives pass data.subskillId /
    // skillId / objectiveId to usePrimitiveEvaluation).
    if (config?.objectives?.length) {
      const objectiveById = new Map(config.objectives.map(o => [o.id, o]));
      results.forEach((prob, i) => {
        const objId = plan.problems[i]?.objectiveId;
        const obj = objId ? objectiveById.get(objId) : undefined;
        if (!prob || !obj) return;
        prob.objectiveId = obj.id;
        if (obj.subskillId) {
          prob.subskillId = obj.subskillId;
          prob.skillId = obj.skillId;
        }
      });
    }

    const legacyProblems = results.filter((p): p is ProblemData => p !== null);

    if (legacyProblems.length === 0 && productionProblems.length === 0) {
      throw new Error('[Knowledge Check] All generators failed — no problems produced');
    }

    // Merge in lesson order: for each objective, its production items first,
    // then its orchestrated ones; untagged legacy problems trail.
    const objectiveOrder = new Map(objectives.map((o, i) => [o.id, i]));
    const rank = (p: ProblemData) => objectiveOrder.get(p.objectiveId ?? '') ?? Number.MAX_SAFE_INTEGER;
    const problems: ProblemData[] = [...productionProblems, ...pictureProblems, ...legacyProblems]
      .map((p, i) => ({ p, i }))
      .sort((a, b) => rank(a.p) - rank(b.p) || (a.p.type === 'production' ? -1 : b.p.type === 'production' ? 1 : 0) || a.i - b.i)
      .map(({ p }) => p);

    // Stamp the orchestrator's subject guess onto every problem. This is the KC's
    // primitive-level subject signal — it rides each problem's evaluation submission and
    // wins over the lesson manifest's subject during curriculum attribution (see
    // BaseProblemData.subject / usePrimitiveEvaluation contentSubject).
    if (plan.subject) {
      for (const p of problems) p.subject = plan.subject;
    }

    console.log(`[Knowledge Check] Orchestrated: ${legacyProblems.length}/${plan.problems.length} orchestrated + ${productionProblems.length} production + ${pictureProblems.length} picture = ${problems.length} problems`);
    console.log(`  Arc: ${plan.assessmentArc}`);
    return problems;
  }

  // Direct path: caller specified exact problemType (backward compat)
  let problemType = config!.problemType!;
  let insetType = config?.insetType;
  // PRE-band floor also applies to direct calls (tester / legacy sites).
  if (isPreReaderGradeKey(gradeLevel) && !PRE_READER_PROBLEM_TYPES.has(problemType)) {
    problemType = 'multiple_choice';
    insetType = undefined;
  }

  console.log('[Knowledge Check] Direct mode:', { topic, gradeLevel, problemType, count, bloomsTier, insetType });

  const generator = GENERATOR_MAP[problemType];
  if (!generator) {
    throw new Error(`Unknown problem type: ${problemType}`);
  }

  const tierRequest: KcTierRequest | undefined = requestedTier ? { difficulty: requestedTier } : undefined;
  const drawDirect = async (ctx: string | undefined, inset: InsetType | undefined) => (await generator(
    topic, gradeLevel, count, ctx, bloomsTier, inset, config?.preciseGrade, undefined, tierRequest,
  )).map((p) => stampTier(p, tierRequest, gradeLevel, config?.preciseGrade)!);
  let problems = await drawDirect(context, insetType);
  if (isPreReaderGradeKey(gradeLevel)) {
    // Same rule as the orchestrated path (generateFromPlan): a pre-reader problem about something not drawn is
    // redrawn once, with the objects drawn when it counts, and dropped if it still cannot be answered.
    const unanswerable = preReaderReasons;
    const bad = problems.filter((p) => unanswerable(p).length);
    if (bad.length) {
      const reasons = bad.flatMap(unanswerable);
      const counts = bad.some((p) => needsDrawnEvidence(String((p as any).question ?? (p as any).statement ?? '')) === 'count');
      console.warn(`[KC PRE] direct redraw: ${reasons.join('; ')}`);
      const redrawn = await drawDirect(
        `${context ?? ''}\n\nA reviewer rejected an earlier draft. Fix exactly this:\n${reasons.map((r) => `- ${r}`).join('\n')}\n- ${counts
          ? 'Draw the objects to count in the arrangement inset; the key is the number drawn.'
          : 'Nothing is shown except the option pictures: do not refer to any picture, group, or box.'}`,
        insetType ?? (counts ? 'arrangement' as InsetType : undefined),
      );
      const kept = redrawn.filter((p) => !unanswerable(p).length);
      if (kept.length < redrawn.length) console.warn(`[KC PRE] direct dropped ${redrawn.length - kept.length} still unanswerable`);
      problems = [...problems.filter((p) => !unanswerable(p).length), ...kept].slice(0, count);
    }
  }
  console.log(`[Knowledge Check] Direct: ${problems.length} ${problemType} problem(s) generated`);
  return problems;
};

// Export for backward compatibility (lessonService.ts may still reference these)
export {
  generateMultipleChoiceProblems as generateMultipleChoice,
  generateTrueFalseProblems as generateTrueFalse,
  generateFillInBlanksProblems as generateFillInBlanks,
  generateCategorizationProblems as generateCategorization,
  generateMatchingProblems as generateMatching,
  generateSequencingProblems as generateSequencing,
};
