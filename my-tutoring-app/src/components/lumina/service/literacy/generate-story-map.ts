import { withoutTutorName } from './storyNames';
import { Type, Schema } from "../aiProvider/aiTypes";
import { ai } from "../aiClient";
import type { GenerationContext } from "../generation/generationContext";

// Import the data type from the component (single source of truth)
import { StoryMapData } from "../../primitives/visual-primitives/literacy/StoryMap";
import {
  resolveEvalModeConstraint,
  constrainChallengeTypeEnum,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from '../evalMode';

// ---------------------------------------------------------------------------
// Challenge type documentation registry
// ---------------------------------------------------------------------------

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  'bme': {
    promptDoc:
      `"bme" (Beginning-Middle-End): Simple 3-part structure for K-1 students. `
      + `Story has a clear beginning, middle, and end. Use 3-4 events. `
      + `Events use arcPositions: 'beginning', 'climax' (for middle), 'resolution' (for end). `
      + `Do NOT use 'rising-action' or 'falling-action'. `
      + `Write a VERY simple story (3-5 short sentences) with basic sight words. `
      + `2 characters maximum. Clear, concrete setting. Happy resolution.`,
    schemaDescription: "'bme' (Beginning-Middle-End, K-1)",
  },
  'story-mountain': {
    promptDoc:
      `"story-mountain" (5-part narrative arc): For grades 2-3. `
      + `Build-up, problem, resolution structure. Use 5-6 events across all 5 arcPositions: `
      + `'beginning', 'rising-action', 'climax', 'falling-action', 'resolution'. `
      + `Write a short story (5-6 sentences) with grade-appropriate vocabulary. `
      + `2-3 characters with distinct roles. Include rising action and a clear climax. `
      + `Simple conflict that is resolved by the end.`,
    schemaDescription: "'story-mountain' (5-part narrative arc, grades 2-3)",
  },
  'plot-diagram': {
    promptDoc:
      `"plot-diagram" (Freytag's pyramid): For grades 4-6. `
      + `Exposition, rising action, climax, falling action, resolution. Use 5-6 events across all 5 arcPositions. `
      + `Write a more developed story (6-8 sentences) with rich vocabulary and figurative language. `
      + `3-4 characters with clear protagonist, possible antagonist, and supporting characters. `
      + `MUST include a well-defined conflict (person-vs-person, person-vs-self, person-vs-nature, or person-vs-society). `
      + `Complex enough for students to analyze conflict type.`,
    schemaDescription: "'plot-diagram' (Freytag's pyramid, grades 4-6)",
  },
  'heros-journey': {
    promptDoc:
      `"heros-journey" (Complex narrative structure): For grades 5-6. `
      + `Multiple stages of the hero's journey. Use 5-6 events across all 5 arcPositions. `
      + `Write a developed story (6-8 sentences) with rich vocabulary. `
      + `3-4 characters including a clear hero/protagonist. Detailed setting with atmosphere. `
      + `MUST include a well-defined conflict. The hero undergoes transformation through the journey.`,
    schemaDescription: "'heros-journey' (hero's journey, grades 5-6)",
  },
};

/**
 * Schema definition for Story Map Data
 *
 * Generates grade-appropriate story passages with characters, settings,
 * events, and conflict for the Story Map interactive primitive.
 * Students read the passage, identify story elements, sequence events
 * on a story arc, and analyze conflict types.
 */
const storyMapSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description:
        "Title of the story map activity (e.g., 'Story Map: The Lost Kitten')",
    },
    gradeLevel: {
      type: Type.STRING,
      description:
        "Target grade level (e.g., 'K', '1', '2', '3', '4', '5', '6')",
    },
    structureType: {
      type: Type.STRING,
      enum: ["bme", "story-mountain", "plot-diagram", "heros-journey"],
      description:
        "Story structure type: 'bme' for K-1, 'story-mountain' for 2-3, 'plot-diagram' for 4-6",
    },
    passage: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: "Title of the story passage",
        },
        text: {
          type: Type.STRING,
          description:
            "The full story passage text. 3-5 sentences for K-1, 5-6 sentences for 2-3, 6-8 sentences for 4-6.",
        },
        author: {
          type: Type.STRING,
          description: "Author name (can be fictional for generated stories)",
        },
      },
      required: ["title", "text"],
    },
    elements: {
      type: Type.OBJECT,
      properties: {
        characters: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: {
                type: Type.STRING,
                description: "Character name",
              },
              description: {
                type: Type.STRING,
                description:
                  "Brief character description (1 sentence)",
              },
              role: {
                type: Type.STRING,
                enum: ["protagonist", "antagonist", "supporting"],
                description: "Character role in the story",
              },
            },
            required: ["name", "description", "role"],
          },
          description: "2-4 characters in the story",
        },
        setting: {
          type: Type.OBJECT,
          properties: {
            place: {
              type: Type.STRING,
              description: "Where the story takes place",
            },
            time: {
              type: Type.STRING,
              description:
                "When the story takes place (e.g., 'One sunny morning', 'A long time ago')",
            },
            description: {
              type: Type.STRING,
              description:
                "Brief description of the setting (1-2 sentences)",
            },
          },
          required: ["place", "time", "description"],
        },
        conflict: {
          type: Type.OBJECT,
          properties: {
            type: {
              type: Type.STRING,
              enum: [
                "person-vs-person",
                "person-vs-self",
                "person-vs-nature",
                "person-vs-society",
              ],
              description: "Type of conflict in the story",
            },
            description: {
              type: Type.STRING,
              description:
                "Brief description of the conflict (1-2 sentences)",
            },
          },
          required: ["type", "description"],
        },
      },
      required: ["characters", "setting"],
    },
    events: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description:
              "Unique identifier (e.g., 'event1', 'event2')",
          },
          text: {
            type: Type.STRING,
            description:
              "Short description of the event (1 sentence, kid-friendly language)",
          },
          arcPosition: {
            type: Type.STRING,
            enum: [
              "beginning",
              "rising-action",
              "climax",
              "falling-action",
              "resolution",
            ],
            description:
              "Where this event falls on the story arc. For BME: use 'beginning', 'climax' (for middle), 'resolution' (for end). For story-mountain/plot-diagram: use all five positions.",
          },
          order: {
            type: Type.INTEGER,
            description:
              "The correct chronological order of this event (0-indexed)",
          },
        },
        required: ["id", "text", "arcPosition", "order"],
      },
      description:
        "4-6 key events from the story, in their correct order. For BME, use 3-4 events. For story-mountain, use 5-6 events.",
    },
    distractorCharacters: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "EXACTLY 2 names of people or animals that do NOT appear in this story — plausible "
        + "for the story's setting but absent from the passage text. Never reuse a character "
        + "name and never mention these names in the passage. Names only, no descriptions.",
    },
  },
  required: [
    "title",
    "gradeLevel",
    "structureType",
    "passage",
    "elements",
    "events",
    "distractorCharacters",
  ],
};

// ---------------------------------------------------------------------------
// Within-mode support tier (config.difficulty) — scaffold withdrawal, in CODE.
// The tier NEVER changes the story, elements, events, or answers; it only stamps
// the typed fields the component reads to withdraw on-screen support.
// ---------------------------------------------------------------------------

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; payload stays byte-identical legacy). */
export function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

/**
 * Post-parse tier application (nothing tier-shaped reaches the prompt).
 *
 * Stamps `supportTier` for any valid tier and ships VALIDATED distractor character names: 1 with no tier, easy or
 * medium, 2 at hard (never 0: with only real characters printed, "select all" passes identify). The LLM always
 * proposes distractors (the schema is tier-independent); CODE decides how many ship. Validation drops any proposal
 * that (case-insensitively) matches a true character name or appears anywhere in the passage text. A shortfall is
 * filled at render from a fixed code pool of names checked against the story (`characterChoices`).
 */
export function applyStoryMapSupportTier(
  finalData: StoryMapData,
  rawDistractorCharacters: unknown,
  difficulty?: string,
): StoryMapData {
  const tier = normalizeSupportTier(difficulty);
  if (tier) finalData.supportTier = tier;

  // Never 0: with only real characters printed, "select all" passes identify (product rule 1). No tier, easy and
  // medium ship 1 validated name, hard 2; the component fills any shortfall from a fixed code pool
  // (`characterChoices` in storyMapWorkspace.ts).
  const includeCount = tier === 'hard' ? 2 : 1;

  const trueNames = new Set(
    (finalData.elements?.characters ?? []).map((c) => c.name.toLowerCase().trim()),
  );
  const passage = (finalData.passage?.text ?? '').toLowerCase();
  const seen = new Set<string>();
  const valid: string[] = [];
  const proposed = Array.isArray(rawDistractorCharacters) ? rawDistractorCharacters : [];
  for (const entry of proposed) {
    if (typeof entry !== 'string') continue;
    const name = entry.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key) || trueNames.has(key) || passage.includes(key)) continue;
    seen.add(key);
    valid.push(name);
    if (valid.length === includeCount) break;
  }
  if (valid.length > 0) finalData.distractorCharacters = valid;
  return finalData;
}

/**
 * Determine the appropriate structure type based on grade level.
 */
function getStructureType(
  gradeLevel: string
): "bme" | "story-mountain" | "plot-diagram" | "heros-journey" {
  const gradeNum = parseInt(gradeLevel.replace(/[^0-9]/g, ""), 10);
  if (isNaN(gradeNum) || gradeNum <= 1) return "bme";
  if (gradeNum <= 3) return "story-mountain";
  return "plot-diagram";
}

/**
 * Generate story map data using AI
 *
 * Creates an interactive story mapping activity for literacy education.
 * Students read a passage, identify characters and setting, sequence
 * events on a story arc, and (for grades 4+) identify the conflict type.
 *
 * @param topic - The story topic or theme (e.g., "a lost puppy", "being brave", "friendship")
 * @param gradeLevel - Grade level string (e.g., "K", "1", "2", "3", "4", "5", "6")
 * @param config - Optional partial configuration to override generated values
 * @returns StoryMapData with complete story mapping activity
 */
type StoryMapConfig = Partial<
  StoryMapData & {
    targetEvalMode: string;
    /**
     * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
     * Second axis of the two-field contract: targetEvalMode = which task identity,
     * difficulty = how much on-screen scaffolding within it. NEVER changes the
     * story, elements, events, or answer content — code stamps `supportTier`
     * (and tier-gated `distractorCharacters`) post-parse; the raw string never
     * reaches component data.
     */
    difficulty: string;
  }
>;

export const generateStoryMap = async (
  ctx: GenerationContext,
): Promise<StoryMapData> => {
  const { topic } = ctx;
  const intent = ctx.intent;
  const config = ctx.raw as StoryMapConfig;

  // Grade rung: ctx.grade is the canonical per-objective curriculum grade
  // ('K'|'1'..'12'), resolved once at the registry boundary — use it directly,
  // clamped to this primitive's K-6 ladder. Without it (free-form lessons) fall
  // back to the lesson band: kindergarten → 'K', anything else → '3'. The old
  // path read ctx.gradeContext PROSE ("elementary students (grades 1-5) …" /
  // "kindergarten students (ages 5-6) …") and parseInt-stripped it to "15"/"56",
  // which ALWAYS landed in the 'high' band — so every grade, even K, got
  // plot-diagram + conflict analysis. grade governs realization only.
  const LADDER = ['K', '1', '2', '3', '4', '5', '6'] as const;
  let gradeLevelKey: string;
  if (ctx.grade && (LADDER as readonly string[]).includes(ctx.grade)) {
    gradeLevelKey = ctx.grade;
  } else if (ctx.grade && parseInt(ctx.grade, 10) > 6) {
    gradeLevelKey = '6';
  } else {
    gradeLevelKey = ctx.gradeLevel === 'kindergarten' || ctx.gradeLevel === 'preschool' ? 'K' : '3';
  }
  const gradeNum = gradeLevelKey === 'K' ? 0 : parseInt(gradeLevelKey, 10);

  // -------------------------------------------------------------------------
  // Eval mode resolution
  // -------------------------------------------------------------------------
  const evalConstraint = resolveEvalModeConstraint(
    'story-map',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );
  logEvalModeResolution('StoryMap', config?.targetEvalMode, evalConstraint);

  const activeSchema = evalConstraint
    ? constrainChallengeTypeEnum(storyMapSchema, evalConstraint.allowedTypes, CHALLENGE_TYPE_DOCS, {
        fieldName: 'structureType',
        rootLevel: true,
      })
    : storyMapSchema;

  // -------------------------------------------------------------------------
  // Structure type setup
  // -------------------------------------------------------------------------
  const structureType = evalConstraint
    ? evalConstraint.allowedTypes[0] as "bme" | "story-mountain" | "plot-diagram" | "heros-journey"
    : (config?.structureType || getStructureType(gradeLevelKey));

  // -------------------------------------------------------------------------
  // Build prompt with eval-mode-scoped challenge type docs
  // -------------------------------------------------------------------------
  const challengeTypeSection = buildChallengeTypePromptSection(
    evalConstraint,
    CHALLENGE_TYPE_DOCS,
  );

  // Grade-specific instructions
  const gradeContext: Record<string, string> = {
    low: `
GRADE K-1 GUIDELINES:
- Write a VERY simple story (3-5 short sentences)
- Use basic sight words and simple vocabulary
- 2 characters maximum (protagonist and 1 supporting)
- Clear, concrete setting (e.g., "a park", "the beach")
- Simple beginning-middle-end structure
- Use BME structure type with 3-4 events
- Events use 'beginning', 'climax' (for middle), and 'resolution' (for end) as arcPosition
- No conflict analysis (omit conflict field or make it simple)
- Story should have a clear, happy resolution
- Example themes: sharing, helping, making friends, a pet adventure
`,
    mid: `
GRADE 2-3 GUIDELINES:
- Write a short story (5-6 sentences)
- Use grade-appropriate vocabulary with some descriptive language
- 2-3 characters with distinct roles
- Setting with both place and time
- Story-mountain structure with 5 events across all positions
- Include rising action and a clear climax
- Simple conflict that is resolved by the end
- Events use all 5 arcPositions: beginning, rising-action, climax, falling-action, resolution
- Example themes: overcoming a challenge, a school adventure, an unexpected discovery
`,
    high: `
GRADE 4-6 GUIDELINES:
- Write a more developed story (6-8 sentences)
- Rich vocabulary with figurative language appropriate for grade level
- 3-4 characters with clear protagonist, possible antagonist, and supporting characters
- Detailed setting with atmosphere
- Plot-diagram structure with 5-6 events
- Include a well-defined conflict (one of: person-vs-person, person-vs-self, person-vs-nature, person-vs-society)
- MUST include the conflict field in elements
- Events use all 5 arcPositions: beginning, rising-action, climax, falling-action, resolution
- Complex enough for students to analyze conflict type
- Example themes: standing up for what's right, facing fears, solving a mystery, environmental challenge
`,
  };

  const band =
    gradeNum <= 1 ? "low" : gradeNum <= 3 ? "mid" : "high";

  const generationPrompt = `Create an educational story map activity for the topic: "${topic}".
${intent ? `\nSPECIFIC FOCUS: The broad lesson is "${topic}", but THIS activity must specifically target: "${intent}". Shape the content (story context, characters, poem, examples, questions) to serve that focus. Never name or reveal the answer in this focus text.\n` : ''}
TARGET GRADE LEVEL: ${gradeLevelKey}
STRUCTURE TYPE: ${structureType}

${gradeContext[band]}

${challengeTypeSection}

IMPORTANT RULES:
1. The passage text MUST contain all the information needed to identify the characters, setting, and events.
2. Events MUST be clearly described in the passage text so students can find them.
3. Each event should be a single, clear sentence that a student can identify in the passage.
4. Characters must be named and described in the passage.
5. The setting (place and time) must be mentioned in the passage.
${gradeNum >= 4 ? "6. Include a clear conflict that students can classify into one of the four types." : ""}

STRUCTURE TYPE RULES:
${structureType === "bme" ? `
- Use EXACTLY 3-4 events
- Events MUST use these arcPositions: 'beginning', 'climax' (for middle), 'resolution' (for end)
- Do NOT use 'rising-action' or 'falling-action' for BME
` : `
- Use EXACTLY 5-6 events
- Events MUST use all 5 arcPositions: 'beginning', 'rising-action', 'climax', 'falling-action', 'resolution'
- Distribute events across positions (1-2 per position)
`}

Generate a complete, engaging story that is age-appropriate and educational. The story should teach a positive lesson or theme.`;

  try {
    const response = await ai.models.generateContent({
      model: "fast",
      contents: generationPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: activeSchema,
        systemInstruction: `You are an expert K-6 literacy educator who creates engaging, age-appropriate stories for reading comprehension activities. You specialize in story structure, narrative elements, and scaffolded literacy instruction. Your stories are vivid, relatable to young students, and designed to teach story structure concepts. You always create stories where all elements (characters, setting, events, conflict) are clearly embedded in the passage text so students can identify them through close reading.`,
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("No data returned from AI API");
    }

    const result = JSON.parse(withoutTutorName(text)) as StoryMapData;

    // Validate the response
    if (!result || !result.events || !Array.isArray(result.events)) {
      console.error(
        "Invalid response from AI API - missing events array:",
        result
      );
      throw new Error(
        "Invalid response from AI API: missing or invalid events array"
      );
    }

    if (!result.passage || !result.passage.text) {
      console.error(
        "Invalid response from AI API - missing passage:",
        result
      );
      throw new Error(
        "Invalid response from AI API: missing or invalid passage"
      );
    }

    if (
      !result.elements ||
      !result.elements.characters ||
      !result.elements.setting
    ) {
      console.error(
        "Invalid response from AI API - missing elements:",
        result
      );
      throw new Error(
        "Invalid response from AI API: missing or invalid elements"
      );
    }

    // Merge with any config overrides, excluding targetEvalMode
    // The raw distractor proposals and the tier string never reach component data: the tier decides how many
    // VALIDATED distractors ship (`applyStoryMapSupportTier`), and the component prints every one it gets.
    const { targetEvalMode: _targetEvalMode, difficulty, ...configRest } = config || {};
    const { distractorCharacters: rawDistractors, ...story } = result;
    const finalData: StoryMapData = {
      ...story,
      ...configRest,
      // Preserve nested objects unless explicitly overridden
      passage: config?.passage || result.passage,
      elements: config?.elements || result.elements,
      events: config?.events || result.events,
      // Ensure correct structure type
      structureType: config?.structureType || structureType,
    };
    applyStoryMapSupportTier(finalData, rawDistractors, difficulty);

    console.log("Story Map Generated:", {
      title: finalData.title,
      gradeLevel: finalData.gradeLevel,
      structureType: finalData.structureType,
      eventCount: finalData.events?.length || 0,
      characterCount: finalData.elements?.characters?.length || 0,
      hasConflict: !!finalData.elements?.conflict,
      passageLength: finalData.passage?.text?.length || 0,
    });

    return finalData;
  } catch (error) {
    console.error("Error generating story map:", error);
    throw error;
  }
};
