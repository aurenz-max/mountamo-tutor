import { pictureCardFor } from '../picture-card/generate-picture-card';
import { pieceModes } from '../director/beta/pieces';
import { addSpokenPiece, nameOnDrawing } from '../director/beta/lessonPlan';
import { thingsWithParts } from '../../things/lessonThings';
import { practiceCandidates, findCanvas, isPreschoolCanvas, isPreschoolLesson, PRESCHOOL_LESSON, type CanvasOffer } from '../core/agent-canvas/canvasCandidates';
import { MISCONCEPTIONS } from '../misconceptions/registry';
import { Type, Schema, ThinkingLevel } from "../aiProvider/aiTypes";

import {
  ExhibitManifest,
  ManifestItem,
  CURRICULUM_SUBJECT_IDS,
} from "../../types";

import { ai } from "../aiClient";

// Import modular catalog (Phase 3 refactor)
import { UNIVERSAL_CATALOG } from './catalog';
import { AFFORDANCE_LEGEND, AFFORDANCE_TAGS_DEFAULT, hasAffordanceTags, renderAffordanceTag } from './catalog/affordances';

// Dedicated post-manifest eval-mode resolution (authoritative selector; the
// inline curator pin is now a fallback). See resolveLessonEvalModes.ts.
import { resolveLessonEvalModes } from './resolveLessonEvalModes';

// Optional TypeSafe specialist suggestions (env flag LUMINA_TYPESAFE_SUGGESTIONS,
// default off). Failsafe lives in that module: timeout, breaker, never throws.
import { fetchSpecialistSuggestions, suggestionArmFromEnv } from './typesafe/specialistSuggestions';

// Type-only import — keeps the client-side auth stack out of this
// server-rendered module (the fetch lives in studentContext/fetchGenerationContext)
import type { StudentGenerationContext } from '../studentContext/types';

// Flatten/enrich moved to flattenManifest.ts (pure, client-safe) so the
// code-built pulse-check manifest can import them without dragging this
// module's server-only AI client into a client bundle. Re-exported
// here for back-compat.
export { flattenManifestToLayout, enrichManifestWithLayout } from './flattenManifest';
import { enrichManifestWithLayout } from './flattenManifest';

/**
 * Convert grade level to descriptive educational context for prompts
 */
const getGradeLevelContext = (gradeLevel: string): string => {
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

/**
 * Build the per-student personalization block for the manifest prompt.
 *
 * The data comes from the backend's IRT/mastery state, keyed by resolving
 * each objective to a curriculum subskill (embedding retrieval with abstain).
 * The numbers are surfaced as-is; this block only translates them into
 * curator-level guidance — which phases to weight, which difficulty to set.
 * Returns '' when no usable context exists so the prompt is unchanged for
 * unpersonalized generation.
 */
export const buildStudentContextBlock = (
  studentContext?: StudentGenerationContext | null
): string => {
  if (!studentContext?.available || !studentContext.objectives?.length) return '';

  const lines = studentContext.objectives.map(
    (o, i) => `${i + 1}. "${o.objectiveText}" — ${o.summary}`
  );

  return `

## STUDENT PROFILE (IRT model state — personalize the blueprint for THIS student)
${studentContext.overallSummary || ''}
Per-objective state (objectives resolved to curriculum subskills via retrieval):
${lines.join('\n')}

HOW TO PERSONALIZE (apply per objective, based on its state above):
- STRUGGLING (P(correct) below ~55%, or mastery gate 0-1 with recorded attempts): weight that objective's components toward Phase 1-2 (Introduce/Visualize); place a worked-example or explainer component BEFORE any practice; set config.difficulty to "easy" on practice components.
- NEW MATERIAL (no recorded attempts): standard grade-level progression, but start gently — full Introduce phase before any practice.
- ON TRACK (P(correct) roughly 55-80%): standard balanced progression.
- STRONG (P(correct) above ~80%, or mastery gate 3-4): compress Phase 1, weight toward Phase 3 (Apply) and the finalAssessment; set config.difficulty to "hard".
- NO CURRICULUM MATCH for an objective: use grade-level defaults for it.

PERSONALIZATION RULES:
- Personalization changes component selection, phase weighting, and difficulty config ONLY.
- NEVER mention scores, gates, probabilities, or mastery state in any student-facing title or intent.
- NEVER reveal answers or weaken a component's pedagogy to make it "easier".`;
};

/**
 * Build the student VOICE block — personal framing, words only.
 *
 * Deliberately separate from buildStudentContextBlock: the IRT block governs
 * structure (component selection, phase weighting, difficulty config); this
 * block governs language (greeting, theming, continuity). Keeping the two
 * authorities separate is the proven words-vs-numbers division — prompt-level
 * instructions are reliable for voice precisely because there is no numeric
 * constraint for the LLM to trade off against.
 *
 * Returns '' when no persona exists so the prompt is unchanged.
 */
export const buildStudentVoiceBlock = (
  studentContext?: StudentGenerationContext | null,
  /** Objectives in this lesson. At one objective (a PreK lesson) the 2-4
   *  components ARE the lesson, so "at most 2 themed" would read as a limit
   *  that is not there — code picks the line, the prompt does not count. */
  lessonObjectiveCount?: number,
): string => {
  const persona = studentContext?.studentProfile;
  if (!persona) return '';

  const facts: string[] = [];
  if (persona.firstName) facts.push(`- Name: ${persona.firstName} (address the student directly by name)`);
  if (persona.interests?.length) facts.push(`- Interests: ${persona.interests.join(', ')}`);
  if ((persona.currentStreak ?? 0) >= 2) facts.push(`- Learning streak: ${persona.currentStreak} days running`);
  if (persona.lastSession) facts.push(`- ${persona.lastSession.summary}`);
  if (facts.length === 0) return '';

  return `

## STUDENT VOICE (personal framing — affects WORDS ONLY)
${facts.join('\n')}

HOW TO USE THE VOICE:
- curatorBrief: open by greeting the student by name and connect today's topic to what they did last session (e.g. "Last time you worked with ten frames — today we're building on that"). Celebrate an active streak in one short phrase.
- Component intents: where an interest fits the content NATURALLY, instruct the generator to theme word problems, examples, or story contexts around it.

VOICE RULES (hard constraints):
${lessonObjectiveCount === 1
  ? "- This lesson has ONE objective, so its components are the whole lesson: theme EVERY component intent with the same interest where it fits the content, so the child meets one consistent world."
  : "- Theme AT MOST 2 component intents with the student's interests. Every other component intent must stay interest-neutral — count your themed intents before finalizing. A lesson where everything is themed reads as gimmicky and dilutes the content."}
- The voice changes WORDING ONLY. It must NEVER change component selection, phase weighting, difficulty, counts, number ranges, or scope — those are owned by the STUDENT PROFILE calibration and the pedagogical scope.
- Only use the facts listed above. NEVER invent details about the student.
- NEVER weaken pedagogy for the sake of a theme; if an interest does not fit the content, skip it.
- NEVER mention this data block, profiles, or personalization mechanics in student-facing text.`;
};


// ============================================================================
// MANIFEST-FIRST ARCHITECTURE
// ============================================================================

// UNIVERSAL_CATALOG is now imported from './catalog' (Phase 3 refactor)
// This reduces context debt by splitting the catalog into domain-specific modules:
//   - catalog/math.ts (23 components)
//   - catalog/engineering.ts (4 components)
//   - catalog/science.ts (2 components)
//   - catalog/literacy.ts (2 components)
//   - catalog/media.ts (4 components)
//   - catalog/assessment.ts (2 components)
//   - catalog/core.ts (12 components)
//
// To add a new primitive, add it to the appropriate domain catalog file.
// The UNIVERSAL_CATALOG is automatically aggregated from all domain catalogs.

// Re-export for backward compatibility
export { UNIVERSAL_CATALOG };

/**
 * Schema for a single component within an objective
 * Note: componentId is not enum-constrained in the schema because the catalog
 * has 100+ entries which can exceed AI structured output limits.
 * The prompt text already lists all valid component IDs.
 */
const objectiveComponentSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    componentId: {
      type: Type.STRING,
      description: "Component type from the universal catalog. Must be one of the component IDs listed in the prompt."
    },
    instanceId: {
      type: Type.STRING,
      description: "Unique identifier for this instance (e.g., 'obj1-number-line-1', 'obj2-concept-cards')"
    },
    title: {
      type: Type.STRING,
      description: "Display title/heading for this section"
    },
    intent: {
      type: Type.STRING,
      description: "Detailed instructions for what content to generate. MUST directly address the parent objective."
    },
    config: {
      type: Type.OBJECT,
      description: "Optional configuration hints and educational context",
      properties: {
        // Eval mode (which SKILL a component teaches) is resolved authoritatively
        // downstream by resolveLessonEvalModes — deliberately NOT chosen here.
        difficulty: { type: Type.STRING, enum: ['easy', 'medium', 'hard'], description: "Structural support tier for this component: 'easy' (max scaffolding), 'medium', or 'hard' (min scaffolding). Support level only — never a bigger number range." },
        count: { type: Type.NUMBER, description: "Number of items to generate" }
      }
    }
  },
  required: ["componentId", "instanceId", "title", "intent"]
};

/**
 * Manifest Schema for structured output - OBJECTIVE-CENTRIC design
 * Each objective gets its own dedicated set of components (1-to-many)
 */
const manifestSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    gradeLevel: { type: Type.STRING },
    subject: {
      type: Type.STRING,
      enum: [...CURRICULUM_SUBJECT_IDS],
      description: "The single closest curriculum subject for this lesson. Used to scope curriculum attribution — pick the best fit even if the topic is cross-cutting.",
    },
    themeColor: {
      type: Type.STRING,
      description: "Hex color code for the exhibit theme (e.g., #3b82f6)"
    },
    // Curator brief is standalone - introduces all objectives
    curatorBrief: {
      type: Type.OBJECT,
      description: "The introductory curator-brief component (always first)",
      properties: {
        instanceId: { type: Type.STRING },
        title: { type: Type.STRING },
        intent: { type: Type.STRING }
      },
      required: ["instanceId", "title", "intent"]
    },
    // Each objective gets its own dedicated components
    objectiveBlocks: {
      type: Type.ARRAY,
      description: "Array of objective blocks. Each objective has its own dedicated components that teach ONLY that objective.",
      items: {
        type: Type.OBJECT,
        properties: {
          objectiveId: {
            type: Type.STRING,
            description: "The objective ID (e.g., 'obj1', 'obj2')"
          },
          objectiveText: {
            type: Type.STRING,
            description: "The full learning objective text"
          },
          objectiveVerb: {
            type: Type.STRING,
            description: "The Bloom's taxonomy verb (identify, explain, apply, etc.)"
          },
          components: {
            type: Type.ARRAY,
            description: "2-4 components dedicated to teaching THIS specific objective. Order matters: start with introduction/explanation, then practice/application.",
            items: objectiveComponentSchema
          }
        },
        required: ["objectiveId", "objectiveText", "objectiveVerb", "components"]
      }
    },
    // Final assessment covers all objectives
    finalAssessment: {
      type: Type.OBJECT,
      description: "Optional final knowledge-check or flashcard-deck that assesses ALL objectives together",
      properties: {
        componentId: {
          type: Type.STRING,
          enum: ["knowledge-check", "flashcard-deck"],
          description: "Either knowledge-check or flashcard-deck"
        },
        instanceId: { type: Type.STRING },
        title: { type: Type.STRING },
        intent: {
          type: Type.STRING,
          description: "Should assess understanding across ALL learning objectives"
        },
        config: {
          type: Type.OBJECT,
          properties: {
            count: { type: Type.NUMBER, description: "Number of problems to generate" }
          }
        }
      },
      required: ["componentId", "instanceId", "title", "intent"]
    }
  },
  required: ["topic", "gradeLevel", "subject", "themeColor", "curatorBrief", "objectiveBlocks"]
};

/**
 * Progress callback for manifest generation
 */
export interface ManifestProgressCallback {
  onThinking?: (thought: string) => void;
  onProgress?: (message: string) => void;
  onPartialManifest?: (partial: Partial<ExhibitManifest>) => void;
}

/**
 * Generate Exhibit Manifest with Streaming (Phase 1 - The Blueprint)
 * This creates a plan for what components to use WITHOUT generating content
 * Supports real-time progress updates and thinking visibility
 */
/**
 * Per-call switches for the manifest prompt. Each has a production default
 * (a constant next to the feature) and an explicit on/off so
 * `/api/lumina/topic-trace` can run both arms and `scripts/affordance-ab.mjs`
 * can measure a prompt change as a number — supply per grade, symbolic
 * openers, caregiver placement — before it is trusted.
 */
export interface ManifestPromptOptions {
  /** Render each tagged catalog line's affordance tag + the legend.
   *  Default `AFFORDANCE_TAGS_DEFAULT` (catalog/affordances.ts). */
  affordanceTags?: boolean;
  /**
   * Per-objective specialist candidates from a fast typed ranker (TypeSafe,
   * service/manifest/typesafe/). Rendered as ONE suggestion block under the
   * objectives — candidates the curator may take or ignore, never a rule; the
   * phase ladder and scaffold choices stay the curator's. Off by default and
   * NOT on the production path: `/api/lumina/topic-trace ?suggestions=typesafe`
   * and scripts/typesafe-suggest-ab.mjs measure it. Pattern:
   * docs.typesafe.ai/cookbooks/skill_suggestion.md (agent keeps its judgment;
   * one extra line names what to look at first).
   */
  specialistSuggestions?: SpecialistSuggestion[];
  /** The launching student. A pilot student is asked to vote on an unvoted canvas (`agent-canvas/pilotVotes.ts`). */
  studentId?: string | null;
  /** Canvas offers to use instead of retrieval (a bench arm; `[]` turns canvases off). */
  canvasOffers?: CanvasOffer[];
  /**
   * The plan is for the tutor session (`service/director/beta/lessonPlan.ts`): a pool the tutor picks from as the child goes, one
   * activity on the board at a time. Only what that session can judge and this child can work is offered.
   */
  tutor?: boolean;
}

/** What the planner is told when the tutor, not a page, runs the lesson. */
const tutorBlock = (objectives: number): string => `## THIS LESSON IS TAUGHT LIVE, ONE ACTIVITY AT A TIME

A tutor sits with the child and brings these activities to one board, one after another, choosing the order and which to skip as the child goes. Plan the set it chooses from:
- ${objectives === 1 ? '5 or 6 activities for the one objective' : '3 or 4 activities for each objective'}: this replaces "2-4 components" everywhere.
- Every activity is a different one: never the same component twice in the lesson, and no two that ask for the same act (tapping named parts twice is one act). Mix them: look and find, compare, sort, build or move, tell.
- When the topic names two or more things ("backhoes and excavators"), every one of them is really met, and at least one activity puts them side by side. A lesson about two things that only shows one has failed.
- An activity earns its place by what it will show about THIS topic. Leave out one whose projects, scenes or cards come from somewhere else (blocks to build a farmer's truck in a lesson about diggers), one that swaps the objective for an idea it does not name (balancing a lever when the child is naming parts), and one that would stand for real things with small stand-in pictures: a sort of two machines is only worth it when each card shows the machine or its real part.
- At least one activity is answered by SPEAKING: its tag says "answers: spoken" (or it has a way to work it by voice), and its intent says what the child says aloud in a word or a few (names the part, says how many, tells why). Place it after the child has met the idea with their hands. The rest are worked by hand; the tutor says everything aloud.
- No finalAssessment: the tutor checks as it goes.

`;

/**
 * The catalog a lesson at this level may choose from. A toddler or preschool lesson loses every `scene3d` primitive
 * (orbit, pan or steer a 3D camera): a 3-5 year old cannot operate one, and a topic match (the construction-site
 * diorama for "Excavators and dump trucks") otherwise pulls it in after the pre-K canvases.
 */
export const catalogForGradeLevel = <T extends { scene3d?: true }>(
  catalog: readonly T[],
  gradeLevel?: string | null,
  objectives?: ReadonlyArray<{ grade?: string }>,
): T[] => (isPreschoolLesson(gradeLevel, objectives) ? catalog.filter(c => !c.scene3d) : [...catalog]);

/** The catalog id the curator sees for one canvas. The manifest's pick is mapped back by `applyCanvasPicks`. */
export const CANVAS_ENTRY_PREFIX = 'canvas:';

/**
 * The catalog with this lesson's canvas offers as their own entries, in place of the generic `agent-canvas` host. A
 * canvas the curator can see is one that matched an objective; without offers no canvas is shown at all.
 * practice-studio is never shown (USER 2026-12-09: sunset from the manifest; canvases are the Apply step).
 * `preschool`: a preschool lesson is made of several canvases (USER 2026-12-10), so a PK canvas is offered for any phase
 * and more than one per objective. A K canvas offered to it (no PK one matched) keeps the Apply text.
 */
/** A canvas built for a wrong idea on this learner's record says so, in the registry's words. A fact about the offer. */
const targetedLine = (o: CanvasOffer): string => {
  const ideas = (o.targets ?? []).map(id => MISCONCEPTIONS.get(id)?.idea).filter(Boolean);
  return ideas.length ? ` Built to find and fix a wrong idea this learner has shown: ${ideas.map(i => `"${i}"`).join(' and ')}` : '';
};

export const withCanvasOffers = (
  catalog: typeof UNIVERSAL_CATALOG,
  offers: readonly CanvasOffer[],
  objectives?: Array<{ id: string }>,
  preschool = false,
): typeof UNIVERSAL_CATALOG => {
  const host = catalog.find(c => c.id === 'agent-canvas');
  const rest = catalog.filter(c => c.id !== 'agent-canvas' && c.id !== 'practice-studio');
  const number = (id: string) => { const i = objectives?.findIndex(o => o.id === id) ?? -1; return i >= 0 ? String(i + 1) : null; };
  if (!host || !offers.length) return rest;
  return [...rest, ...offers.map(o => {
    const matched = o.objectiveIds.map(number).filter(Boolean);
    const run = preschool && isPreschoolCanvas(o.entry);
    return {
      ...host,
      ...(run ? { affordances: { ...host.affordances, reader: 'none', role: ['introduce', 'visualize', 'apply'] } } : {}),
      id: `${CANVAS_ENTRY_PREFIX}${o.entry.id}`,
      description: `Hands-on canvas "${o.entry.title}" (${run ? 'Introduce, Visualize or Apply' : 'Apply'}; the learner will ${o.entry.action.join(' and ')}; models ${o.entry.mechanism}): ${o.entry.summary} The learner operates it through ${o.entry.problems} problems that get harder and remove support; each was played to its goal and through a wrong attempt in a browser before it shipped.${matched.length ? ` Matched to objective ${matched.join(' and ')}.` : o.topicOnly ? ` Shares the lesson's topic; its skill is its own.` : ''}${targetedLine(o)}`,
      constraints: `Grades ${o.entry.grades.join(', ')}. ${run ? 'Any phase of the objective it practises, with other canvases before or after it; use it once in the lesson.' : 'The Apply step of the objective it practises, at most one canvas per objective.'} The manifest must NOT supply the canvas, its values or its goal.`,
      // Not a registered component id: `applyCanvasPicks` maps it back to 'agent-canvas' before anything else reads it.
    } as unknown as (typeof UNIVERSAL_CATALOG)[number];
  })];
};

/** The canvas offer for a preschool lesson: several short canvases in a row are the lesson. */
const preschoolCanvasBlock = (offers: readonly CanvasOffer[], count: number): string => `CANVASES (catalog ids starting '${CANVAS_ENTRY_PREFIX}') — this lesson is for a preschool child who cannot read and can do one simple hand action at a time. A canvas fills the screen with one small world: the child taps or drags one thing, the tutor speaks the task, and a wrong move can be tried again at once. Those marked Grades PK are made for this child, and nothing else in the catalog is as easy to operate, so the lesson is made of them: ${count === 1 ? 'place it' : `place all ${count} of them`}, easiest first, each once, in the block of an objective it matched. Retrieval has already checked that each matched one practises that objective's skill or its first step, so they belong here even when their titles differ from the topic.${offers.some(o => o.topicOnly) ? " One that shares the lesson's topic is there because the child came for that topic: place it after the matched ones, in the last objective's block." : ''} A PK canvas can be the Introduce, Visualize or Apply step, in place of an article, a simulator or another counting or sorting tool, and one objective can hold several: an objective with canvases needs no other component. A canvas marked only for Grade K is the Apply step of its objective. Use the catalog id exactly as listed (for example '${CANVAS_ENTRY_PREFIX}${offers[0].entry.id}') and write the intent as the skill the child practises.

`;

/**
 * Map each `canvas:<id>` pick back to the host primitive with `config.canvasId`, so the generator serves that canvas
 * and does not choose again. An id outside the library and the pilot keeps the host with no id (the generator's own
 * pick runs). Returns the canvases placed.
 * `offers`: a preschool lesson's, whose canvases run short (`PRESCHOOL_LESSON`). One that only shares the topic carries
 * `config.ownSkill`, which keeps its result out of the objective whose block it sits in (`usePrimitiveEvaluation`).
 */
export const applyCanvasPicks = (manifest: ExhibitManifest, studentId?: string | null, offers?: readonly CanvasOffer[]): string[] => {
  const placed: string[] = [];
  for (const block of manifest.objectiveBlocks ?? []) {
    for (const c of block.components ?? []) {
      if (!c.componentId?.startsWith(CANVAS_ENTRY_PREFIX)) continue;
      const id = c.componentId.slice(CANVAS_ENTRY_PREFIX.length);
      (c as { componentId: string }).componentId = 'agent-canvas';
      const found = findCanvas(id);
      if (found) {
        // A pilot canvas carries the student, so the finished lesson can record whose vote it is.
        c.config = { ...(c.config ?? {}), canvasId: id, ...(found.pilot && studentId ? { pilotStudentId: studentId } : {}),
          ...(offers ? { maxProblems: PRESCHOOL_LESSON.perCanvas } : {}),
          ...(offers?.some(o => o.entry.id === id && o.topicOnly) ? { ownSkill: { title: found.entry.title, skill: found.entry.summary, subject: found.entry.subject } } : {}) };
        placed.push(id);
      } else {
        console.warn(`[manifest] curator picked unknown canvas "${id}"; the generator will choose`);
      }
    }
  }
  return placed;
};

export interface SpecialistSuggestion {
  /** Matches `objectives[i].id` — the block is numbered like the objectives list. */
  objectiveId: string;
  objectiveText: string;
  /** Top fits, highest first. `fit` is the ranker's 0–3 score. */
  candidates: Array<{ id: string; fit: number }>;
}

/**
 * The suggestion block. Empty string when nothing has candidates, so the prompt
 * is byte-identical to the control arm.
 */
export const buildSpecialistSuggestionsBlock = (
  objectives: Array<{ id: string }> | undefined,
  suggestions: SpecialistSuggestion[] | undefined,
): string => {
  if (!objectives?.length || !suggestions?.length) return '';
  const byId = new Map(suggestions.map((s) => [s.objectiveId, s] as const));
  const lines = objectives
    .map((o, i) => {
      const s = byId.get(o.id);
      if (!s?.candidates.length) return null;
      return `${i + 1}. ${s.candidates.map((c) => `${c.id} (${c.fit.toFixed(1)})`).join(', ')}`;
    })
    .filter((l): l is string => l !== null);
  if (!lines.length) return '';
  return `

SPECIALIST SUGGESTIONS (a fast typed ranker read the whole catalog against each objective and scored fit 0-3; these are its top fits, numbered like the objectives above). They are CANDIDATES, not instructions: take one only when it does exactly what that objective asks, ignore any that fits the topic but not the objective, and still choose introduce and assess scaffolds by the phase ladder as usual.
${lines.join('\n')}`;
};

/**
 * The catalog as the curator sees it: one line per primitive (description,
 * constraints, affordance facts) plus the affordance legend. Shared with the
 * live detour resolver so both selectors read the same catalog.
 */
export const buildCatalogContext = (
  affordanceTags: boolean = AFFORDANCE_TAGS_DEFAULT,
  catalog: typeof UNIVERSAL_CATALOG = UNIVERSAL_CATALOG,
): { catalogContext: string; affordanceLegend: string } => ({
  catalogContext: catalog.map(c => {
    const tag = affordanceTags ? renderAffordanceTag(c) : '';
    return `- ${c.id}: ${c.description}${c.constraints ? ` [${c.constraints}]` : ''}${tag ? ` ${tag}` : ''}`;
  }).join('\n'),
  affordanceLegend: affordanceTags && hasAffordanceTags(catalog) ? `\n\n${AFFORDANCE_LEGEND}` : '',
});

export const generateExhibitManifestStreaming = async (
  topic: string,
  gradeLevel: string = 'elementary',
  objectives?: Array<{ id: string; text: string; verb: string; icon: string; subskillId?: string; skillId?: string; grade?: string }>,
  studentContext?: StudentGenerationContext | null,
  callbacks?: ManifestProgressCallback,
  promptOptions?: ManifestPromptOptions,
): Promise<ExhibitManifest> => {
  try {
    const affordanceTags = promptOptions?.affordanceTags ?? AFFORDANCE_TAGS_DEFAULT;
    const gradeLevelContext = getGradeLevelContext(gradeLevel);
    const studentContextBlock = buildStudentContextBlock(studentContext);
    const studentVoiceBlock = buildStudentVoiceBlock(studentContext, objectives?.length);
    // Eval-mode selection is no longer the curator's job — resolveLessonEvalModes
    // resolves it downstream, reading the catalog directly. The manifest only needs
    // each primitive's identity, so mode lists are NOT surfaced here (reclaims the
    // prompt's cognitive-load budget — the point of this stage's existence).
    // Affordance tags: a terse {…} of facts per TAGGED primitive (audience, CPA
    // representation, reading load, answer modality, role, minutes, max/lesson)
    // plus a legend that reads them as facts, never bans. Untagged lines are
    // byte-identical to before — see catalog/affordances.ts for why this is
    // metadata and not a grade floor.
    // Canvases: retrieved per objective (code filters by grade, one flash-lite call matches skills) and shown as their
    // own catalog entries. Never blocks the lesson: any failure offers none.
    let canvasOffers = promptOptions?.canvasOffers;
    if (canvasOffers === undefined) {
      callbacks?.onProgress?.('🧩 Matching hands-on canvases to objectives…');
      // The child's named misconceptions go with the objectives: a canvas built for one that is relevant here is offered.
      const misconceptionIds = (studentContext?.activeMisconceptions ?? []).map(m => m.misconceptionId).filter((id): id is string => !!id);
      canvasOffers = (await practiceCandidates({ topic, gradeLevel, objectives, studentId: promptOptions?.studentId, several: true, misconceptionIds })).canvases;
    }
    const preschool = isPreschoolLesson(gradeLevel, objectives);
    const lessonCatalog = catalogForGradeLevel(UNIVERSAL_CATALOG, gradeLevel, objectives)
      // A picture card needs one of the library's drawings; a lesson with none never sees it.
      .flatMap(c => {
        if (promptOptions?.tutor && c.id !== 'agent-canvas' && !pieceModes(c, gradeLevel).length) return [];
        if (c.id !== 'picture-card') return [c];
        const texts = (objectives ?? []).map(o => o.text);
        // The tutor session opens on the first drawing with its parts to tap: a card of the same one is the same activity again.
        const drawings = thingsWithParts(topic, texts).map(t => t.thing.replace(/-/g, ' ')).slice(promptOptions?.tutor ? 1 : 0);
        const card = pictureCardFor(topic, texts);
        if (!card || (promptOptions?.tutor && !drawings.length)) return [];
        // Without this the planner wrote a "Point to the Backhoe Parts" card, and the child got a second excavator (12-28).
        return drawings.length ? [{ ...c, constraints: `${c.constraints ?? ''} The library's drawings for this lesson: ${drawings.join(', ')}. One card for each at most, its title naming that drawing; never a card for anything else.${promptOptions?.tutor ? ' To have the child say the names of the parts aloud, a card may come a second time for that: its intent says the part lights up and the child names it.' : ''}`.trim() }] : [c];
      });
    const { catalogContext, affordanceLegend } = buildCatalogContext(affordanceTags, withCanvasOffers(lessonCatalog, canvasOffers, objectives, preschool));

    // Within-block ordering rule: the Introduce / Visualize / Apply phase ladder.
    //
    // A modality-first alternative (the student meets the THING before the words
    // about it) was measured and REJECTED 2026-08-08. It did exactly what it was
    // written to do — exposition opening a block fell 50% → 17% — and lesson
    // quality FELL with it (4.03 → 3.75/5, dependency violations 47% → 61%).
    // Within a block an explainer is usually the PREREQUISITE for the manipulative,
    // not a symbol standing in for it: you cannot count corners before "corner" is
    // defined. The objective layer ranks prerequisite ABOVE concrete-before-symbol
    // for that reason, and making modality-first absolute reproduces the error one
    // layer down. Do not re-propose without reading
    // qa/topic-traces/manifest-modality-ab-2026-08-08.md.
    const blockOrderRule = `2. Components should PROGRESS within each objective through these PHASES:
   - Phase 1 (Introduce): Explain core vocabulary/concepts, including visual exhibits if relevant
   - Phase 2 (Visualize): Demonstrate with an interactive or visual tool
   - Phase 3 (Apply): Practice or applications
   Every block the catalog tags "shows only" is followed, in the same objective, by a block where the child acts on the same idea: a child learns little from watching alone.`;

    // Format objectives if provided. Curriculum-launched objectives carry a
    // precise grade ('K'|'1'..'12') — surface it so the curator's primitive
    // choice honors the exact grade, not just the coarse TARGET AUDIENCE band
    // ('elementary' spans grades 1-5).
    const objectivesContext = objectives
      ? `\n\nLEARNING OBJECTIVES (Use these to guide component selection${objectives.some(o => o.grade) ? '; each objective\'s Grade governs its age-appropriateness and primitive choice' : ''}):
${objectives.map((obj, i) => `${i + 1}. ${obj.text} [${obj.verb}]${obj.grade ? ` (Grade ${obj.grade})` : ''}`).join('\n')}`
      : '';
    // Explicit promptOptions win (topic-trace passes [] for its control arm so the
    // A/B is env-independent); otherwise the env flag decides, and 'off' costs
    // nothing — no call, no block, prompt byte-identical to before the flag.
    let specialistSuggestions = promptOptions?.specialistSuggestions;
    if (specialistSuggestions === undefined) {
      const arm = suggestionArmFromEnv();
      if (arm) {
        callbacks?.onProgress?.('🔎 Ranking specialists per objective…');
        const run = await fetchSpecialistSuggestions(topic, gradeLevel, objectives, arm);
        if (run.error) console.warn(`[manifest] specialist suggestions skipped: ${run.error}`);
        specialistSuggestions = run.perObjective;
      }
    }
    // A suggestion names only what this lesson's catalog still holds (no 3D scene for pre-K).
    if (specialistSuggestions?.length && lessonCatalog.length < UNIVERSAL_CATALOG.length) {
      const shown = new Set<string>(lessonCatalog.map(c => c.id));
      specialistSuggestions = specialistSuggestions.map(s => ({ ...s, candidates: s.candidates.filter(c => shown.has(c.id)) }));
    }
    const suggestionsBlock = buildSpecialistSuggestionsBlock(objectives, specialistSuggestions);

    // The canvases offered to this lesson (`withCanvasOffers` lists each one in the catalog). Explained beside deep-dive
    // and the specialists so the curator learns what job a canvas does.
    const preschoolCanvases = preschool ? canvasOffers.filter(o => isPreschoolCanvas(o.entry)).length : 0;
    const canvasBlock = !canvasOffers.length ? '' : preschoolCanvases ? preschoolCanvasBlock(canvasOffers, preschoolCanvases) : `CANVASES (catalog ids starting '${CANVAS_ENTRY_PREFIX}', Apply) — hands-on canvases matched to this lesson's objectives: the student operates a small world (drags, places, sets, runs) through 3-5 problems that get harder. Every problem was played to its goal and through a wrong attempt in a browser before it shipped, so they are among the most reliable practice in the catalog. Each canvas entry names the skill it practises and the objective it matched. Every canvas listed here belongs in this lesson: place each one as the Apply step of the objective it matched, ahead of any quiz or other practice: the student builds the answer with their hands. A specialist manipulative can still be the Visualize step of the same objective. At most one canvas per objective. Use the catalog id exactly as listed (for example '${CANVAS_ENTRY_PREFIX}${canvasOffers[0].entry.id}') and write the intent as the skill the student practises.

`;
    const prompt = `You are the Lead Curator designing an educational exhibit using an OBJECTIVE-CENTRIC approach.

ASSIGNMENT: Create a manifest (blueprint) for: "${topic}"
TARGET AUDIENCE: ${gradeLevelContext}${objectivesContext}${suggestionsBlock}${studentContextBlock}${studentVoiceBlock}

AVAILABLE COMPONENT TOOLS:
${catalogContext}${affordanceLegend}

## CRITICAL: OBJECTIVE-CENTRIC DESIGN

This manifest is structured around LEARNING OBJECTIVES, not a flat list of components.
Each objective gets its own dedicated set of 2-4 components (1-to-many relationship).

STRUCTURE:
0. subject: The single closest curriculum subject for this lesson — one of MATHEMATICS, LANGUAGE_ARTS, SCIENCE, SOCIAL_STUDIES. Pick the best fit even when the topic is cross-cutting.
1. curatorBrief: Introduces the topic and ALL objectives (always first)
2. objectiveBlocks: Array where EACH objective has its own dedicated components
3. finalAssessment: Optional quiz/flashcards covering ALL objectives (at the end)

${promptOptions?.tutor ? tutorBlock(objectives?.length ?? 1) : ''}${!lessonCatalog.some(c => c.id === 'deep-dive') ? '' : `## DEEP-DIVE: THE DEFAULT FOR INTRODUCING

It is written for this lesson by an author agent and is among the strongest content in the catalog. Consider it first for this job:

'deep-dive' (Introduce) — a full illustrated article with graded questions through it. Use it, usually once per lesson, on the objective that introduces the topic or builds background knowledge, including when a fact card, profile or explainer exists for the topic ('machine-profile', 'species-profile', 'how-it-works', 'fast-fact', 'feature-exhibit', 'generative-table'): it does what they do and also checks understanding. Do not use it where the student must move something to learn the idea ('fraction-circles', 'slope-triangle', 'lever-lab'); those stay the Visualize step.

`}${canvasBlock}The final assessment stays 'knowledge-check' or 'flashcard-deck'.

## SUPPORT TIER (config.difficulty)

For each practice/interactive component, set config.difficulty to the structural SUPPORT tier: 'easy' (maximum on-screen scaffolding), 'medium', or 'hard' (minimum scaffolding). This is support level ONLY — it NEVER means a bigger number range; the pedagogical scope owns the numbers.

PERSONALIZATION (only when a STUDENT PROFILE block is present): a STRUGGLING student gets 'easy' support; a STRONG student gets 'hard' support.

(Which SKILL each component teaches — its eval mode — is resolved automatically AFTER this blueprint. Do not think about or specify eval modes here; just pick the right primitive and intent for each objective.)

## RULES FOR EACH OBJECTIVE BLOCK:
1. Include 2-4 components per objective (not too few, not too many)
${blockOrderRule}
3. Always choose the MOST SPECIFIC component from the catalog for the topic.
   Read each component's description carefully — prefer domain-specific interactive tools over generic display components.
4. Each component's intent MUST directly address its parent objective
5. Use instanceIds that reference the objective (e.g., 'obj1-number-line')

Now generate the manifest for: "${topic}" (${gradeLevel})
Return ONLY valid JSON matching the schema.`;

    callbacks?.onProgress?.('🧠 Starting manifest generation with AI thinking...');

    // Use streaming API — includeThoughts surfaces the model's thought summaries
    // as separate parts with part.thought === true
    const responseStream = await ai.models.generateContentStream({
      model: "smart",
      contents: prompt,
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
          includeThoughts: true,
        },
        responseMimeType: "application/json",
        responseSchema: manifestSchema,
      },
    });

    let accumulatedText = '';
    let thoughtBuffer = '';
    let chunkCount = 0;
    let lastProgressUpdate = Date.now();
    let sawAnswerPart = false;

    callbacks?.onProgress?.('📡 Receiving AI response stream...');

    // Flush thought buffer at sentence/paragraph boundaries so the UI gets
    // coherent fragments rather than mid-word updates.
    const flushThoughts = (force = false) => {
      if (!thoughtBuffer) return;
      const boundary = Math.max(
        thoughtBuffer.lastIndexOf('\n\n'),
        thoughtBuffer.lastIndexOf('. '),
        thoughtBuffer.lastIndexOf('? '),
        thoughtBuffer.lastIndexOf('! '),
      );
      if (force || boundary >= 40) {
        const cut = force ? thoughtBuffer.length : boundary + 1;
        const fragment = thoughtBuffer.slice(0, cut).trim();
        thoughtBuffer = thoughtBuffer.slice(cut);
        if (fragment) callbacks?.onThinking?.(fragment);
      }
    };

    // Stream parts — route thought summaries to onThinking, accumulate answer
    // parts into the JSON buffer
    for await (const chunk of responseStream) {
      chunkCount++;

      const parts = chunk.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        if (!part.text) continue;
        if (part.thought) {
          thoughtBuffer += part.text;
          flushThoughts(false);
        } else {
          if (!sawAnswerPart) {
            sawAnswerPart = true;
            flushThoughts(true);
            callbacks?.onProgress?.('📝 Drafting manifest structure...');
          }
          accumulatedText += part.text;
        }
      }

      // Throttle partial-manifest parsing to every 500ms
      const now = Date.now();
      if (sawAnswerPart && now - lastProgressUpdate > 500) {
        lastProgressUpdate = now;
        try {
          const partial = JSON.parse(accumulatedText);
          if (partial.topic || partial.objectiveBlocks) {
            callbacks?.onPartialManifest?.(partial);
            if (partial.objectiveBlocks?.length) {
              const totalComponents = partial.objectiveBlocks.reduce(
                (sum: number, block: any) => sum + (block.components?.length || 0), 0
              );
              callbacks?.onProgress?.(`🎯 Discovered ${partial.objectiveBlocks.length} objectives with ${totalComponents} components...`);
            }
          }
        } catch {
          // Not yet valid JSON, continue accumulating
        }
      }
    }

    // Flush any trailing thought fragment that didn't hit a boundary
    flushThoughts(true);

    callbacks?.onProgress?.('✅ Stream complete, parsing final manifest...');

    if (!accumulatedText) throw new Error("No manifest returned");

    let jsonStr = accumulatedText.trim();
    const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (match) jsonStr = match[1].trim();

    // Cleanup potential trailing characters
    const firstOpen = jsonStr.indexOf('{');
    const lastClose = jsonStr.lastIndexOf('}');
    if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
      jsonStr = jsonStr.substring(firstOpen, lastClose + 1);
    }

    const rawManifest = JSON.parse(jsonStr) as ExhibitManifest;

    // A `canvas:<id>` pick becomes the host primitive with that canvas, before eval modes resolve against the catalog.
    const placedCanvases = applyCanvasPicks(rawManifest, promptOptions?.studentId, preschoolCanvases ? canvasOffers : undefined);
    if (canvasOffers.length) console.log(`[manifest] offered ${canvasOffers.map(o => o.entry.id).join(', ')}; placed ${placedCanvases.join(', ') || 'none'}`);

    // Dedicated eval-mode resolution stage — the authoritative selector. Runs one
    // batched call to pick the best mode per multi-mode component (the inline
    // curator pin is now a fallback). Mutates config.targetEvalMode in place BEFORE
    // the flatten below so the layout inherits the resolved pins. Non-regressing:
    // unresolved slots and any failure keep the curator's pin.
    callbacks?.onProgress?.('🎚️ Resolving eval modes…');
    try {
      const summary = await resolveLessonEvalModes(rawManifest, topic, gradeLevel, objectives);
      if (summary.slots > 0) {
        callbacks?.onProgress?.(
          `🎚️ Eval modes: ${summary.changed} refined, ${summary.kept} kept ` +
          `(${summary.mixed} mixed, ${summary.blend} blend)`,
        );
      }
    } catch (e) {
      console.warn('[manifest] eval-mode resolution stage failed; using curator pins:', e);
    }
    // Checked once the modes are known: a picture card is tapped or spoken depending on its mode.
    if (promptOptions?.tutor) {
      const added = addSpokenPiece(rawManifest, objectives);
      if (added) {
        console.log('[manifest] no activity answered aloud: added spoken practice');
        await resolveLessonEvalModes(added, topic, gradeLevel, objectives).catch(e => console.warn('[manifest] spoken practice keeps its default mode:', e));
        nameOnDrawing(added, thingsWithParts(topic, (objectives ?? []).map(o => o.text))[0]?.thing);
      }
    }

    // Enrich with flattened layout for backward compatibility. Per-objective
    // id/text/Bloom-verb are stamped into each component's config (code-side).
    const manifest = enrichManifestWithLayout(rawManifest, objectives, studentContext);

    const totalComponents = manifest.objectiveBlocks?.reduce(
      (sum, block) => sum + (block.components?.length || 0), 0
    ) || 0;
    const objectiveCount = manifest.objectiveBlocks?.length || 0;

    callbacks?.onProgress?.(`🎉 Manifest complete: ${objectiveCount} objectives, ${totalComponents} components!`);
    console.log('📋 Manifest Generated (objective-centric):', manifest);
    console.log(`   📊 Objectives: ${objectiveCount}`);
    manifest.objectiveBlocks?.forEach(block => {
      console.log(`      - ${block.objectiveId}: "${block.objectiveText}" → ${block.components.length} components`);
    });

    return manifest;
  } catch (error) {
    console.error("Manifest generation error:", error);
    throw error;
  }
};

/**
 * Generate Exhibit Manifest (Phase 1 - The Blueprint)
 * This creates a plan for what components to use WITHOUT generating content
 *
 * @deprecated Use generateExhibitManifestStreaming for better progress visibility
 */
export const generateExhibitManifest = async (
  topic: string,
  gradeLevel: string = 'elementary',
  objectives?: Array<{ id: string; text: string; verb: string; icon: string }>
): Promise<ExhibitManifest> => {
  // Fallback to streaming version without callbacks for backward compatibility
  return generateExhibitManifestStreaming(topic, gradeLevel, objectives);
};
