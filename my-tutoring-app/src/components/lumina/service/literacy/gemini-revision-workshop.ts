import { Type, Schema } from "../aiProvider/aiTypes";
import { ai } from "../geminiClient";
import type { GenerationContext } from "../generation/generationContext";
import { RevisionWorkshopData, RevisionSkill } from "../../primitives/visual-primitives/literacy/RevisionWorkshop";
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
  'add-details': {
    promptDoc: `"add-details": Expand with sensory/specific details. Student adds vivid descriptions to flat prose. Grades 2-3.`,
    schemaDescription: "'add-details' (expand with sensory/specific details)",
  },
  'word-choice': {
    promptDoc: `"word-choice": Replace weak/vague words with precise, vivid alternatives. Student upgrades bland vocabulary. Grades 2-4.`,
    schemaDescription: "'word-choice' (replace weak/vague words)",
  },
  'combine-sentences': {
    promptDoc: `"combine-sentences": Combine choppy sentences into smoother, more complex ones using conjunctions and transitions. Grades 3-4.`,
    schemaDescription: "'combine-sentences' (combine choppy sentences)",
  },
  transitions: {
    promptDoc: `"transitions": Add or improve transition words and phrases to connect ideas and improve flow. Grades 4-5.`,
    schemaDescription: "'transitions' (add/improve transition words)",
  },
  reorganize: {
    promptDoc: `"reorganize": Reorder sentences or paragraphs for logical flow and coherence. Grades 5-6.`,
    schemaDescription: "'reorganize' (reorder for logical flow)",
  },
  concision: {
    promptDoc: `"concision": Eliminate wordiness, redundancy, and unnecessary phrases to tighten prose. Grades 5-6.`,
    schemaDescription: "'concision' (eliminate wordiness)",
  },
};

// ---------------------------------------------------------------------------
// WITHIN-MODE SUPPORT TIER (config.difficulty) — scaffolding withdrawal ONLY.
//
// INVARIANT: the tier NEVER touches the prompt and NEVER changes which content
// is drawn. The draft, targets, suggestions, alternatives, and idealRevisions
// are identical at every tier — the LLM is never told the tier exists. The tier
// is stamped IN CODE post-parse; the component reads the typed `supportTier`
// field and withdraws on-screen scaffolding (suggestion visibility, read-phase
// highlights, the exact focus count).
// ---------------------------------------------------------------------------

type SupportTier = 'easy' | 'medium' | 'hard';
const SUPPORT_TIERS: readonly SupportTier[] = ['easy', 'medium', 'hard'];

/** STRICT lookup — the manifest enum-constrains config.difficulty to these.
 *  Unknown/absent → null (no tier applied; byte-identical legacy output). */
function normalizeSupportTier(difficulty?: string): SupportTier | null {
  const d = difficulty?.toLowerCase().trim() ?? '';
  return (SUPPORT_TIERS as readonly string[]).includes(d) ? (d as SupportTier) : null;
}

const revisionWorkshopSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    gradeLevel: { type: Type.STRING },
    revisionSkill: { type: Type.STRING, enum: ["add-details", "word-choice", "combine-sentences", "transitions", "reorganize", "concision"] },
    draft: { type: Type.STRING, description: "Draft passage with intentional weaknesses (4-10 sentences)" },
    targets: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          targetId: { type: Type.STRING },
          originalText: { type: Type.STRING, description: "Exact text from the draft to revise" },
          suggestion: { type: Type.STRING, description: "Student-friendly hint for how to revise" },
          alternatives: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3-4 alternative wordings (for word-choice skill)" },
          idealRevision: { type: Type.STRING, description: "Model revision" },
        },
        required: ["targetId", "originalText", "suggestion", "idealRevision"]
      }
    },
  },
  required: ["title", "gradeLevel", "revisionSkill", "draft", "targets"]
};

type RevisionWorkshopConfig = Partial<RevisionWorkshopData & {
  targetEvalMode: string;
  /**
   * Per-component support tier from the manifest ('easy' | 'medium' | 'hard').
   * Second axis of the two-field contract: targetEvalMode = which revision
   * skill, difficulty = how much on-screen scaffolding within it. NEVER
   * changes the draft, targets, or any content values.
   */
  difficulty: string;
}>;

export const generateRevisionWorkshop = async (
  ctx: GenerationContext,
): Promise<RevisionWorkshopData> => {
  const { topic } = ctx;
  const intent = ctx.intent;
  const config = ctx.raw as RevisionWorkshopConfig;

  // ── Within-mode support tier (config.difficulty): scaffolding level only.
  //    Resolved here, stamped in code post-parse. Never enters the prompt. ──
  const supportTier = normalizeSupportTier(config?.difficulty);

  // ── Grade resolution ────────────────────────────────────────────────
  // Honor the objective's canonical curriculum grade (ctx.grade, the ONLY
  // grade parser) so structural load (sentence/target counts, reading level)
  // tracks grade. Legacy code read ctx.gradeContext (a PROSE sentence) and
  // matched it against ['2'..'6'], which never hit — pinning every activity
  // to grade 4. This ladder is grades 2-6 (see gradeNotes/skillsByGrade).
  const LADDER = ['2', '3', '4', '5', '6'] as const;
  let gradeLevelKey: string;
  if (ctx.grade && (LADDER as readonly string[]).includes(ctx.grade)) {
    gradeLevelKey = ctx.grade;
  } else if (ctx.grade && (ctx.grade === 'K' || parseInt(ctx.grade, 10) < 2)) {
    gradeLevelKey = '2';                       // below-floor grade clamps to bottom rung
  } else if (ctx.grade && parseInt(ctx.grade, 10) > 6) {
    gradeLevelKey = '6';                       // above-ceiling grade clamps to top rung
  } else {
    gradeLevelKey = ctx.gradeLevel === 'kindergarten' || ctx.gradeLevel === 'preschool' ? '2' : '4';
  }

  // ── Eval mode resolution ────────────────────────────────────────────
  const evalConstraint = resolveEvalModeConstraint(
    'revision-workshop',
    config?.targetEvalMode,
    CHALLENGE_TYPE_DOCS,
  );
  logEvalModeResolution('RevisionWorkshop', config?.targetEvalMode, evalConstraint);

  const activeSchema = evalConstraint
    ? constrainChallengeTypeEnum(revisionWorkshopSchema, evalConstraint.allowedTypes, CHALLENGE_TYPE_DOCS, {
        fieldName: 'revisionSkill',
        rootLevel: true,
      })
    : revisionWorkshopSchema;

  const gradeNotes: Record<string, string> = {
    '2': 'Grade 2: ADD-DETAILS or WORD-CHOICE. 3-4 simple sentences. 2-3 targets. Replace overused words (big/nice/good). Add sensory details.',
    '3': 'Grade 3: COMBINE-SENTENCES or WORD-CHOICE. 4-5 sentences. 3-4 targets. Combine choppy sentences with conjunctions. Replace "said" with vivid verbs.',
    '4': 'Grade 4: TRANSITIONS or WORD-CHOICE. 5-7 sentences. 3-4 targets. Add transition words between ideas. Strengthen weak verbs. Vary sentence beginnings.',
    '5': 'Grade 5: REORGANIZE or CONCISION. 6-8 sentences. 3-5 targets. Eliminate redundancy. Improve word precision. Reorganize for logical flow.',
    '6': 'Grade 6: CONCISION or TRANSITIONS. 7-10 sentences. 4-5 targets. Formal vs informal register. Cut unnecessary words. Improve coherence.',
  };

  const skillsByGrade: Record<string, RevisionSkill[]> = {
    '2': ['add-details', 'word-choice'],
    '3': ['combine-sentences', 'word-choice'],
    '4': ['transitions', 'word-choice', 'combine-sentences'],
    '5': ['reorganize', 'concision', 'transitions'],
    '6': ['concision', 'transitions', 'reorganize'],
  };

  const skills = skillsByGrade[gradeLevelKey] || skillsByGrade['4'];
  const selectedSkill = evalConstraint
    ? evalConstraint.allowedTypes[0]
    : (config?.revisionSkill || skills[Math.floor(Math.random() * skills.length)]);

  // ── Build prompt ────────────────────────────────────────────────────
  const challengeTypeSection = buildChallengeTypePromptSection(
    evalConstraint,
    CHALLENGE_TYPE_DOCS,
  );

  const reorganizeRules = `
Rules for REORGANIZE skill:
1. Write 4-6 complete sentences about the topic that form a coherent paragraph when in the CORRECT order
2. The "draft" field must contain these sentences in a SCRAMBLED (wrong) order
3. Each target represents one sentence. targets must be in the CORRECT logical order
4. Each target's originalText = the sentence text (same text appears in draft, just in wrong position)
5. Each target's idealRevision = the same sentence text (the sentence itself is fine, just misplaced)
6. Each target's suggestion = a hint about why this sentence belongs in its position (e.g. "This is the topic sentence" or "This conclusion wraps up the ideas")
7. Do NOT include alternatives for reorganize`;

  const standardRules = `
Rules:
1. Write a draft passage with INTENTIONAL weaknesses matching the revision skill
2. Each target's originalText must be an EXACT substring of the draft
3. For word-choice skill: include 3-4 alternatives per target
4. Suggestions should guide without giving away the answer
5. idealRevision shows the model answer`;

  const prompt = `Create a revision workshop activity about: "${topic}".
${intent ? `\nSPECIFIC FOCUS: The broad lesson is "${topic}", but THIS activity must specifically target: "${intent}". Shape the content (sentences, paragraphs, prompts, examples, questions) to serve that focus. Never name or reveal the answer in this focus text.\n` : ''}
GRADE: ${gradeLevelKey}. SKILL: ${selectedSkill}.
${!evalConstraint ? (gradeNotes[gradeLevelKey] || gradeNotes['4']) : ''}

${challengeTypeSection}

${selectedSkill === 'reorganize' ? reorganizeRules : standardRules}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-flash-lite-latest',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: activeSchema,
        systemInstruction: 'You are an expert K-6 writing instructor specializing in revision and editing skills. You create drafts with clear, targeted weaknesses that students can identify and improve. Your suggestions guide students without giving away the answer. Drafts sound like authentic student writing at the target grade level.',
      }
    });
    const text = response.text;
    if (!text) throw new Error("No data returned from Gemini API");
    const result = JSON.parse(text) as RevisionWorkshopData;

    // Merge with any config overrides (excluding targetEvalMode AND difficulty —
    // difficulty is the tier signal, consumed above; the raw string must never
    // leak into component data. The component reads only the typed supportTier.)
    const { targetEvalMode: _unused, difficulty: _difficulty, ...configRest } = config ?? {};
    void _unused;
    void _difficulty;
    const merged: RevisionWorkshopData = { ...result, ...configRest };

    // ── Stamp the tier IN CODE, post-parse, AFTER the config spread so the
    //    stamp survives any raw manifest override (the spread runs last).
    //    Gated ONLY on supportTier being non-null — absent ⇒ no field stamped
    //    ⇒ byte-identical legacy payload. ──
    if (supportTier) {
      merged.supportTier = supportTier;
      console.log(`[RevisionWorkshop] Support tier "${supportTier}" stamped (skill=${merged.revisionSkill}, targets=${merged.targets?.length ?? 0}).`);
    }
    return merged;
  } catch (error) {
    console.error("Error generating revision workshop:", error);
    throw error;
  }
};
