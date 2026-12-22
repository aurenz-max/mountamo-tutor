
import { Type, Schema, ThinkingLevel } from "./aiProvider/aiTypes";
import {
  ItemDetailData,
  ComponentDefinition
} from "../types";

import { generateIntroBriefing as generateIntroBriefingWithSubject } from "./curator-brief/gemini-curator-brief";
import { currentDataScope, itemCarriesLearner, withDataScope } from './aiProvider/dataScope';
import type { StudentPersona } from "./studentContext/types";
import { normalizeObjectiveGrade } from "./generation/resolveGenerationContext";

// Foundational Concept Teaching
import { ai } from "./geminiClient";

// Content Registry (Phase 1 Refactor)
import { getGenerator } from "./registry/contentRegistry";
import { getComponentById } from "./manifest/catalog";
import { assembleExhibitFromContent, type GeneratedContent } from "./exhibitAssembly";
// Import all generators for side-effect registration
import "./registry/generators";

// --- HELPER FUNCTIONS ---

/**
 * Convert grade level to descriptive educational context for prompts
 */
/**
 * Normalize grade level strings from Gemini (which may be title case like
 * 'Undergraduate' or 'High School') to the canonical lowercase-kebab keys
 * used internally (e.g. 'undergraduate', 'high-school').
 */
export const normalizeGradeLevel = (gradeLevel: string): string => {
  const normalized = gradeLevel.toLowerCase().replace(/\s+/g, '-');
  const VALID_GRADES = new Set([
    'toddler', 'preschool', 'kindergarten', 'elementary',
    'middle-school', 'high-school', 'undergraduate', 'graduate', 'phd'
  ]);
  if (VALID_GRADES.has(normalized)) return normalized;

  // Numeric curriculum grades are parsed by the same canonical parser that
  // produces GenerationContext.grade. This function only collapses that
  // canonical value into the existing prompt-band enum.
  const objectiveGrade = normalizeObjectiveGrade(gradeLevel);
  if (objectiveGrade === 'K') return 'kindergarten';
  if (objectiveGrade) {
    const grade = Number(objectiveGrade);
    if (grade <= 5) return 'elementary';
    if (grade <= 8) return 'middle-school';
    return 'high-school';
  }

  return 'elementary';
};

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

// --- MAIN EXHIBIT SCHEMA ---


const detailSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    realWorldApplication: { type: Type.STRING },
    funFact: { type: Type.STRING },
    visualPrompt: { type: Type.STRING }
  },
  required: ["title", "description", "realWorldApplication", "funFact", "visualPrompt"]
};



export const generateItemDetail = async (contextTopic: string, item: string): Promise<ItemDetailData> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: `Context: Educational exhibit about "${contextTopic}".
      Task: Provide a deep-dive analysis for the specific item: "${item}".`,
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.HIGH,
        },
        responseMimeType: "application/json",
        responseSchema: detailSchema,
      }
    });
    if (!response.text) throw new Error("No text returned");

    let jsonStr = response.text.trim();
    const match = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (match) jsonStr = match[1].trim();
    
    return JSON.parse(jsonStr) as ItemDetailData;
  } catch (error) {
    console.error("Detail gen error:", error);
    throw error;
  }
}

export const generateConceptImage = async (prompt: string, aspectRatio?: string): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite-image",
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        responseModalities: ['image', 'text'],
        ...(aspectRatio ? { imageConfig: { aspectRatio } } : {}),
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
            return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
    }
    return null;
  } catch (error) {
    console.error("Image gen error:", error);
    return null;
  }
};


// ============================================================================
// STEP 2: MANIFEST-BASED CONTENT GENERATORS
// ============================================================================

/**
 * Generate content for a single manifest item based on its component type
 *
 * Uses the ContentRegistry pattern - all generators are registered via side-effect imports.
 * See registry/generators/ for the 52 registered generators:
 * - coreGenerators.ts (21): curator-brief, concept-cards, knowledge-check, etc.
 * - mathGenerators.ts (23): bar-model, number-line, fraction-bar, etc.
 * - engineeringGenerators.ts (4): lever-lab, pulley, ramp, wheel-axle
 * - mediaGenerators.ts (3): media-player, flashcard-deck, image-comparison
 * - foundationGenerators.ts (1): foundation-explorer
 */
/** The item with the fit gate's reasons appended to its intent, for the one redraw. */
function withRedrawNotes(item: any, notes: string[]): any {
  const suffix = `\n\nA previous attempt was rejected. Fix this:\n${notes.map((n) => `- ${n}`).join('\n')}`;
  const intent = `${item.config?.intent ?? item.intent ?? ''}${suffix}`;
  return { ...item, intent, config: { ...(item.config ?? {}), intent } };
}

export const generateComponentContent = async (
  item: any, // ManifestItem
  topic: string,
  gradeLevel: string
): Promise<any> => {
  const normalizedGrade = normalizeGradeLevel(gradeLevel);
  const gradeLevelContext = getGradeLevelContext(normalizedGrade);

  console.log(`🔧 [generateComponentContent] Processing: ${item.componentId} (${item.instanceId})`);

  const generator = getGenerator(item.componentId);
  if (generator) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`  📦 [Registry] Using registered generator for '${item.componentId}'`);
    }
    // Catalog-declared observation consumers. The catalog says which primitives
    // take server-delivered learning observations and when; this service names none.
    const entry = getComponentById(item.componentId);
    const consumer = entry?.learningObservations;
    // `notes` (fit gate redraw): why the previous attempt missed the objective,
    // appended to the intent every context-native generator already reads.
    // Learner notes come only from the verified launch packet; a client-sent `learnerNotes` is dropped.
    const { withLearnerNotes } = await import('./attemptNotes/withLearnerNotes');
    const pinnedMode = typeof item.config?.targetEvalMode === 'string' ? item.config.targetEvalMode : undefined;
    // The notes are about the child, whatever the rest of the lesson carries.
    const noted = await withDataScope('learner', () => withLearnerNotes(item, topic, { name: item.componentId, does: entry?.description,
      mode: entry?.evalModes?.find((m: { evalMode: string; label: string }) => m.evalMode === pinnedMode)?.label ?? pinnedMode }));
    const { withNoteFocus } = await import('./attemptNotes/focus');
    const { checkLearnerNotes, cleanLearnerNotes, scrubLearnerNotes } = await import('./attemptNotes/notes');
    const { appendLearnerNotesLedger } = await import('./fitGate/fitLedger');
    const focus = cleanLearnerNotes(noted.config?.learnerNotes);
    // Code check after generation: are the items the picks named in the content? Named and absent earns one
    // redraw that says so; the outcome goes to the learner-notes ledger either way.
    const run = async (notes: string[]): Promise<any> => {
      const first = await draw(notes);
      if (!focus.length || !first) return first;
      let out = first;
      let check = checkLearnerNotes(focus, first?.data ?? first);
      const redrawn = check.outcome === 'absent';
      if (redrawn) {
        const again = await draw([...notes, `The activity must include these exact items among what the child works on: ${check.named.join(', ')}.`]);
        const recheck = again ? checkLearnerNotes(focus, again?.data ?? again) : check;
        if (again && recheck.present.length > check.present.length) { out = again; check = recheck; }
      }
      appendLearnerNotesLedger({ componentId: item.componentId, evalMode: pinnedMode, subskillId: item.config?.subskillId,
        picked: focus.length, named: check.named, present: check.present, outcome: check.outcome, redrawn });
      return out;
    };
    const scope = focus.length || itemCarriesLearner(item) ? 'learner' : currentDataScope();
    const draw = (notes: string[]) => withDataScope(scope, () => withNoteFocus(focus, async () => {
      const it = notes.length ? withRedrawNotes(noted, notes) : noted;
      // The notes are prompt input only: nothing a generator copied from them may reach the client.
      const clean = (out: any) => (focus.length ? scrubLearnerNotes(out) : out);
      if (consumer) {
        const { generateWithLearningObservations } = await import('./generation/learningObservationServer');
        return clean(await generateWithLearningObservations({ ...it, topic }, consumer,
          async config => await generator({ ...it, config }, topic, gradeLevelContext, normalizedGrade) as any));
      }
      return clean(await generator(it, topic, gradeLevelContext, normalizedGrade));
    }));

    // Graded content is checked against its objective before it ships (fitGate/).
    // Ungraded teaching surfaces have no tasks to check.
    // Off under vitest (no network, no ledger writes) unless a test turns it on.
    const gateOff = process.env.LUMINA_FIT_GATE === 'off' || (process.env.VITEST && process.env.LUMINA_FIT_GATE !== 'on');
    if (gateOff || entry?.supportsEvaluation === false || entry?.teachingWorkspace?.ungraded) {
      return await run([]);
    }
    const config = (item.config ?? {}) as Record<string, unknown>;
    const objective = String(config.objectiveText || config.intent || item.intent || topic || '').trim();
    if (!objective) return await run([]);
    const canonicalGrade = normalizeObjectiveGrade(config.objectiveGrade) ?? normalizeObjectiveGrade(gradeLevel);
    const { generateWithFitGate } = await import('./fitGate/fitGate');
    const { hasEmptyTaskList } = await import('./fitGate/activityView');
    const { result, verdict } = await generateWithFitGate({
      componentId: item.componentId,
      evalMode: (config.targetEvalMode as string | undefined) ?? undefined,
      objective,
      grade: canonicalGrade === 'K' ? 'Kindergarten' : canonicalGrade ? `Grade ${canonicalGrade}` : normalizedGrade,
      canonicalGrade,
      gradeLevel: normalizedGrade,
      subskillId: (config.objectiveId as string | undefined) ?? undefined,
      source: (config.fitSource as string | undefined) ?? undefined,
    }, run);
    // An activity with no tasks after the redraw (a generator that refused to
    // invent content) is left out of the lesson instead of shipping an empty
    // card: the exhibit skips it and the practice hydrator falls back to a
    // standard problem, the same as a generator that returned nothing.
    if (result && hasEmptyTaskList(result)) {
      console.warn(`[FitGate] ${item.componentId} has no tasks after the redraw for "${objective.slice(0, 60)}" — left out of the lesson`);
      return null;
    }
    // The verdict rides beside the payload (never inside `data`), so a caller
    // can substitute an activity that still misses after the redraw.
    if (verdict && result && typeof result === 'object') (result as Record<string, unknown>).fitGate = verdict;
    return result;
  }

  console.warn(`Unknown component type: ${item.componentId}`);
  return null;
};


/**
 * Build Complete Exhibit from Pre-Generated Manifest and Curator Brief
 * This function is used in the curator-brief-first architecture where:
 * 1. Curator brief is generated first (with learning objectives)
 * 2. Learning objectives guide manifest generation
 * 3. This function builds the exhibit from the manifest (skipping curator brief generation)
 */
export const buildCompleteExhibitFromManifest = async (
  manifest: any,
  curatorBrief: any,
  onComponentComplete?: (instanceId: string, componentId: string, index: number, total: number) => void
): Promise<any> => {
  console.log('🎯 Building exhibit from pre-generated manifest and curator brief');
  console.log(`📋 Manifest has ${manifest.layout.length} components`);

  // PHASE 1: Filter out curator-brief from manifest since we already have it
  const componentsToGenerate = manifest.layout.filter(
    (item: any) => item.componentId !== 'curator-brief'
  );
  console.log(`🎨 Generating ${componentsToGenerate.length} components (excluding curator-brief)...`);

  // PHASE 2: Generate Content for All Components in Parallel (except curator-brief)
  // Use indexed map to preserve order correlation with manifest.layout
  const contentPromises = componentsToGenerate.map(async (item: any, index: number) => {
    try {
      console.log(`  ⚙️ [${index + 1}/${componentsToGenerate.length}] Generating: ${item.componentId} (${item.instanceId})`);
      const content = await generateComponentContent(item, manifest.topic, manifest.gradeLevel);
      console.log(`  ✅ [${index + 1}/${componentsToGenerate.length}] Completed: ${item.componentId}`);
      onComponentComplete?.(item.instanceId, item.componentId, index + 1, componentsToGenerate.length);
      // Return with original index to maintain order
      return { ...content, _originalIndex: index };
    } catch (error) {
      console.error(`  ❌ Failed to generate ${item.componentId}:`, error);
      return { _originalIndex: index, _failed: true }; // Keep index even for failures
    }
  });

  const components = await Promise.all(contentPromises);
  const validComponents = components.filter(c => !c._failed);
  console.log(`✅ Generated ${validComponents.length}/${componentsToGenerate.length} components successfully`);

  // PHASE 3: Assemble into Complete Exhibit Structure — shared with the
  // Lesson Bench replay (service/exhibitAssembly.ts), so a replayed package
  // renders through exactly this code path.
  console.log('🏗️ Phase 3: Assembling exhibit...');
  const contentMap = new Map<string, GeneratedContent>();
  for (const component of validComponents) {
    if (component && component.instanceId) {
      contentMap.set(component.instanceId, { instanceId: component.instanceId, data: component.data });
    }
  }
  const exhibit = assembleExhibitFromContent(manifest, curatorBrief, contentMap);
  console.log('🎉 Exhibit assembly complete from manifest!');
  return exhibit;
};

/**
 * Wrapper for generateIntroBriefing that auto-infers subject from topic
 * This allows simpler API calls that don't require explicit subject specification
 */
export const generateIntroBriefing = async (
  topic: string,
  gradeLevel: string,
  persona?: StudentPersona | null,
  sessionHandoff?: string | null,
  /** Curriculum-launched objectives: the brief uses them verbatim and writes their evidence. */
  objectives?: Array<{ id: string; text: string; verb: string }>,
): Promise<any> => {
  // Auto-infer subject as "General" - the curator brief will adapt to the topic
  return generateIntroBriefingWithSubject(
    topic, 'General', gradeLevel, undefined, persona, undefined, sessionHandoff, objectives
  );
};

// Re-export hint generator from problems service
export { generateProblemHint } from './problems/hint-generator';
