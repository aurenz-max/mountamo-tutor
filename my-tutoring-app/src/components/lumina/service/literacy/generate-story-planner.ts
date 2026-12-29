import { withoutTutorName } from './storyNames';
import { Type, Schema } from "../aiProvider/aiTypes";
import { ai } from "../aiClient";
import type { GenerationContext } from "../generation/generationContext";
import { StoryPlannerData } from "../../primitives/visual-primitives/literacy/StoryPlanner";
import {
  resolveEvalModeConstraint,
  constrainChallengeTypeEnum,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from '../evalMode';
import {
  STORY_PLANNER_PICTURE_BAND,
  STORY_PLANNER_MAX_CHOICES,
} from './storyPlannerBand';

// ---------------------------------------------------------------------------
// Challenge type documentation registry
//
// Eval modes here are narrative-writing TASK IDENTITIES, not numeric difficulty.
// Each mode tilts the WHOLE planning scaffold toward one craft skill — which
// elements are required, what the story-arc and dialogue prompts emphasise —
// while the interaction (plan → arc → review) stays identical. The student is
// always planning a story; the mode decides WHICH narrative skill the plan
// exercises.
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  story_structure: {
    promptDoc:
      `"story_structure": Sequencing the narrative arc. The plan centres on ordering events into a clear beginning-middle-end (or 5-arc) shape. `
      + `Required elements are the structural backbone (Character, Setting, What Happened / key events) and the storyArcLabels carry the weight. `
      + `Prompts ask "what happens first/next/last" — temporal sequencing, not deep elaboration. Foundational skill, grades K-3.`,
    schemaDescription: "'story_structure' (sequence the narrative arc: beginning-middle-end)",
  },
  character_setting: {
    promptDoc:
      `"character_setting": Developing a believable character and a vivid setting. The plan foregrounds Character (traits, wants, motivation) and Setting (sensory, time, place) elements; these are the required cards. `
      + `Prompts push for descriptive, specific detail ("What does your character want? What do they look/sound like? Describe the place using your senses"). `
      + `The arc is secondary. Elaboration / descriptive-language skill, grades 2-5.`,
    schemaDescription: "'character_setting' (develop character traits and a vivid setting)",
  },
  conflict_resolution: {
    promptDoc:
      `"conflict_resolution": Planning a central problem and a resolution that genuinely solves it. The plan requires a Problem/Conflict element and a Solution/Resolution element, and (grades 4+) populates conflictTypes (internal, external, person vs nature/society/self). `
      + `Prompts ask the student to name the conflict and plan how it is resolved, and the storyArcLabels emphasise Rising Action and Resolution. Plot/cause-effect skill, grades 3-6.`,
    schemaDescription: "'conflict_resolution' (plan a central conflict and a connected resolution)",
  },
  theme_craft: {
    promptDoc:
      `"theme_craft": Weaving theme and narrative craft into the plan. The plan requires a Theme/Message element plus craft elements (Perspective, Foreshadowing, Motivation/Relationships), and includes a dialoguePrompt for planning dialogue. `
      + `Prompts ask "what lesson or idea will your story leave the reader with, and how will the events show it?" Highest tier — synthesis of all narrative elements, grades 5-6.`,
    schemaDescription: "'theme_craft' (weave theme, dialogue, and craft into the plan)",
  },
};

const storyPlannerSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: "Title for the story planning activity" },
    gradeLevel: { type: Type.STRING },
    planningFocus: {
      type: Type.STRING,
      enum: ["story_structure", "character_setting", "conflict_resolution", "theme_craft"],
      description: "Which narrative-writing skill this planning scaffold emphasises (the eval-mode task identity). Optional — back-compatible default plans cover all elements.",
    },
    writingPrompt: { type: Type.STRING, description: "Narrative writing prompt" },
    elements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          elementId: { type: Type.STRING },
          label: { type: Type.STRING, description: "Element name: Character, Setting, Problem, Solution, Theme, etc." },
          prompt: { type: Type.STRING, description: "Student-facing question/prompt for this element" },
          required: { type: Type.BOOLEAN },
          choices: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "GRADES K-1 ONLY. Exactly 3 picture-choice options a non-reader can pick between. Each MUST begin with one emoji, then a space, then 2-4 plain words. There is no right answer — all 3 are valid story choices. Omit entirely for grade 2 and above.",
          },
        },
        required: ["elementId", "label", "prompt", "required"]
      }
    },
    storyArcLabels: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Labels for the story arc phases" },
    arcEvents: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "GRADES K-1 ONLY. One short event per storyArcLabels entry, IN STORY ORDER (same length and order as storyArcLabels). Each MUST begin with one emoji, then a space, then 3-8 plain words. These are shuffled before the student sees them and re-ordered by them, so the events must only make sense in this one order. Omit entirely for grade 2 and above.",
    },
    conflictTypes: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Conflict type options for grades 4+" },
    dialoguePrompt: { type: Type.STRING, description: "Dialogue writing guidance for grades 3+" },
  },
  required: ["title", "gradeLevel", "writingPrompt", "elements", "storyArcLabels"]
};

type StoryPlannerConfig = Partial<StoryPlannerData> & { targetEvalMode?: string };

export const generateStoryPlanner = async (
  ctx: GenerationContext,
): Promise<StoryPlannerData> => {
  const { topic } = ctx;
  const intent = ctx.intent;
  const config = ctx.raw as StoryPlannerConfig;
  // ── Eval mode resolution (legacy literacy pattern: explicit pin only) ──
  const evalConstraint = resolveEvalModeConstraint(
    'story-planner',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );
  logEvalModeResolution('StoryPlanner', config?.targetEvalMode, evalConstraint);

  const activeSchema = evalConstraint
    ? constrainChallengeTypeEnum(storyPlannerSchema, evalConstraint.allowedTypes, CHALLENGE_TYPE_DOCS, {
        fieldName: 'planningFocus',
        rootLevel: true,
      })
    : storyPlannerSchema;

  const challengeTypeSection = buildChallengeTypePromptSection(
    evalConstraint,
    CHALLENGE_TYPE_DOCS,
  );

  // Grade governs realization (element count, arc shape, conflictTypes/dialogue rungs).
  // ctx.grade is the ONLY canonical numeric grade; ctx.gradeLevel is a band key
  // ('elementary' collapses 1-5) and ctx.gradeContext is prose — neither is parseable here.
  const GRADE_LADDER = ['K', '1', '2', '3', '4', '5', '6'] as const;
  let gradeLevelKey: string;
  if (ctx.grade && (GRADE_LADDER as readonly string[]).includes(ctx.grade)) {
    gradeLevelKey = ctx.grade;
  } else if (ctx.grade && parseInt(ctx.grade, 10) > 6) {
    gradeLevelKey = '6'; // above-ceiling numeric grade clamps to the top rung
  } else {
    gradeLevelKey = ctx.gradeLevel === 'kindergarten' || ctx.gradeLevel === 'preschool' ? 'K' : '3';
  }

  // K-1 is the picture band: the student can neither read the prompts nor type
  // an answer, so the plan is assembled by TAPPING pictures. That needs pickable
  // content, which only the generator can supply — a component-only fix would
  // leave a non-reader staring at empty compose fields. Grade 2+ is untouched:
  // no `choices`, no `arcEvents`, the original free-text planner.
  const isPictureBand = STORY_PLANNER_PICTURE_BAND.includes(gradeLevelKey);

  const gradeNotes: Record<string, string> = {
    'K': 'K: 2 elements (Character, What Happened). 2-arc (Beginning, End). No conflict types. No dialogue.',
    '1': 'Grade 1: 3 elements (Character, Setting, What Happened). 3-arc (Beginning, Middle, End). No conflict types.',
    '2': 'Grade 2: 4 elements (Character, Setting, Problem, Solution). 3-arc. Use temporal words (first, then, finally).',
    '3': 'Grade 3: 5 elements (Character, Setting, Problem, Events, Solution). 5-arc. Include dialoguePrompt. Descriptive setting.',
    '4': 'Grade 4: 5-6 elements including Motivation. 5-arc with Rising Action detail. Include conflictTypes (internal, external). Sensory details.',
    '5': 'Grade 5: 6 elements including Relationships, Theme. 5-arc. Multiple character support. Subplot awareness.',
    '6': 'Grade 6: 6-7 elements including Conflict Type, Perspective, Foreshadowing. 5-arc. Complex conflict types (person vs self, person vs society, person vs nature).',
  };

  const prompt = `Create a narrative story planning activity about: "${topic}".
${intent ? `\nSPECIFIC FOCUS: The broad lesson is "${topic}", but THIS activity must specifically target: "${intent}". Shape the content (sentences, paragraphs, prompts, examples, questions) to serve that focus. Never name or reveal the answer in this focus text.\n` : ''}
GRADE: ${gradeLevelKey}.
${gradeNotes[gradeLevelKey] || gradeNotes['3']}
${challengeTypeSection}
Generate:
1. An engaging narrative writing prompt related to the topic
2. Planning elements (cards) with student-friendly prompts — mark required elements
3. Story arc labels appropriate for the grade level
4. ${parseInt(gradeLevelKey) >= 4 ? 'Include 3-4 conflictTypes' : 'No conflictTypes needed unless the focus is conflict_resolution'}
5. ${parseInt(gradeLevelKey) >= 3 ? 'Include a dialoguePrompt' : 'No dialoguePrompt needed unless the focus is theme_craft'}
${evalConstraint ? `6. Set planningFocus to "${evalConstraint.allowedTypes[0]}" and make the required elements, prompts, arc labels, conflictTypes, and dialoguePrompt reflect that focus — without ever stating the answer or naming the eval mode to the student.` : '6. Keep the scaffold balanced across all narrative elements for the grade level.'}
${isPictureBand ? `
7. PICTURE-CHOICE MODE (grade ${gradeLevelKey}). This student CANNOT READ AND CANNOT TYPE. They plan by tapping pictures, so every open question needs pickable options:
   - Give EVERY element a "choices" array of exactly 3 options. Each option is one emoji, a space, then 2-4 plain words a five-year-old knows (e.g. "🐶 A puppy", "👧 A girl named Mia", "🦆 A duck at the pond"). All 3 must be equally valid — this is a creative choice, never a quiz, so no option may be "the right one".
   - Give "arcEvents" exactly one entry per storyArcLabels entry (${gradeLevelKey === 'K' ? '2' : '3'} of them), in story order, each one emoji, a space, then 3-8 plain words. The student re-orders these, so ONLY the given order may make sense: put something that can only start the story first and something that can only finish it last, and make them fit the character and place options above.
   - Keep every "prompt" to ONE short spoken question ("Who is in your story?") — the tutor reads it aloud.
   - No option and no event may contain a number, a measurement, or a word longer than three syllables.` : ''}

Never reveal a "correct" plan in any prompt, label, or placeholder — the prompts only ask open questions that the student answers in their own words.`;

  try {
    const response = await ai.models.generateContent({
      model: 'fast',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: activeSchema,
        systemInstruction: 'You are an expert K-6 writing instructor specializing in narrative writing. You create age-appropriate story planning scaffolds that guide students through the creative writing process. Your prompts are imaginative and inspire student creativity while teaching narrative structure.',
      }
    });
    const text = response.text;
    if (!text) throw new Error("No data returned from AI API");
    const result = JSON.parse(withoutTutorName(text)) as StoryPlannerData;

    const { targetEvalMode: _unused, ...configRest } = config ?? {};
    void _unused;
    const finalData: StoryPlannerData = { ...result, ...configRest };

    // The lesson's support tier (config.difficulty, normalized by the pipeline) tells the live tutor when its model
    // lever comes. Absent: no field, and the component falls back to medium.
    if (ctx.supportTier) finalData.supportTier = ctx.supportTier;

    // Post-process: backfill planningFocus from the pinned mode if the model dropped it.
    if (!finalData.planningFocus && evalConstraint) {
      finalData.planningFocus = evalConstraint.allowedTypes[0] as StoryPlannerData['planningFocus'];
    }

    // STAMP the resolved rung. `gradeLevel` is `required` in the schema, so what
    // came back is the model's ECHO of the grade — right on the happy path, but not
    // something a band gate may key off. The component's picture band reads this
    // field, so it must carry the value the resolver above computed. An explicit
    // config pin still wins (testers set it deliberately).
    if (configRest.gradeLevel === undefined) {
      finalData.gradeLevel = gradeLevelKey;
    }

    // Bound the K-1 picture content, and strip it outright above the band so
    // grade 2+ output is byte-identical to before this change.
    finalData.elements = (finalData.elements ?? []).map((el) => {
      const { choices: raw, ...bare } = el;
      if (!isPictureBand) return bare;
      const choices = (raw ?? [])
        .map((c) => (typeof c === 'string' ? c.trim() : ''))
        .filter(Boolean)
        .slice(0, STORY_PLANNER_MAX_CHOICES);
      // One option is not a choice — drop back to the free-text card rather
      // than render a single tappable "pick this" that decides nothing.
      return choices.length > 1 ? { ...bare, choices } : bare;
    });

    if (!isPictureBand) {
      delete finalData.arcEvents;
    } else {
      const events = (finalData.arcEvents ?? [])
        .map((e) => (typeof e === 'string' ? e.trim() : ''))
        .filter(Boolean)
        .slice(0, finalData.storyArcLabels?.length ?? 0);
      // A partial arc cannot be ordered — an all-or-nothing field keeps the
      // component's fallback (free text) reachable instead of half-built.
      if (events.length === (finalData.storyArcLabels?.length ?? 0) && events.length > 1) {
        finalData.arcEvents = events;
      } else {
        delete finalData.arcEvents;
      }
    }

    console.log('Story Planner Generated:', {
      title: finalData.title,
      gradeLevel: finalData.gradeLevel,
      planningFocus: finalData.planningFocus ?? 'mixed',
      elementCount: finalData.elements?.length || 0,
      pictureBand: isPictureBand,
      elementsWithChoices: finalData.elements?.filter((e) => (e.choices?.length ?? 0) > 1).length ?? 0,
      arcEvents: finalData.arcEvents?.length ?? 0,
    });

    return finalData;
  } catch (error) {
    console.error("Error generating story planner:", error);
    throw error;
  }
};
