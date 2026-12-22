import { Type, Schema } from '../aiProvider/aiTypes';
import { ai } from '../geminiClient';
import type { GenerationContext } from "../generation/generationContext";
import { buildScopePromptSection } from '../scopeContext';
import { shuffleIndexedChoices } from '../../utils/choiceOrder';

// Import data types from component (single source of truth)
import type {
  PlanetaryExplorerData,
  PlanetStop,
  PlanetStat,
  PlanetQuestion,
} from '../../primitives/visual-primitives/astronomy/PlanetaryExplorer';

import {
  resolveEvalModeConstraint,
  constrainChallengeTypeEnum,
  buildChallengeTypePromptSection,
  logEvalModeResolution,
  type ChallengeTypeDoc,
} from '../evalMode';

// ============================================================================
// CHALLENGE TYPE DOCUMENTATION REGISTRY
// ============================================================================

const CHALLENGE_TYPE_DOCS: Record<string, ChallengeTypeDoc> = {
  mc: {
    promptDoc:
      '"mc": Standard multiple-choice. 4 options. Question about a single planet\'s properties. '
      + 'Good for explore and identify modes.',
    schemaDescription: "'mc' (multiple choice, 4 options)",
  },
  compare: {
    promptDoc:
      '"compare": Comparison question spanning 2+ planets. 4 options. '
      + 'Student must recall info from earlier stops. Good for compare and apply modes.',
    schemaDescription: "'compare' (cross-planet comparison, 4 options)",
  },
  'true-false': {
    promptDoc:
      '"true-false": True/false statement about a planet. Exactly 2 options: ["True", "False"]. '
      + 'Good for explore mode at younger grades.',
    schemaDescription: "'true-false' (2 options: True/False)",
  },
};

// ============================================================================
// WITHIN-MODE SUPPORT TIER (config.difficulty) — scaffolding level, NOT content
// ============================================================================
// The tier is scaffold WITHDRAWAL only, stamped in CODE post-parse. It NEVER
// enters the prompt and NEVER changes the planets, stats, questions, options,
// or correctIndex. The component reads the typed `supportTier` field to gate
// its render levers (quiz-view canvas labels, comparisonToEarth captions,
// first-miss tutor hint). Schema is at the flash-lite complexity ceiling — do
// NOT add tier fields to the response schema.
// ============================================================================

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; payload stays byte-identical legacy). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

// ============================================================================
// GRADE-APPROPRIATE CONFIGURATION
// ============================================================================

// ============================================================================
// GRADE RESOLUTION
// ============================================================================

export type PlanetaryGrade = 'K' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8';

/**
 * Canonical grade → structural rung. Closes the prose-grade class here — the
 * LAST astronomy generator on it (constellation-builder was the other, `ea5f60b`).
 *
 * The generator derived its rung by regexing `ctx.gradeContext` — which is PROSE
 * — for /grade\s*(\d|K)/, falling through to the literal `'3'`. `ctx.grade` was
 * read ZERO times. Probed at `ea5f60b`, it missed at BOTH ends of the K
 * neighbourhood, exactly as constellation-builder did:
 *
 *   grade=K → gradeLevel '3'   ("kindergarten students" has no "grade N")
 *   grade=1 → gradeLevel '3'   ("first grade students" has no "grade 1")
 *
 * `resolvedGrade` drives GRADE_CONFIGURATIONS (numPlanets + guidance), the
 * prompt's "**Grade Level:**" line, the age-appropriateness rule, `buildFallback`
 * on all five degrade paths, and the stamp on the output — which is what the
 * tutor prompt prints, so the scaffold said "Grade Level: 3" at Kindergarten too.
 *
 * Unlike the K-5 primitives this ladder runs to grade 8, so the clamp is 8.
 *
 * Returns null when there is no canonical grade, so the prose fallback stands.
 */
export const planetaryGradeFromGrade = (grade?: string): PlanetaryGrade | null => {
  const g = (grade ?? '').toString().trim().toUpperCase();
  if (!g) return null;
  if (g === 'K' || g === 'KINDERGARTEN' || g === 'PRESCHOOL') return 'K';
  const n = parseInt(g, 10);
  if (isNaN(n)) return null;
  if (n <= 0) return 'K';
  if (n >= 8) return '8';                          // 9+ tops out at the ceiling
  return String(n) as '1' | '2' | '3' | '4' | '5' | '6' | '7';
};

/** Legacy prose fallback — kept as the second resolver, never the first. */
export const planetaryGradeFromProse = (prose?: string): PlanetaryGrade => {
  const p = (prose ?? '').toLowerCase();
  if (/\b(kindergarten|preschool)\b/.test(p)) return 'K';
  if (/\b(grade 1|1st grade|first grade)\b/.test(p)) return '1';
  if (/\b(grade 2|2nd grade|second grade)\b/.test(p)) return '2';
  if (/\b(grade 3|3rd grade|third grade)\b/.test(p)) return '3';
  if (/\b(grade 4|4th grade|fourth grade)\b/.test(p)) return '4';
  if (/\b(grade 5|5th grade|fifth grade)\b/.test(p)) return '5';
  if (/\b(grade 6|6th grade|sixth grade)\b/.test(p)) return '6';
  if (/\b(grade 7|7th grade|seventh grade)\b/.test(p)) return '7';
  if (/\b(grade 8|8th grade|eighth grade|middle|high school)\b/.test(p)) return '8';
  return '3';
};

const GRADE_CONFIGURATIONS: Record<string, { numPlanets: number; guidance: string }> = {
  K: {
    numPlanets: 3,
    guidance: 'Simple vocabulary, short sentences. Focus on explore-mode MC and true-false. Pick familiar planets (Earth, Mars, Jupiter).',
  },
  '1': {
    numPlanets: 3,
    guidance: 'Simple vocabulary. MC and true-false only. Compare Earth to 1-2 others. Warm, encouraging language.',
  },
  '2': {
    numPlanets: 3,
    guidance: 'Introduce basic comparisons. Include comparisonToEarth for every stat. Simple MC and true-false.',
  },
  '3': {
    numPlanets: 4,
    guidance: 'Mix of MC, true-false, and compare questions. Students reason about differences between planets.',
  },
  '4': {
    numPlanets: 4,
    guidance: 'Include compare and apply questions. Students reason about why planets differ (atmosphere, distance from Sun).',
  },
  '5': {
    numPlanets: 5,
    guidance: 'Full range of question types. Deeper reasoning about habitability, atmosphere, orbital mechanics.',
  },
  '6': {
    numPlanets: 5,
    guidance: 'Advanced reasoning. Include apply questions about atmospheric chemistry, gravity effects, and habitability.',
  },
  '7': {
    numPlanets: 5,
    guidance: 'Scientific reasoning about planetary formation, comparative planetology, and real data analysis.',
  },
  '8': {
    numPlanets: 5,
    guidance: 'Advanced comparative planetology. Students should analyze real data, reason about exoplanet habitability criteria.',
  },
};

// ============================================================================
// PLANET SET FROM THE TOPIC — a topic that names a set of planets gets every
// planet in it. GRADE_CONFIGURATIONS.numPlanets is the count only for a topic
// that names no set (USER 2026-11-22: lift the 3-planet cap; "all the planets"
// at K-2 used to visit 3).
// ============================================================================

const PLANETS_FROM_SUN = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const;

/** The planets the topic asks for, in order from the Sun, or null when it names no set. */
export const planetSetFromTopic = (topic?: string): string[] | null => {
  const t = (topic ?? '').toLowerCase();
  const named = PLANETS_FROM_SUN.filter((p) => new RegExp('\\b' + p + '\\b').test(t));
  if (
    /\b(all|every|each)( about)?( of)?( the)?( our)?( eight| 8)? planets?\b/.test(t)
    || /\b(eight|8) planets\b/.test(t)
    || /\bthe planets (in|of) (our|the) solar system\b/.test(t)
    || /\bsolar system'?s planets\b/.test(t)
    || /^\s*(the )?planets\s*$/.test(t)
  ) return [...PLANETS_FROM_SUN];
  const set = new Set<string>(named.length >= 2 ? named : []);
  if (/\b(inner|rocky|terrestrial) planets?\b/.test(t)) ['mercury', 'venus', 'earth', 'mars'].forEach((p) => set.add(p));
  if (/\b(outer|giant) planets?\b/.test(t)) ['jupiter', 'saturn', 'uranus', 'neptune'].forEach((p) => set.add(p));
  if (/\bgas giants?\b/.test(t)) ['jupiter', 'saturn'].forEach((p) => set.add(p));
  if (/\bice giants?\b/.test(t)) ['uranus', 'neptune'].forEach((p) => set.add(p));
  if (set.size < 2) return null;
  return PLANETS_FROM_SUN.filter((p) => set.has(p));
};

// ============================================================================
// GEMINI SCHEMA — planets as array, stats/questions flattened within each planet
// ============================================================================

/**
 * Schema strategy: Top-level planets array (3-5 items is manageable for Gemini),
 * but FLATTEN stats and questions within each planet to avoid deeply nested
 * arrays that cause malformed JSON.
 *
 * Each planet has: stat0Label..stat5Label (6 stat slots), q0Question..q2Question (3 question slots).
 * Post-validation reconstructs the nested structure.
 */

// Helper: build flat stat fields for a single planet
function buildFlatStatProperties(): Record<string, Schema> {
  const props: Record<string, Schema> = {};
  for (let i = 0; i < 6; i++) {
    props[`stat${i}Label`] = {
      type: Type.STRING,
      description: `Stat ${i} label (e.g., "Distance from Sun", "Diameter", "Length of Day")`,
      nullable: i >= 4, // first 4 required, 5th and 6th optional
    };
    props[`stat${i}Value`] = {
      type: Type.STRING,
      description: `Stat ${i} value (e.g., "778 million", "139,820")`,
      nullable: i >= 4,
    };
    props[`stat${i}Unit`] = {
      type: Type.STRING,
      description: `Stat ${i} unit (e.g., "km", "hours", "Earth masses")`,
      nullable: true,
    };
    props[`stat${i}ComparisonToEarth`] = {
      type: Type.STRING,
      description: `Stat ${i} comparison to Earth (e.g., "11x Earth's diameter", "5.2x farther than Earth")`,
      nullable: true,
    };
  }
  return props;
}

// Helper: build flat question fields for a single planet
function buildFlatQuestionProperties(): Record<string, Schema> {
  const props: Record<string, Schema> = {};
  for (let i = 0; i < 3; i++) {
    const nullable = i >= 2; // q0 and q1 required, q2 optional
    props[`q${i}Question`] = {
      type: Type.STRING,
      description: `Question ${i} text. NEVER include the answer in the question.`,
      nullable,
    };
    props[`q${i}Type`] = {
      type: Type.STRING,
      enum: ['mc', 'compare', 'true-false'],
      description: `Question ${i} type: 'mc' (4 options), 'compare' (4 options), 'true-false' (2 options)`,
      nullable,
    };
    props[`q${i}Option0`] = { type: Type.STRING, description: `Question ${i}, option A`, nullable };
    props[`q${i}Option1`] = { type: Type.STRING, description: `Question ${i}, option B`, nullable };
    props[`q${i}Option2`] = {
      type: Type.STRING,
      description: `Question ${i}, option C (omit for true-false)`,
      nullable: true,
    };
    props[`q${i}Option3`] = {
      type: Type.STRING,
      description: `Question ${i}, option D (omit for true-false)`,
      nullable: true,
    };
    props[`q${i}CorrectIndex`] = {
      type: Type.NUMBER,
      description: `Question ${i} correct option index (0-based). Must be < number of options.`,
      nullable,
    };
    props[`q${i}Explanation`] = {
      type: Type.STRING,
      description: `Question ${i} explanation shown after answering.`,
      nullable,
    };
    props[`q${i}Difficulty`] = {
      type: Type.STRING,
      enum: ['easy', 'medium', 'hard'],
      description: `Question ${i} difficulty level`,
      nullable,
    };
  }
  return props;
}

// Helper: build flat quiz question fields (top-level, for identify mode)
function buildFlatQuizQuestionProperties(): Record<string, Schema> {
  const props: Record<string, Schema> = {};
  for (let i = 0; i < 8; i++) {
    const nullable = i >= 4; // quiz0-quiz3 required, quiz4-quiz7 optional
    props[`quiz${i}Question`] = {
      type: Type.STRING,
      description: `Quiz question ${i}: Describe a planet's properties WITHOUT naming it. Ask "Which planet...?"`,
      nullable,
    };
    props[`quiz${i}CorrectPlanet`] = {
      type: Type.STRING,
      enum: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
      description: `Quiz question ${i}: The planet being described (the correct answer)`,
      nullable,
    };
    props[`quiz${i}Option0`] = { type: Type.STRING, description: `Quiz ${i}, option A (a planet name)`, nullable };
    props[`quiz${i}Option1`] = { type: Type.STRING, description: `Quiz ${i}, option B (a planet name)`, nullable };
    props[`quiz${i}Option2`] = { type: Type.STRING, description: `Quiz ${i}, option C (a planet name)`, nullable };
    props[`quiz${i}Option3`] = { type: Type.STRING, description: `Quiz ${i}, option D (a planet name)`, nullable };
    props[`quiz${i}CorrectIndex`] = {
      type: Type.NUMBER,
      description: `Quiz ${i}: Index (0-3) of the correct planet in the options. MUST match quiz${i}CorrectPlanet.`,
      nullable,
    };
    props[`quiz${i}Explanation`] = {
      type: Type.STRING,
      description: `Quiz ${i}: Explanation of why this planet matches the description.`,
      nullable,
    };
    props[`quiz${i}Difficulty`] = {
      type: Type.STRING,
      enum: ['easy', 'medium', 'hard'],
      description: `Quiz ${i}: Difficulty level`,
      nullable,
    };
  }
  return props;
}

const planetaryExplorerResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Engaging title for this planetary exploration journey',
    },
    description: {
      type: Type.STRING,
      description: 'Brief description of what students will learn',
    },
    introduction: {
      type: Type.STRING,
      description: 'Opening narrative (2-3 sentences) that sets the scene for the journey. Do NOT name answers to any questions.',
    },
    celebration: {
      type: Type.STRING,
      description: 'Celebratory message shown when the journey is complete (1-2 sentences)',
    },
    planets: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          planetId: {
            type: Type.STRING,
            enum: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'],
            description: 'Lowercase planet name. Must be a real solar system planet.',
          },
          focusTheme: {
            type: Type.STRING,
            description: 'The pedagogical focus for this stop (e.g., "Extreme Temperatures", "The Red Planet", "Gas Giant")',
          },
          description: {
            type: Type.STRING,
            description: 'Age-appropriate description of this planet (2-3 sentences). Do NOT reveal answers to any questions.',
          },
          funFact: {
            type: Type.STRING,
            description: 'An interesting fun fact about this planet',
          },
          transition: {
            type: Type.STRING,
            description: 'Narrative bridge to the next planet (1 sentence). Leave EMPTY STRING for the last planet.',
          },
          // Flattened stats (6 slots)
          ...buildFlatStatProperties(),
          // Flattened questions (3 slots)
          ...buildFlatQuestionProperties(),
        },
        required: [
          'planetId', 'focusTheme', 'description', 'funFact', 'transition',
          'stat0Label', 'stat0Value',
          'stat1Label', 'stat1Value',
          'stat2Label', 'stat2Value',
          'stat3Label', 'stat3Value',
          'q0Question', 'q0Type', 'q0Option0', 'q0Option1', 'q0CorrectIndex', 'q0Explanation', 'q0Difficulty',
          'q1Question', 'q1Type', 'q1Option0', 'q1Option1', 'q1CorrectIndex', 'q1Explanation', 'q1Difficulty',
        ],
      },
      description: 'Array of planet stops, one per planet the prompt asks for (3 to 8).',
    },
    // Flat quiz question fields for identify mode (top-level)
    ...buildFlatQuizQuestionProperties(),
  },
  required: ['title', 'description', 'introduction', 'celebration', 'planets'],
};

// ============================================================================
// RECONSTRUCTION HELPERS
// ============================================================================

/**
 * Reconstruct PlanetStat[] from flat stat0Label..stat5Label fields.
 * Rejects stats missing label or value.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function reconstructStats(raw: any): PlanetStat[] {
  const stats: PlanetStat[] = [];
  for (let i = 0; i < 6; i++) {
    const label = raw[`stat${i}Label`];
    const value = raw[`stat${i}Value`];
    if (!label || !value) continue;
    const stat: PlanetStat = { label, value };
    // A unitless stat came back with the unit "none" and printed as "Red none" on the card.
    const unit = String(raw[`stat${i}Unit`] ?? '').trim();
    if (unit && !/^(none|n\/?a|null|-+|unitless)$/i.test(unit)) stat.unit = unit;
    if (raw[`stat${i}ComparisonToEarth`]) stat.comparisonToEarth = raw[`stat${i}ComparisonToEarth`];
    stats.push(stat);
  }
  return stats;
}

/**
 * Reconstruct PlanetQuestion[] from flat q0Question..q2Question fields.
 * Validates correctIndex bounds, option counts, and true-false constraints.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function reconstructQuestions(raw: any, minOptions = 4): PlanetQuestion[] {
  const questions: PlanetQuestion[] = [];
  for (let i = 0; i < 3; i++) {
    const questionText = raw[`q${i}Question`];
    const qType = raw[`q${i}Type`];
    const option0 = raw[`q${i}Option0`];
    const option1 = raw[`q${i}Option1`];
    const correctIndex = raw[`q${i}CorrectIndex`];
    const explanation = raw[`q${i}Explanation`];
    const difficulty = raw[`q${i}Difficulty`];

    // Skip if essential fields are missing
    if (!questionText || !qType || !option0 || !option1 || correctIndex == null || !explanation || !difficulty) {
      continue;
    }

    // Build options array based on question type
    let options: string[];
    if (qType === 'true-false') {
      // Force canonical true-false options regardless of what Gemini sent
      options = ['True', 'False'];
    } else {
      // MC and compare need 4 options, except at the pre-reader rung, where a spoken
      // "Grey or blue?" with 2-3 picture-able options is the right question (probed 11-22:
      // a K all-planets journey wrote 2-option questions for all 8 planets and every one was dropped).
      const extra = [raw[`q${i}Option2`], raw[`q${i}Option3`]];
      if (extra[0] && !extra[1] && minOptions <= 3) options = [option0, option1, extra[0]];
      else if (extra[0] && extra[1]) options = [option0, option1, extra[0], extra[1]];
      else if (!extra[0] && !extra[1] && minOptions <= 2) options = [option0, option1];
      else continue; // Reject MC/compare with fewer options than the rung allows
      if (new Set(options.map((o) => String(o).trim().toLowerCase())).size < options.length) continue;
    }

    // Validate correctIndex is in bounds
    if (correctIndex < 0 || correctIndex >= options.length) {
      console.warn(`[PlanetaryExplorer] Planet q${i}: correctIndex ${correctIndex} out of bounds (options: ${options.length}). Skipping question.`);
      continue;
    }

    // Check for duplicate options (non-true-false)
    if (qType !== 'true-false') {
      const uniqueOptions = new Set(options.map(o => o.toLowerCase().trim()));
      if (uniqueOptions.size < options.length) {
        console.warn(`[PlanetaryExplorer] Planet q${i}: duplicate options detected. Skipping question.`);
        continue;
      }
    }

    // Validate difficulty enum
    const validDifficulties = ['easy', 'medium', 'hard'];
    const resolvedDifficulty = validDifficulties.includes(difficulty) ? difficulty : 'medium';

    // Validate question type enum
    const validTypes = ['mc', 'compare', 'true-false'];
    if (!validTypes.includes(qType)) continue;

    const shuffled = shuffleIndexedChoices(
      options,
      Math.floor(correctIndex),
      `planet-question|${questionText}`,
    );
    questions.push({
      question: questionText,
      questionType: qType as 'mc' | 'compare' | 'true-false',
      options: shuffled.options,
      correctIndex: shuffled.correctIndex,
      explanation,
      difficulty: resolvedDifficulty as 'easy' | 'medium' | 'hard',
    });
  }
  return questions;
}

/**
 * Reconstruct quiz questions from flat quiz0..quiz7 fields (identify mode).
 * Each quiz question asks "Which planet...?" with planet names as options.
 * Derives correctIndex from correctPlanet + options to prevent LLM index errors.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function reconstructQuizQuestions(raw: any, journeyPlanetIds: string[]): PlanetQuestion[] {
  const questions: PlanetQuestion[] = [];
  let rejectedCount = 0;

  for (let i = 0; i < 8; i++) {
    const questionText = raw[`quiz${i}Question`];
    const correctPlanet = raw[`quiz${i}CorrectPlanet`]?.toLowerCase();
    const option0 = raw[`quiz${i}Option0`];
    const option1 = raw[`quiz${i}Option1`];
    const option2 = raw[`quiz${i}Option2`];
    const option3 = raw[`quiz${i}Option3`];
    const explanation = raw[`quiz${i}Explanation`];
    const difficulty = raw[`quiz${i}Difficulty`];

    // Skip if essential fields are missing
    if (!questionText || !correctPlanet || !option0 || !option1 || !option2 || !option3 || !explanation) {
      continue;
    }

    const options = [option0, option1, option2, option3];

    // DERIVE correctIndex from correctPlanet — never trust Gemini's index
    const correctIndex = options.findIndex(
      (o) => o.toLowerCase().trim() === correctPlanet
    );
    if (correctIndex === -1) {
      console.warn(`[PlanetaryExplorer] Quiz q${i}: correctPlanet "${correctPlanet}" not found in options [${options.join(', ')}]. Skipping.`);
      rejectedCount++;
      continue;
    }

    // Validate correctPlanet is one of the journey planets
    if (!journeyPlanetIds.includes(correctPlanet)) {
      console.warn(`[PlanetaryExplorer] Quiz q${i}: correctPlanet "${correctPlanet}" not in journey [${journeyPlanetIds.join(', ')}]. Skipping.`);
      rejectedCount++;
      continue;
    }

    // Check for duplicate options
    const uniqueOptions = new Set(options.map((o) => o.toLowerCase().trim()));
    if (uniqueOptions.size < 4) {
      console.warn(`[PlanetaryExplorer] Quiz q${i}: duplicate options detected. Skipping.`);
      rejectedCount++;
      continue;
    }

    // Validate difficulty
    const validDifficulties = ['easy', 'medium', 'hard'];
    const resolvedDifficulty = validDifficulties.includes(difficulty) ? difficulty : 'medium';

    const shuffled = shuffleIndexedChoices(
      options,
      correctIndex,
      `planet-quiz|${questionText}`,
    );
    questions.push({
      question: questionText,
      questionType: 'mc',
      options: shuffled.options,
      correctIndex: shuffled.correctIndex,
      explanation,
      difficulty: resolvedDifficulty as 'easy' | 'medium' | 'hard',
      aboutPlanetId: correctPlanet,
    });
  }

  if (rejectedCount > 0) {
    console.log(`[PlanetaryExplorer] Quiz: ${rejectedCount} question(s) rejected, ${questions.length} survived.`);
  }

  return questions;
}

// ============================================================================
// HARDCODED FALLBACK (Earth + Mars)
// ============================================================================

function buildFallback(gradeLevel: string): PlanetaryExplorerData {
  console.warn('[PlanetaryExplorer] All planets rejected or generation failed. Using Earth+Mars fallback.');
  return {
    title: 'Exploring Earth and Mars',
    description: 'A quick journey to two familiar planets in our solar system.',
    introduction: 'Welcome, space explorer! Today we will visit two planets you might already know — our home planet Earth, and our red neighbor Mars.',
    celebration: 'Great job exploring Earth and Mars! You are a true space scientist!',
    gradeLevel,
    planets: [
      {
        planetId: 'earth',
        focusTheme: 'Our Home Planet',
        description: 'Earth is the third planet from the Sun and the only planet known to support life. It has liquid water, a breathable atmosphere, and a magnetic field that protects us from solar radiation.',
        keyStats: [
          { label: 'Distance from Sun', value: '150 million', unit: 'km', comparisonToEarth: 'This IS Earth!' },
          { label: 'Diameter', value: '12,742', unit: 'km', comparisonToEarth: 'Reference size' },
          { label: 'Length of Day', value: '24', unit: 'hours', comparisonToEarth: 'Reference time' },
          { label: 'Moons', value: '1', comparisonToEarth: 'Our Moon' },
        ],
        funFact: 'Earth is the only planet in our solar system not named after a Greek or Roman god.',
        transition: 'Now let us travel to our closest neighbor, the mysterious Red Planet!',
        questions: [
          {
            question: 'How many moons does Earth have?',
            questionType: 'mc',
            options: ['0', '1', '2', '4'],
            correctIndex: 1,
            explanation: 'Earth has exactly one moon, which we simply call "the Moon."',
            difficulty: 'easy',
          },
          {
            question: 'What covers most of Earth\'s surface?',
            questionType: 'mc',
            options: ['Sand', 'Water', 'Ice', 'Lava'],
            correctIndex: 1,
            explanation: 'About 70% of Earth\'s surface is covered by liquid water, making it unique in our solar system.',
            difficulty: 'easy',
          },
        ],
      },
      {
        planetId: 'mars',
        focusTheme: 'The Red Planet',
        description: 'Mars is the fourth planet from the Sun. Its red color comes from iron oxide (rust) on its surface. Scientists have sent many rovers to explore Mars.',
        keyStats: [
          { label: 'Distance from Sun', value: '228 million', unit: 'km', comparisonToEarth: '1.5x farther than Earth' },
          { label: 'Diameter', value: '6,779', unit: 'km', comparisonToEarth: 'About half Earth\'s size' },
          { label: 'Length of Day', value: '24.6', unit: 'hours', comparisonToEarth: 'Very similar to Earth!' },
          { label: 'Moons', value: '2', comparisonToEarth: '1 more than Earth' },
        ],
        funFact: 'Mars has the tallest volcano in the solar system — Olympus Mons, which is about 3 times the height of Mount Everest!',
        transition: '',
        questions: [
          {
            question: 'What gives Mars its red color?',
            questionType: 'mc',
            options: ['Lava on the surface', 'Iron oxide (rust)', 'Red clouds', 'Red sunlight'],
            correctIndex: 1,
            explanation: 'Mars appears red because its surface is covered in iron oxide, which is the same chemical we know as rust.',
            difficulty: 'easy',
          },
          {
            question: 'How many moons does Mars have?',
            questionType: 'mc',
            options: ['0', '1', '2', '5'],
            correctIndex: 2,
            explanation: 'Mars has two small moons called Phobos and Deimos.',
            difficulty: 'easy',
          },
        ],
      },
    ],
  };
}

// ============================================================================
// EVAL MODE-SPECIFIC PROMPT GUIDANCE
// ============================================================================

function getEvalModeGuidance(evalMode: string | undefined, planetIds: string): string {
  switch (evalMode) {
    case 'explore':
      return `EVAL MODE — EXPLORE:
- Every question should reference information visible in that planet's stats panel or description.
- Recall-level: student reads the stats and answers. No cross-planet comparisons.
- Prefer 'mc' and 'true-false' question types.
- Questions should be answerable from the information provided on this planet's panel.
- Do NOT generate quiz questions (quiz0-quiz7 fields). Leave them empty.`;

    case 'identify':
      return `EVAL MODE — IDENTIFY:
This mode has TWO parts:

**Part 1 — Per-planet questions (q0, q1, q2):**
- Generate simple explore-level questions per planet (basic recall from stats).
- These keep the journey interactive while students learn about each planet.
- Use 'mc' type. Keep questions simple — they are warm-up, not the main assessment.

**Part 2 — Post-journey quiz (quiz0 through quiz7):**
- THIS IS THE MAIN ASSESSMENT. Generate 4-8 cross-planet identification questions.
- Each question DESCRIBES a planet's properties WITHOUT naming it, then asks "Which planet...?"
- ALL 4 options MUST be planet names from this journey: ${planetIds}
- The quiz${'{'}N${'}'}CorrectPlanet field must be the lowercase planet name that is the answer.
- The correct planet name MUST appear as one of quiz${'{'}N${'}'}Option0 through quiz${'{'}N${'}'}Option3.
- Vary which planet is the answer — do NOT make all questions about the same planet.
- Use distinctive properties that differentiate planets (size, rings, color, temperature, moons, distance).
- Example: "Which planet is known for its beautiful rings and has over 80 moons?" (answer: Saturn)
- Example: "Which planet is closest to the Sun and has no atmosphere?" (answer: Mercury)
- Difficulty should progress: quiz0-quiz1 easy, quiz2-quiz4 medium, quiz5-quiz7 hard.`;

    case 'compare':
      return `EVAL MODE — COMPARE:
- Questions should span 2 or more planets. The student must remember information from previous stops.
- Use 'compare' question type primarily.
- Example: "Which planet has a longer day — Mars or Jupiter?"
- Ensure comparison questions reference planets the student has already visited (earlier in the list).
- Do NOT generate quiz questions (quiz0-quiz7 fields). Leave them empty.`;

    case 'apply':
      return `EVAL MODE — APPLY:
- Open reasoning questions about WHY things are the way they are.
- Use 'mc' type but with reasoning-based options.
- Example: "Why can't liquid water exist on the surface of Venus?" with options explaining different scientific reasons.
- Questions should require applying knowledge, not just recalling facts.
- Do NOT generate quiz questions (quiz0-quiz7 fields). Leave them empty.`;

    default:
      return `No specific eval mode — generate a natural mix of question types (mc, compare, true-false) progressing in difficulty.
- Do NOT generate quiz questions (quiz0-quiz7 fields). Leave them empty.`;
  }
}

// ============================================================================
// GENERATOR FUNCTION
// ============================================================================

type PlanetaryExplorerConfig = Partial<{
  targetEvalMode?: string;
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * Second axis of the two-field contract: targetEvalMode = which skill,
   * difficulty = how much on-screen scaffolding within it. NEVER changes the
   * planets, stats, questions, options, or answers — display/support only.
   */
  difficulty?: string;
}>;

export const generatePlanetaryExplorer = async (
  ctx: GenerationContext,
): Promise<PlanetaryExplorerData> => {
  const { topic } = ctx;
  const scopeSection = buildScopePromptSection(ctx.scope);
  const gradeLevel = ctx.gradeContext;
  const config = ctx.raw as PlanetaryExplorerConfig;
  // ── Within-mode support tier (config.difficulty): scaffold withdrawal only.
  //    Resolved in code, stamped post-parse on EVERY exit path via applyTier.
  //    Gated ONLY on the tier being non-null — never on eval-mode resolution. ──
  const supportTier = normalizeSupportTier(config?.difficulty);
  // Canonical-first, prose as the second resolver. `gradeLevel` (prose) stays
  // what the PROMPT says out loud; `resolvedGrade` is the structural rung every
  // default, the fallback builder, and the output stamp key off.
  const resolvedGrade: PlanetaryGrade =
    planetaryGradeFromGrade(ctx.grade)
    ?? planetaryGradeFromProse(gradeLevel);
  const gradeConfig = GRADE_CONFIGURATIONS[resolvedGrade] || GRADE_CONFIGURATIONS['3'];

  // ── Reader-fit: at K-1 this primitive's whole task shape is the risk. The
  //    stat cards ARE the answer surface, and probed at `ea5f60b` a Kindergarten
  //    request produced "What is the length of a day on Jupiter?" with options
  //    9.9 / 24 / 365 / 48 hours. A five-year-old cannot read that, and reading
  //    it ALOUD does not help either — discriminating 9.9 from 48 hours is not a
  //    K task. So the questions must be about properties a child can SEE, and
  //    only the generator can decide that. ──
  const isPreReaderRung = resolvedGrade === 'K' || resolvedGrade === '1';
  const readerFitSection = isPreReaderRung
    ? `
**PRE-READER RULES (grade rung ${resolvedGrade}) — THESE OVERRIDE THE GUIDANCE ABOVE:**
This child CANNOT READ. Every string is spoken aloud by a tutor, so it must work as SPEECH, and the answer must be something they can SEE or already know.
- Ask ONLY about properties a child can see or picture: colour, big vs small, rings vs no rings, hot vs cold, how many moons (0-2 only), rocky vs "made of gas".
- NEVER ask about: length of a day or year, distance, mass, gravity, temperature in degrees, or ANY question whose answer is a number with a unit or a decimal.
- Each option: AT MOST 3 words. GOOD: "Red", "Blue", "Two moons", "It has rings". BAD: "It is made of gas with no solid surface".
- true-false sentences: AT MOST 8 words, one idea. GOOD: "Mars is red." BAD: "Earth is the only known planet that supports life."
- "description": at most 2 short sentences a 5-year-old would understand. No "atmosphere", "orbit", "surface", "supports life", "solar system" as NEW words.
- "funFact": ONE short sentence, picture-able. GOOD: "Jupiter is so big that all the other planets could fit inside it."
- Stats: choose the ones a child can picture and keep values PLAIN — "Moons: 2", "Colour: Red", "Size: Very big". No decimals, no scientific units.
`
    : '';

  // ── Resolve eval mode from the catalog (single source of truth) ──
  const evalConstraint = resolveEvalModeConstraint(
    'planetary-explorer',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );

  // ── Build mode-constrained schema ──
  // For planetary-explorer, the question type field is inside planets[].q*Type,
  // which is already flattened. We constrain via prompt rather than schema enum
  // since the type fields are per-question flat fields, not a single array path.
  // The schema enum on q*Type fields already lists all types; prompt guidance
  // steers Gemini to the correct subset.
  // Identify mode: the post-journey quiz is the assessment, so quiz0-quiz3 are required in the schema,
  // not only in the prompt (probed 11-22: an 8-planet journey wrote quiz0Question and nothing else).
  const QUIZ_CORE = ['Question', 'CorrectPlanet', 'Option0', 'Option1', 'Option2', 'Option3', 'CorrectIndex', 'Explanation', 'Difficulty'];
  const activeSchema: Schema = config?.targetEvalMode === 'identify'
    ? {
      ...planetaryExplorerResponseSchema,
      required: [
        ...(planetaryExplorerResponseSchema.required ?? []),
        ...[0, 1, 2, 3].flatMap((i) => QUIZ_CORE.map((f) => `quiz${i}${f}`)),
      ],
    }
    : planetaryExplorerResponseSchema;

  // ── Build prompt ──
  const challengeTypeSection = buildChallengeTypePromptSection(evalConstraint, CHALLENGE_TYPE_DOCS);

  // The topic's planet set, when it names one, sets the journey; otherwise the grade's count.
  const planetSet = planetSetFromTopic(topic);
  const numPlanets = planetSet ? planetSet.length : gradeConfig.numPlanets;
  // Identify-mode quiz options: the journey's planets (the old list was the first N planets from the Sun,
  // which did not match the planets a K journey picks).
  const planetIdsList = planetSet ? planetSet.join(', ') : 'the planets you chose for this journey';
  const evalModeGuidance = getEvalModeGuidance(config?.targetEvalMode, planetIdsList);

  const isIdentifyMode = config?.targetEvalMode === 'identify';

  const quizInstructions = isIdentifyMode ? `
**Post-Journey Quiz (IDENTIFY MODE ONLY — quiz0 through quiz7):**
- Generate 4-8 identification questions using flat fields: quiz0Question, quiz0CorrectPlanet, quiz0Option0-quiz0Option3, quiz0CorrectIndex, quiz0Explanation, quiz0Difficulty. Same pattern for quiz1 through quiz7.
- quiz0 through quiz3 are REQUIRED. quiz4 through quiz7 are optional (for more questions).
- Each question describes a planet WITHOUT naming it. Options are planet names from the journey.
- quiz${'{'}N${'}'}CorrectPlanet must be the lowercase planetId of the correct answer.
- quiz${'{'}N${'}'}CorrectIndex must be the 0-based index of the correct planet name in quiz${'{'}N${'}'}Option0-Option3.
- The correct planet MUST appear in the options.
- Use all 4 option slots — fill with planet names from the journey (repeat one if fewer than 4 planets).
` : '';

  const prompt = `
Create an interactive Planetary Explorer journey for ${gradeLevel} students.

**Topic:** ${topic}
${scopeSection}

**Grade Level:** ${resolvedGrade}
**Grade Guidance:** ${gradeConfig.guidance}
${readerFitSection}

**Journey Structure:**
${planetSet
    ? `- Visit exactly these ${numPlanets} planets, one stop each, in this order (out from the Sun): ${planetSet.join(', ')}.
- Every one of them gets its own stop; do not skip or add a planet.`
    : `- Pick ${numPlanets} planets from our solar system that are MOST RELEVANT to the topic "${topic}".
- Order planets by relevance to the topic, NOT by distance from the Sun.
- Do NOT always start with Mercury. Let the topic guide the selection.`}
- Each planet is a "stop" on the journey with stats, a fun fact, and 2-3 questions.

**Planet Stop Requirements:**
For each planet, provide:
- planetId: lowercase planet name (mercury, venus, earth, mars, jupiter, saturn, uranus, neptune)
- focusTheme: the pedagogical angle for this stop
- description: 2-3 sentences. NEVER include answers to any questions.
- funFact: an interesting fact
- transition: 1 sentence bridging to the next planet. EMPTY STRING ("") for the last planet.

**Stats (MANDATORY — at least 4 per planet):**
- Use flat fields: stat0Label, stat0Value, stat0Unit, stat0ComparisonToEarth through stat5.
- Include at minimum: stat0 through stat3 (4 stats). stat4 and stat5 are optional bonus stats.
- ALWAYS include comparisonToEarth for every stat — this enables scale learning.
- Good stats: Distance from Sun, Diameter, Mass, Length of Day, Length of Year, Number of Moons, Surface Temperature, Gravity.

**Questions (MANDATORY — at least 2 per planet):**
- Use flat fields: q0Question, q0Type, q0Option0-q0Option3, q0CorrectIndex, q0Explanation, q0Difficulty. Same for q1 and optionally q2.
- q0 and q1 are REQUIRED. q2 is optional.
${isPreReaderRung ? "- For 'mc' and 'compare' types: provide 2 to 4 short options (q*Option0, q*Option1, then q*Option2 and q*Option3 if used)." : "- For 'mc' and 'compare' types: provide ALL 4 options (q*Option0 through q*Option3)."}
- For 'true-false' type: provide exactly 2 options. q*Option0 = "True", q*Option1 = "False". q*CorrectIndex must be 0 or 1.
- correctIndex is 0-based and MUST be less than the number of options.
- NEVER include the answer in the question text, planet description, or fun fact.
- Each option must be unique — no duplicate options within a question.

${quizInstructions}

${challengeTypeSection}

${evalModeGuidance}

**CRITICAL RULES:**
1. NEVER reveal the answer in the question text or the planet's description/fun fact.
2. The last planet's transition MUST be an empty string "".
3. Every stat MUST have both a label and a value.
4. Every question MUST have a valid correctIndex that is less than the number of options.
5. For true-false: options MUST be exactly ["True", "False"].
6. Descriptions should be informative but NOT give away question answers.
7. Make questions age-appropriate for grade ${resolvedGrade}.

Generate a complete, pedagogically sound planetary exploration journey.
`;

  logEvalModeResolution('PlanetaryExplorer', config?.targetEvalMode, evalConstraint);

  // Helper: ensure identify mode always has quiz questions before returning
  const ensureQuizQuestions = (data: PlanetaryExplorerData): PlanetaryExplorerData => {
    if (!isIdentifyMode) return data;
    if (data.quizQuestions && data.quizQuestions.length > 0) return data;
    const quiz = buildFallbackQuizQuestions(data.planets);
    console.log(`[PlanetaryExplorer] Identify mode: attached ${quiz.length} fallback quiz questions.`);
    return { ...data, quizQuestions: quiz };
  };

  // Helper: stamp the support tier on EVERY exit path (happy path AND all
  // fallback returns). Gated ONLY on supportTier being non-null — absent means
  // no field is stamped and the payload stays byte-identical legacy.
  const applyTier = (data: PlanetaryExplorerData): PlanetaryExplorerData => {
    if (!supportTier) return data;
    console.log(`[PlanetaryExplorer] Support tier "${supportTier}" stamped (scaffold withdrawal is component-side).`);
    return { ...data, supportTier };
  };

  try {
    const result = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: activeSchema,
      },
    });

    const raw = JSON.parse(result.text || '{}');

    // ── Validate top-level fields ──
    const title = raw.title;
    const description = raw.description;
    const introduction = raw.introduction;
    const celebration = raw.celebration;

    if (!title || !description || !introduction || !celebration) {
      console.warn('[PlanetaryExplorer] Missing top-level fields. Using fallback.');
      return applyTier(ensureQuizQuestions(buildFallback(resolvedGrade)));
    }

    // ── Reconstruct planets from flat Gemini fields ──
    const rawPlanets = raw.planets;
    if (!Array.isArray(rawPlanets) || rawPlanets.length === 0) {
      console.warn('[PlanetaryExplorer] No planets returned. Using fallback.');
      return applyTier(ensureQuizQuestions(buildFallback(resolvedGrade)));
    }

    const validPlanets: PlanetStop[] = [];
    let rejectedCount = 0;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for (const rawPlanet of rawPlanets as any[]) {
      // Validate required string fields
      const planetId = rawPlanet.planetId;
      const focusTheme = rawPlanet.focusTheme;
      const planetDescription = rawPlanet.description;
      const funFact = rawPlanet.funFact;

      if (!planetId || !focusTheme || !planetDescription || !funFact) {
        console.warn(`[PlanetaryExplorer] Rejecting planet: missing core fields (planetId=${planetId})`);
        rejectedCount++;
        continue;
      }

      // Validate planetId is a known planet
      const validPlanetIds = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
      if (!validPlanetIds.includes(planetId.toLowerCase())) {
        console.warn(`[PlanetaryExplorer] Rejecting planet: unknown planetId "${planetId}"`);
        rejectedCount++;
        continue;
      }

      // Reconstruct stats
      const keyStats = reconstructStats(rawPlanet);
      if (keyStats.length < 4) {
        console.warn(`[PlanetaryExplorer] Rejecting planet "${planetId}": only ${keyStats.length} valid stats (need >= 4)`);
        rejectedCount++;
        continue;
      }

      // Reconstruct questions
      let questions = reconstructQuestions(rawPlanet, isPreReaderRung ? 2 : 4);

      // ── Post-filter: drop question types not allowed by the eval mode ──
      if (evalConstraint) {
        const allowed = new Set(evalConstraint.allowedTypes);
        const before = questions.length;
        questions = questions.filter((q) => allowed.has(q.questionType));
        if (questions.length < before) {
          console.log(
            `[PlanetaryExplorer] Filtered ${before - questions.length} disallowed question type(s) for "${planetId}" (allowed: ${evalConstraint.allowedTypes.join(', ')})`,
          );
        }
      }

      // For identify mode, relax per-planet question minimum to 1
      // (the quiz questions carry the pedagogical weight)
      const minQuestions = isIdentifyMode ? 1 : 2;
      if (questions.length < minQuestions) {
        console.warn(`[PlanetaryExplorer] Rejecting planet "${planetId}": only ${questions.length} valid questions (need >= ${minQuestions})`);
        rejectedCount++;
        continue;
      }

      // Transition: use raw value, will fix last-planet empty transition below
      const transition = rawPlanet.transition ?? '';

      validPlanets.push({
        planetId: planetId.toLowerCase(),
        focusTheme,
        description: planetDescription,
        keyStats,
        funFact,
        transition,
        questions,
      });
    }

    if (rejectedCount > 0) {
      console.log(`[PlanetaryExplorer] ${rejectedCount} planet(s) rejected, ${validPlanets.length} survived.`);
    }

    // If all planets rejected, use fallback
    if (validPlanets.length === 0) {
      return applyTier(ensureQuizQuestions(buildFallback(resolvedGrade)));
    }

    // Ensure last planet has empty transition
    validPlanets[validPlanets.length - 1].transition = '';

    // Ensure no duplicate planet IDs (keep first occurrence)
    const seenIds = new Set<string>();
    const dedupedPlanets = validPlanets.filter((p) => {
      if (seenIds.has(p.planetId)) {
        console.warn(`[PlanetaryExplorer] Removing duplicate planet "${p.planetId}"`);
        return false;
      }
      seenIds.add(p.planetId);
      return true;
    });

    // A topic that named a set: keep only its planets, in its order, and say which are missing.
    if (planetSet) {
      const kept = planetSet
        .map((id) => dedupedPlanets.find((p) => p.planetId === id))
        .filter((p): p is PlanetStop => !!p);
      const missing = planetSet.filter((id) => !kept.some((p) => p.planetId === id));
      if (missing.length) console.warn(`[PlanetaryExplorer] Topic set ${planetSet.join(',')}: model left out ${missing.join(', ')}.`);
      if (kept.length >= 2) dedupedPlanets.splice(0, dedupedPlanets.length, ...kept);
    }

    // Ensure minimum 2 planets (fallback if only 1)
    if (dedupedPlanets.length < 2) {
      console.warn('[PlanetaryExplorer] Fewer than 2 unique planets. Using fallback.');
      return applyTier(ensureQuizQuestions(buildFallback(resolvedGrade)));
    }

    // ── Reconstruct quiz questions for identify mode ──
    let quizQuestions: PlanetQuestion[] | undefined;
    if (isIdentifyMode) {
      const journeyPlanetIds = dedupedPlanets.map((p) => p.planetId);
      quizQuestions = reconstructQuizQuestions(raw, journeyPlanetIds);

      if (quizQuestions.length < 2) {
        console.warn(`[PlanetaryExplorer] Identify mode: only ${quizQuestions.length} valid quiz questions (need >= 2). Building fallback quiz.`);
        // Build minimal fallback quiz from planet data
        quizQuestions = buildFallbackQuizQuestions(dedupedPlanets);
      }

      console.log(`[PlanetaryExplorer] Identify mode: ${quizQuestions.length} quiz questions reconstructed.`);
    }

    const finalData: PlanetaryExplorerData = {
      title,
      description,
      introduction,
      celebration,
      gradeLevel: resolvedGrade,
      planets: dedupedPlanets,
      ...(quizQuestions ? { quizQuestions } : {}),
    };

    const totalPerPlanet = dedupedPlanets.reduce((sum, p) => sum + p.questions.length, 0);
    const quizCount = quizQuestions?.length ?? 0;
    console.log(`[PlanetaryExplorer] Generated successfully: ${dedupedPlanets.length} planets, ${totalPerPlanet} per-planet questions, ${quizCount} quiz questions.`);

    return applyTier(finalData);
  } catch (error) {
    console.error('[PlanetaryExplorer] Error generating content:', error);
    return applyTier(ensureQuizQuestions(buildFallback(resolvedGrade)));
  }
};

/**
 * Build deterministic fallback quiz questions from planet data.
 * Used when Gemini fails to produce enough valid quiz questions for identify mode.
 */
function buildFallbackQuizQuestions(planets: PlanetStop[]): PlanetQuestion[] {
  const questions: PlanetQuestion[] = [];
  const planetNames = planets.map((p) => p.planetId.charAt(0).toUpperCase() + p.planetId.slice(1));

  // Pad options to 4 if fewer than 4 planets
  while (planetNames.length < 4) {
    const fillers = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
    const needed = fillers.find((f) => !planetNames.includes(f));
    if (needed) planetNames.push(needed);
    else break;
  }

  const cap = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);
  const valueOf = (p: PlanetStop, label: string) =>
    p.keyStats.find((s) => s.label.toLowerCase() === label.toLowerCase())?.value?.trim().toLowerCase();

  for (const planet of planets) {
    const name = cap(planet.planetId);
    // A stat no other planet in the journey shares, so the question has one answer
    // (probed 11-22: "Which planet has a size of Medium?" fit both Venus and Earth).
    const stat = planet.keyStats.find((s) =>
      planets.every((o) => o === planet || valueOf(o, s.label) !== s.value.trim().toLowerCase()));
    if (!stat) continue;

    // Distractors: planets whose value for that stat differs (all of them, by the check above).
    const otherNames = planetNames.filter((n) => n !== name);
    const options = [name, ...otherNames.slice(0, 3)];
    // Simple deterministic shuffle based on planet name length
    const correctPos = planet.planetId.length % 4;
    const removed = options.splice(options.indexOf(name), 1)[0];
    options.splice(correctPos, 0, removed);

    questions.push({
      question: `Which planet has a ${stat.label.toLowerCase()} of ${stat.value}${stat.unit ? ' ' + stat.unit : ''}?`,
      questionType: 'mc',
      options,
      correctIndex: correctPos,
      explanation: `${name}'s ${stat.label.toLowerCase()} is ${stat.value}${stat.unit ? ' ' + stat.unit : ''}.`,
      difficulty: 'easy',
      aboutPlanetId: planet.planetId,
    });
  }

  return questions;
}
