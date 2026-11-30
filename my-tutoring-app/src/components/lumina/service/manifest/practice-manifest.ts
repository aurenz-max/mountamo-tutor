/**
 * Practice Manifest Generator
 *
 * Generates a structured manifest that pairs practice problems with
 * interactive visual primitives. Follows the same pattern as gemini-manifest.ts
 * but produces a flat problem list instead of objective-centric blocks.
 */

import { Type, Schema, ThinkingLevel } from "@google/genai";
import { PracticeManifest, CURRICULUM_SUBJECT_IDS, type VisualPrimitiveSpec } from "../../types";
import { ai } from "../geminiClient";
import { buildPracticeVisualCatalogContext } from "./practice-visual-catalog";
import { resolvePulseEvalModes } from "./resolvePulseEvalModes";
import { PLAN_PREFIX, practiceCandidates, findCanvas, type PracticeOffers } from "../core/agent-canvas/canvasCandidates";
import { studioPlan } from "../core/practice-studio/plans";

/** The id a Pulse item uses for a matched canvas, as in the lesson manifest (`gemini-manifest.ts`). */
const CANVAS_PREFIX = 'canvas:';

/**
 * Map target_beta to the nearest Bloom's tier.
 * Thresholds are midpoints between adjacent tier betas (1.5, 3.0, 4.5, 6.0).
 */
function betaToBloomsTier(beta: number): string {
  if (beta <= 2.25) return 'recall';
  if (beta <= 3.75) return 'apply';
  if (beta <= 5.25) return 'analyze';
  return 'evaluate';
}

/**
 * Scaffolding tier (1-6) from target_beta, on the backend's THETA_TO_MODE
 * thresholds (models/pulse.py). The engine's target_mode is an index into the
 * curriculum primitive's own mode ladder, so it means nothing once the manifest
 * picks another primitive; target_beta is primitive-free.
 */
export function betaToScaffoldingMode(beta: number): number {
  if (beta < 2.0) return 1;
  if (beta < 3.0) return 2;
  if (beta < 4.5) return 3;
  if (beta < 6.0) return 4;
  if (beta < 7.5) return 5;
  return 6;
}

/**
 * Progress callback for practice manifest generation streaming
 */
export interface PracticeManifestProgressCallback {
  onProgress?: (message: string) => void;
  onThinking?: (thought: string) => void;
}

/**
 * Grade level context for practice problems
 */
const getGradeLevelContext = (gradeLevel: string): string => {
  const contexts: Record<string, string> = {
    'toddler': 'toddlers (ages 1-3)',
    'preschool': 'preschool children (ages 3-5)',
    'kindergarten': 'kindergarten students (ages 5-6)',
    'elementary': 'elementary students (grades 1-5)',
    'middle-school': 'middle school students (grades 6-8)',
    'high-school': 'high school students (grades 9-12)',
    'undergraduate': 'undergraduate college students',
    'graduate': 'graduate students',
    'phd': 'doctoral students and researchers',
  };
  return contexts[gradeLevel] || contexts['elementary'];
};

/**
 * Gemini structured output schema for PracticeManifest
 */
const practiceManifestSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    gradeLevel: { type: Type.STRING },
    subject: {
      type: Type.STRING,
      enum: [...CURRICULUM_SUBJECT_IDS],
      description: "The single closest curriculum subject for this session. Used to scope curriculum attribution — pick the best fit even if the topic is cross-cutting.",
    },
    problemCount: { type: Type.NUMBER },
    sessionBrief: {
      type: Type.OBJECT,
      description: "A short, student-facing intro that frames the upcoming activities. Written for the student, not the teacher.",
      properties: {
        title: {
          type: Type.STRING,
          description: "A friendly, engaging title for this activity set (e.g., 'The Alphabet Adventure', 'Fraction Explorers'). NOT the raw curriculum name.",
        },
        hook: {
          type: Type.STRING,
          description: "One engaging sentence that makes the topic feel relevant or exciting to the student (e.g., 'Letters are the building blocks of every word you'll ever read!').",
        },
        whyItMatters: {
          type: Type.STRING,
          description: "One sentence connecting this skill to something the student cares about (e.g., 'Knowing your letter sounds helps you read your favorite stories!').",
        },
      },
      required: ["title", "hook", "whyItMatters"],
    },
    items: {
      type: Type.ARRAY,
      description: "Ordered list of practice items. Each is one problem.",
      items: {
        type: Type.OBJECT,
        properties: {
          instanceId: {
            type: Type.STRING,
            description: "Unique ID (e.g., 'problem-1', 'problem-2')"
          },
          problemText: {
            type: Type.STRING,
            description: "The problem question or contextual prompt the student sees"
          },
          difficulty: {
            type: Type.STRING,
            enum: ["easy", "medium", "hard"],
            description: "Structural support tier for this problem: 'easy' (maximum scaffolding — concrete representation, full guidance), 'medium', or 'hard' (minimum scaffolding — symbolic, independent). Support/representation level ONLY — it NEVER means bigger numbers; the numberRange is owned by the grade-level scope.",
          },
          bloomLevel: {
            type: Type.STRING,
            enum: ["recall", "apply", "analyze", "evaluate"],
            description: "Bloom's cognitive tier this problem demands of the student: 'recall' (remember a fact or definition), 'apply' (carry out a known procedure), 'analyze' (break down relationships or compare), 'evaluate' (judge, justify, or critique). Choose based on the actual cognitive work the problem requires, not its difficulty.",
          },
          rationale: {
            type: Type.STRING,
            description: "Educational rationale for this problem"
          },
          teachingNote: {
            type: Type.STRING,
            description: "Brief teaching guidance for scaffolding"
          },
          visualPrimitive: {
            type: Type.OBJECT,
            nullable: true,
            description: "When set, the student answers by interacting with this visual primitive instead of text options. Set to null if no visual fits.",
            properties: {
              componentId: {
                type: Type.STRING,
                description: "Visual primitive ID from the catalog (e.g., 'fraction-circles', 'balance-scale')"
              },
              intent: {
                type: Type.STRING,
                description: "Natural-language instructions for the generator: what to build, target values, task type, difficulty context. The dedicated generator will handle full configuration."
              },
              numberRange: {
                type: Type.OBJECT,
                nullable: true,
                description: "Structured number range for this primitive, bound to the student's GRADE LEVEL (the scope ceiling). The scaffolding/difficulty level does NOT widen this range — it only changes representation and guidance. Required for math primitives that generate numbers (e.g., place-value-chart, base-ten-blocks, number-line). Null for non-numeric primitives.",
                properties: {
                  min: { type: Type.NUMBER, description: "Minimum value (inclusive) appropriate for this student's level" },
                  max: { type: Type.NUMBER, description: "Maximum value (inclusive) appropriate for this student's level" },
                },
                required: ["min", "max"],
              },
              successCriteria: {
                type: Type.OBJECT,
                properties: {
                  description: { type: Type.STRING, description: "What the student needs to do to answer correctly" },
                  targetValue: { type: Type.STRING, description: "Expected answer value for validation" },
                },
                required: ["description"],
              },
            },
            required: ["componentId", "intent", "numberRange", "successCriteria"],
          },
          standardProblem: {
            type: Type.OBJECT,
            nullable: true,
            description: "When visualPrimitive is null, this specifies a standard text-based problem type. Set to null if using a visual.",
            properties: {
              problemType: {
                type: Type.STRING,
                enum: ["multiple_choice", "true_false", "fill_in_blanks", "matching_activity", "sequencing_activity", "categorization_activity"],
              },
              generationIntent: {
                type: Type.STRING,
                description: "Detailed instructions for generating this specific problem"
              },
            },
            required: ["problemType", "generationIntent"],
          },
        },
        required: ["instanceId", "problemText", "difficulty", "bloomLevel", "rationale", "teachingNote"],
      },
    },
  },
  required: ["topic", "gradeLevel", "subject", "problemCount", "sessionBrief", "items"],
};

/**
 * Generate a practice manifest that pairs problems with visual primitives.
 * Supports optional progress callbacks for streaming UI updates.
 */
export interface PracticeManifestOptions {
  /** When true, forces every item to use a different visual primitive or problem type. Duplicate primitives are converted to standard problems. */
  enforceDiversity?: boolean;
  /** Primitives already used in this session with scores. Guides the model toward variety and appropriate difficulty. */
  sessionHistory?: Array<{ componentId: string; difficulty: string; score?: number; topic?: string }>;
  /** Target scaffolding mode (1-6) from the backend IRT calibration system. Controls difficulty via scaffolding level, not item content. */
  targetMode?: number;
  /** Pulse band context: 'current' (learning), 'review' (retest), 'frontier' (probing ahead). */
  band?: string;
  /** Cross-session primitive history from the backend. Used to avoid serving the same primitives repeatedly. */
  recentPrimitives?: Array<{ primitive_type: string; eval_mode: string; score: number; subskill_id: string }>;
  /** Pulse: the student. A pilot student is also offered unpromoted canvases (`agent-canvas/pilotVotes.ts`). */
  studentId?: string | null;
  /** Pulse: canvas and studio plan offers to use instead of retrieval (tests; `{canvases: [], plans: []}` turns them off). */
  practiceOffers?: PracticeOffers;
}

/**
 * Mode-based scaffolding descriptions for the Gemini prompt.
 * Maps IRT target_mode (1-6) to concrete content generation instructions.
 * This is the bridge between the backend calibration system and Gemini's output.
 *
 * IMPORTANT: mode controls the STRUCTURAL difficulty axis — representation
 * (concrete → pictorial → symbolic), guidance, and step count. It does NOT
 * control number magnitude. Number size is bound to the student's grade-level
 * scope (see numberRange), not to the mode. A student works with the same
 * grade-appropriate numbers at mode 1 and mode 6; only the scaffolding changes.
 */
const MODE_SCAFFOLDING: Record<number, { label: string; difficulty: string; instruction: string }> = {
  1: {
    label: 'Concrete manipulatives with full guidance',
    difficulty: 'easy',
    instruction: 'Use visual manipulatives (ten frames, counters, fraction circles, etc.) with full step-by-step guidance. Provide visual scaffolding for every step. The student should be able to see and interact with physical representations.',
  },
  2: {
    label: 'Pictorial with prompts',
    difficulty: 'easy',
    instruction: 'Use pictorial representations (drawings, diagrams, number lines) with guiding prompts. One layer of abstraction above concrete manipulatives. Provide visual support but let the student figure out the approach.',
  },
  3: {
    label: 'Pictorial, reduced prompts',
    difficulty: 'medium',
    instruction: 'Use pictorial representations but with minimal prompting. The student must self-organize their approach. Visual support is present but the student drives the reasoning.',
  },
  4: {
    label: 'Transitional: mixed symbolic/pictorial',
    difficulty: 'medium',
    instruction: 'Bridge between concrete and abstract. Mix some symbolic notation with pictorial support. Partial scaffolding — the student should be transitioning to working with numbers and symbols.',
  },
  5: {
    label: 'Fully symbolic, single operation',
    difficulty: 'hard',
    instruction: 'Abstract, symbolic problems with no visual scaffolding. The student works with numbers, equations, and symbolic notation directly. Single-operation problems requiring direct abstract reasoning.',
  },
  6: {
    label: 'Symbolic, multi-step or cross-concept',
    difficulty: 'hard',
    instruction: 'The most challenging level. Multi-step symbolic problems, cross-concept integration, or problems requiring the student to synthesize multiple skills. No scaffolding. Expect the student to work abstractly and independently, reasoning across multiple steps.',
  },
};

/**
 * Build the primitive diversity section based on cross-session history.
 */
const buildDiversityContext = (options?: PracticeManifestOptions): string => {
  const parts: string[] = [];

  if (options?.recentPrimitives && options.recentPrimitives.length > 0) {
    // Count frequency of each primitive type
    const freq: Record<string, number> = {};
    for (const rp of options.recentPrimitives) {
      freq[rp.primitive_type] = (freq[rp.primitive_type] || 0) + 1;
    }
    const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]);
    const overused = sorted.filter(([, count]) => count >= 3).map(([name]) => name);
    const recent = sorted.slice(0, 5).map(([name, count]) => `${name} (${count}x)`);

    parts.push(`\n## PRIMITIVE DIVERSITY (cross-session history)
The student has recently completed these primitives across past sessions: ${recent.join(', ')}.`);

    if (overused.length > 0) {
      parts.push(`AVOID these overused primitives if alternatives exist: ${overused.join(', ')}.
Choose different visual primitives from the catalog to keep the experience fresh.`);
    } else {
      parts.push('Vary the primitive selection to keep the experience engaging.');
    }
  }

  if (options?.sessionHistory && options.sessionHistory.length > 0) {
    const scored = options.sessionHistory.filter(h => h.score !== undefined && h.score >= 0);
    const generated = options.sessionHistory.filter(h => h.score === undefined || h.score < 0);

    // Extract topic context from all entries to maintain session coherence
    const allTopics = options.sessionHistory
      .map(h => h.topic)
      .filter((t): t is string => !!t);

    if (scored.length > 0) {
      parts.push(`Earlier in this session the student completed: ${scored.map(h => `${h.componentId} (${h.difficulty}, scored ${h.score}%)${h.topic ? ` — ${h.topic}` : ''}`).join(', ')}.`);
    }
    if (generated.length > 0) {
      parts.push(`These primitives are ALREADY QUEUED for this session and must NOT be repeated: ${generated.map(h => `${h.componentId}${h.topic ? ` (${h.topic})` : ''}`).join(', ')}. Pick a DIFFERENT primitive from the catalog.`);
    }
    if (allTopics.length > 0) {
      parts.push(`SESSION COHERENCE: This session is focused on: ${allTopics[0]}. Continue in the SAME skill area and grade level. Do NOT jump to an unrelated topic. Build on what came before — deepen the same concept with a different visual or increase difficulty.`);
    }
    if (scored.length > 0) {
      parts.push('Vary primitives when possible, but repeating at a harder level is fine.');
    }
  }

  return parts.join('\n');
};

// ===========================================================================
// Pulse batch manifest — multi-skill, one Gemini call
// ===========================================================================

/**
 * A single item spec passed into the Pulse batch generator.
 * Mirrors the relevant fields from PulseItemSpec.
 */
export interface PulseManifestItemInput {
  item_id: string;
  description: string;
  band: string;       // 'frontier' | 'current' | 'review'
  target_mode: number; // 1-6
  target_beta: number;
  skill_id: string;
  subskill_id: string;
  subject: string;
  /** The subskill's own grade ("Kindergarten", "1", ...); may sit above the student's. */
  grade?: string | null;
  // No primitive or eval mode: the manifest picks the primitive from the live
  // catalog, and resolvePulseEvalModes maps target_beta onto its fitting modes.
}

/**
 * Generate a practice manifest for ALL Pulse items in one Gemini call.
 *
 * Sends the full item queue so Gemini can diversify primitive selection
 * across the entire session.
 *
 * Each manifest item's instanceId matches the Pulse item_id, preserving
 * the identity chain from backend → manifest → renderer → result.
 */
export const generatePulseManifest = async (
  items: PulseManifestItemInput[],
  gradeLevel: string,
  callbacks?: PracticeManifestProgressCallback,
  options?: PracticeManifestOptions,
): Promise<PracticeManifest> => {
  const gradeLevelContext = getGradeLevelContext(gradeLevel);
  // The generic canvas host is never shown: a canvas reaches a Pulse item only as one matched to its skill
  // (`canvas:<id>` below), the same rule the lesson manifest follows (`withCanvasOffers`).
  const visualCatalog = buildPracticeVisualCatalogContext(['agent-canvas']);

  // Canvases and studio plans: the lesson manifest's matcher, with each Pulse item as one objective (id = item_id).
  callbacks?.onProgress?.('Matching hands-on canvases to skills...');
  const offers = options?.practiceOffers ?? await practiceCandidates({
    topic: 'Pulse practice session',
    gradeLevel,
    objectives: items.map((it) => ({ id: it.item_id, text: it.description, ...(it.grade ? { grade: it.grade } : {}) })),
    studentId: options?.studentId,
  });
  const canvasesFor = (id: string) => offers.canvases.filter((o) => o.objectiveIds.includes(id));
  const plansFor = (id: string) => offers.plans.filter((o) => o.objectiveIds.includes(id));
  const offeredFor = (id: string) => new Set([
    ...canvasesFor(id).map((o) => `${CANVAS_PREFIX}${o.entry.id}`),
    ...plansFor(id).map((o) => `${PLAN_PREFIX}${o.plan.id}`),
  ]);

  callbacks?.onProgress?.(`Designing ${items.length} Pulse activities...`);

  const diversityContext = buildDiversityContext(options);

  // Build per-item specifications for the prompt
  const itemSpecList = items.map((item, i) => {
    const tier = betaToScaffoldingMode(item.target_beta);
    const scaffolding = MODE_SCAFFOLDING[tier];
    const bandLabel = item.band === 'frontier' ? 'FRONTIER PROBE (student may not know this yet — fair assessment, no assumed instruction)'
      : item.band === 'review' ? 'REVIEW (student has seen this — focus on recall and fluency)'
      : 'CURRENT LEARNING (actively learning — balance challenge with support)';

    return `### Item ${i + 1}: "${item.item_id}"
- Skill: ${item.description}${item.grade ? `
- Skill grade: ${item.grade}` : ''}
- Band: ${bandLabel}
- Scaffolding: Mode ${tier}/6 — "${scaffolding.label}" (difficulty: ${scaffolding.difficulty})
- ${scaffolding.instruction}${canvasesFor(item.item_id).map((o) => `
- Matched hands-on canvas: "${CANVAS_PREFIX}${o.entry.id}" — "${o.entry.title}": the learner will ${o.entry.action.join(' and ')}. ${o.entry.summary}`).join('')}${plansFor(item.item_id).map((o) => `
- Matched practice session: "${PLAN_PREFIX}${o.plan.id}" — "${o.plan.title}": ${o.plan.idea}`).join('')}`;
  }).join('\n\n');
  const anyOffer = offers.canvases.length > 0 || offers.plans.length > 0;
  const exampleOffer = offers.canvases[0] ? `${CANVAS_PREFIX}${offers.canvases[0].entry.id}` : offers.plans[0] ? `${PLAN_PREFIX}${offers.plans[0].plan.id}` : '';
  const offerBlock = !anyOffer ? '' : `
## MATCHED CANVASES AND PRACTICE SESSIONS
Some items list a "Matched hands-on canvas" or "Matched practice session". Each was written for that skill and checked before it shipped (a canvas was played to its goal and through a wrong attempt in a browser). When an item lists one, it is that item's activity unless a specialist primitive in the catalog models the skill better: set "visualPrimitive.componentId" to the id exactly as listed (for example "${exampleOffer}"), "intent" to the skill, and "numberRange" to null. Do NOT supply its values, problems or goal. Use a listed id only on the item that lists it.
`;

  const prompt = `You are an educational content designer creating a Lumina Pulse session — an adaptive, multi-skill practice loop.

ASSIGNMENT: Generate ${items.length} practice activities, one for each skill below. Each activity is for a DIFFERENT skill.
TARGET AUDIENCE: ${gradeLevelContext}

${visualCatalog}

## SUBJECT (required)
Set "subject" to the single closest curriculum subject for this Pulse session — one of MATHEMATICS, LANGUAGE_ARTS, SCIENCE, SOCIAL_STUDIES.

## SESSION BRIEF (required)
Generate a "sessionBrief" — a short, student-facing intro for this Pulse session:
- "title": A fun, engaging name. Examples: "Number Ninja Challenge", "Math Mix-Up", "Brain Boost".
- "hook": One exciting sentence that pulls the student in.
- "whyItMatters": One sentence connecting these skills to something they care about.

## ITEM SPECIFICATIONS
Each item below has its own skill, scaffolding level, and band context. Generate one manifest item per specification.
CRITICAL: The "instanceId" for each item MUST match the item_id given below (e.g., "${items[0]?.item_id}").

${itemSpecList}
${offerBlock}
## YOUR TASK

For each item, decide:
1. Is there a visual primitive that would create a BETTER learning experience than multiple choice?
   - If YES: set "visualPrimitive" with componentId, intent, and successCriteria. Set "standardProblem" to null.
   - If NO: set "standardProblem" with problemType and generationIntent. Set "visualPrimitive" to null.
2. EVERY item must have exactly one of: visualPrimitive OR standardProblem (never both, never neither)

## VISUAL PRIMITIVE RULES
- The "intent" field is natural language describing what the generator should build. Dedicated generators handle configuration.
- "numberRange": For math primitives that work with numbers, set numberRange to {min, max} appropriate for the item's GRADE LEVEL only. The scaffolding mode does NOT change the size of the numbers — it changes representation (concrete → symbolic) and guidance. Same grade = same number range across all modes. Grade-bound ranges:
  * Kindergarten: {"min": 1, "max": 10}
  * Grade 1: {"min": 1, "max": 20}
  * Grade 2: {"min": 10, "max": 100}
  * Grade 3: {"min": 100, "max": 1000}
  * Grade 4: {"min": 100, "max": 9999}
  * Grade 5+: {"min": 1000, "max": 99999}
  Set to null for non-numeric primitives.
- successCriteria.description: tell the student what to DO
- successCriteria.targetValue: the expected answer
- Match the difficulty/scaffolding level specified per item. This changes representation and guidance ONLY, never number magnitude: item at mode 1 should use concrete manipulatives; item at mode 5 should use abstract symbolic — both with grade-appropriate numbers.

## DIVERSITY ACROSS THE SESSION (CRITICAL)
You are generating ${items.length} activities that the student will see in sequence. Variety is essential:
- Use DIFFERENT visual primitives for different items. Do NOT repeat the same componentId.
- If two skills are similar (e.g., both counting skills), pick DIFFERENT primitives for each.
  For example: one could use "ten-frame", the other "base-ten-blocks", another "counting-board", another "number-line".
- Consult the full visual primitive catalog above — there are many options beyond the obvious choice.
- Only fall back to standard problems when no visual primitive fits the skill.
${diversityContext}

## PROBLEM VARIETY
- Math topics: aim for 80%+ visual primitives with maximum variety
- Each item should feel distinct in how the student interacts with it

Now generate the practice manifest.
Return ONLY valid JSON matching the schema.`;

  callbacks?.onProgress?.('AI is designing your session...');

  const responseStream = await ai.models.generateContentStream({
    model: "gemini-flash-latest",
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: "application/json",
      responseSchema: practiceManifestSchema,
    },
  });

  let accumulatedText = '';
  let chunkCount = 0;
  for await (const chunk of responseStream) {
    if (chunk.text) {
      accumulatedText += chunk.text;
      chunkCount++;
      if (chunkCount % 3 === 0) {
        callbacks?.onProgress?.('Generating activity details...');
      }
    }
  }

  if (!accumulatedText) throw new Error("No Pulse manifest returned");

  callbacks?.onProgress?.('Parsing manifest...');

  let jsonStr = accumulatedText.trim();
  const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (match) jsonStr = match[1].trim();

  const firstOpen = jsonStr.indexOf('{');
  const lastClose = jsonStr.lastIndexOf('}');
  if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
    jsonStr = jsonStr.substring(firstOpen, lastClose + 1);
  }

  const manifest = JSON.parse(jsonStr) as PracticeManifest;

  // Fix instanceIds: Gemini might use "problem-1" instead of the pulse item_id.
  // Re-stamp to ensure the identity chain is intact.
  // Stamp the subskill each item serves: the generator builds from it, not
  // from the manifest's paraphrase (problemText / intent).
  for (let i = 0; i < manifest.items.length && i < items.length; i++) {
    manifest.items[i].instanceId = items[i].item_id;
    manifest.items[i].objective = {
      id: items[i].subskill_id,
      text: items[i].description,
      ...(items[i].grade ? { grade: items[i].grade as string } : {}),
    };
  }

  // The engine's difficulty is set in code, never left to the manifest's own pick:
  // config.difficulty follows target_beta's tier, standard problems its Bloom tier.
  for (let i = 0; i < manifest.items.length && i < items.length; i++) {
    const item = manifest.items[i];
    const scaffolding = MODE_SCAFFOLDING[betaToScaffoldingMode(items[i].target_beta)];
    item.difficulty = scaffolding.difficulty as typeof item.difficulty;
    if (item.standardProblem) item.standardProblem.evalMode = betaToBloomsTier(items[i].target_beta);
  }

  // A `canvas:<id>` / `plan:<id>` pick becomes its host primitive with the id in code-set config, so the generator
  // serves that canvas or plan and does not choose (or author) again.
  const placed: string[] = [];
  for (let i = 0; i < manifest.items.length && i < items.length; i++) {
    const visual = manifest.items[i].visualPrimitive;
    const cid = visual?.componentId as string | undefined;
    if (!visual || !cid) continue;
    const isCanvas = cid.startsWith(CANVAS_PREFIX), isPlan = cid.startsWith(PLAN_PREFIX);
    if (!isCanvas && !isPlan && cid !== 'agent-canvas') continue;
    const found = isCanvas ? findCanvas(cid.slice(CANVAS_PREFIX.length)) : null;
    const plan = isPlan ? studioPlan(cid.slice(PLAN_PREFIX.length)) : undefined;
    if (offeredFor(items[i].item_id).has(cid) && (found || plan)) {
      if (found) {
        visual.componentId = 'agent-canvas';
        visual.config = { canvasId: found.entry.id, ...(found.pilot && options?.studentId ? { pilotStudentId: String(options.studentId) } : {}) };
      } else {
        visual.componentId = 'practice-studio';
        visual.config = { plan: plan!.id };
      }
      visual.numberRange = null;
      placed.push(`${items[i].item_id}=${cid}`);
      continue;
    }
    // A bare host or an id this item was not offered: Pulse never has a canvas authored live.
    console.log(`[Pulse] ${cid} was not offered for ${items[i].item_id} → standard multiple_choice`);
    manifest.items[i].visualPrimitive = null;
    manifest.items[i].standardProblem = {
      problemType: 'multiple_choice',
      generationIntent: items[i].description,
      evalMode: betaToBloomsTier(items[i].target_beta),
    };
  }
  if (anyOffer) console.log(`[Pulse] offered ${[...offers.canvases.map((o) => `${CANVAS_PREFIX}${o.entry.id}${o.pilot ? ' (pilot)' : ''}`), ...offers.plans.map((o) => `${PLAN_PREFIX}${o.plan.id}`)].join(', ')}; placed ${placed.join(', ') || 'none'}`);

  // Post-manifest diversity enforcement: convert duplicate visual primitives.
  // Two different canvases (or plans) are different activities, so the key includes the placed id.
  const visualKey = (v: VisualPrimitiveSpec) =>
    `${v.componentId}${v.config?.canvasId ? `:${String(v.config.canvasId)}` : v.config?.plan ? `:${String(v.config.plan)}` : ''}`;
  const seenVisuals = new Set<string>();
  const fallbackTypes = ['multiple_choice', 'true_false', 'fill_in_blanks', 'matching_activity'];
  let fallbackIdx = 0;
  for (let i = 0; i < manifest.items.length; i++) {
    const item = manifest.items[i];
    if (item.visualPrimitive) {
      const cid = visualKey(item.visualPrimitive);
      if (seenVisuals.has(cid)) {
        const fallback = fallbackTypes[fallbackIdx % fallbackTypes.length];
        fallbackIdx++;
        const input = i < items.length ? items[i] : undefined;
        console.log(`[Pulse] Diversity: duplicate visual "${cid}" → standard "${fallback}" for ${item.instanceId}`);
        item.standardProblem = {
          problemType: fallback as any,
          generationIntent: `Generate a ${fallback.replace(/_/g, ' ')} problem about: ${item.problemText}`,
          evalMode: input ? betaToBloomsTier(input.target_beta) : undefined,
        };
        item.visualPrimitive = null;
      } else {
        seenVisuals.add(cid);
      }
    }
  }

  // Safety net: items with neither visual nor standard
  const orphanFallbacks = ['multiple_choice', 'true_false', 'fill_in_blanks'];
  let orphanIdx = 0;
  for (let i = 0; i < manifest.items.length; i++) {
    const item = manifest.items[i];
    if (!item.visualPrimitive && !item.standardProblem) {
      const fallback = orphanFallbacks[orphanIdx % orphanFallbacks.length];
      orphanIdx++;
      const input = i < items.length ? items[i] : undefined;
      console.log(`[Pulse] Item ${item.instanceId} missing type — assigning ${fallback}`);
      item.standardProblem = {
        problemType: fallback as any,
        generationIntent: `Generate a ${fallback.replace(/_/g, ' ')} problem about: ${item.problemText}`,
        evalMode: input ? betaToBloomsTier(input.target_beta) : undefined,
      };
    }
  }

  // Map the engine's target_beta onto the chosen primitive's fitting modes (pins
  // visualPrimitive.targetEvalMode). Runs last so it sees the final visuals.
  callbacks?.onProgress?.('Matching difficulty to each activity...');
  const modePicks = await resolvePulseEvalModes(manifest, items, gradeLevel);

  // No mode of the chosen component fits the subskill: a text problem built
  // from the subskill beats a visual that teaches something else.
  for (const pick of modePicks.filter((p) => p.source === 'no-fit')) {
    const i = manifest.items.findIndex((mi) => mi.instanceId === pick.instanceId);
    if (i < 0) continue;
    const item = manifest.items[i];
    console.log(`[Pulse] No fitting mode on ${pick.componentId} for ${item.instanceId} → standard multiple_choice`);
    item.visualPrimitive = null;
    item.standardProblem = {
      problemType: 'multiple_choice',
      generationIntent: items[i].description,
      evalMode: betaToBloomsTier(items[i].target_beta),
    };
  }

  const visualCount = manifest.items.filter(i => i.visualPrimitive).length;
  const standardCount = manifest.items.filter(i => i.standardProblem).length;
  console.log(`[Pulse] Manifest generated: ${manifest.items.length} items`);
  manifest.items.forEach((item, i) => {
    const type = item.visualPrimitive ? `visual:${item.visualPrimitive.componentId}` : `standard:${item.standardProblem?.problemType}`;
    console.log(`[Pulse]   ${i + 1}. ${item.instanceId} → ${type} (${item.difficulty})`);
  });
  console.log(`[Pulse]   Visual: ${visualCount}, Standard: ${standardCount}`);

  callbacks?.onProgress?.(`Manifest ready: ${manifest.items.length} activities (${visualCount} interactive, ${standardCount} text)`);

  return manifest;
};
