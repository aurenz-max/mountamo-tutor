/**
 * Core Generators - Self-registering module for core/narrative primitives
 *
 * This module registers all core content generators (curator-brief, concept-card-grid,
 * feature-exhibit, comparison-panel, etc.) with the ContentRegistry.
 *
 * Each generator imports from its DEDICATED service file, NOT from lessonService.ts.
 * This is the key design pattern for reducing context window requirements.
 *
 * Import this file for side-effects to register the generators.
 *
 * Usage: import './registry/generators/coreGenerators';
 */

import { generatePictureCard } from '../../picture-card/generate-picture-card';
import { registerContextGenerator } from '../contentRegistry';
import type { ComponentId } from '../../../types';

// ============================================================================
// Core Narrative Component Imports (from dedicated service files)
// ============================================================================
import { generateIntroBriefing } from '../../curator-brief/generate-curator-brief';
import { generateConceptCards } from '../../concept-cards/generate-concept-cards';
import { generateFeatureExhibit } from '../../feature-exhibit/generate-feature-exhibit';
import { generateComparisonPanel } from '../../comparison-panel/generate-comparison-panel';
import { generateGenerativeTable } from '../../generative-table/generate-generative-table';
import { DRAWER_GENERATORS } from '../../drawers';


// ============================================================================
// Interactive Component Imports (from dedicated service files)
// ============================================================================
import { generateScaleSpectrum } from '../../scale-spectrum/generate-scale-spectrum';
import { generateWorkedExample } from '../../annotated-example/generate-worked-example';
import { generateGraphBoard } from '../../graph-board/generate-graph-board';
import { generateFormulaCard } from '../../formula-card/generate-formula-card';

// ============================================================================
// Media/Visual Component Imports (from dedicated service files)
// NOTE: flashcard-deck, image-comparison, media-player are in mediaGenerators.ts
// ============================================================================
import { generateImagePanel } from '../../image-panel/generate-image-panel';

// ============================================================================
// Learning Tool Imports (from dedicated service files)
// ============================================================================
import { generateTakeHomeActivity } from '../../take-home-activity/generate-take-home-activity';
import { generateInteractivePassage } from '../../interactive-passage/generate-interactive-passage';
import { generateWordBuilder } from '../../word-builder/generate-word-builder';

// ============================================================================
// Specialized Visual/Interactive Component Imports (from dedicated service files)
// ============================================================================
import { generateMathVisual } from '../../math-visual/generate-math-visual';
import { generateSentenceAnalyzer } from '../../sentence-analyzer/generate-sentence-analyzer';

// ============================================================================
// Assessment Component Imports (from dedicated service files)
// ============================================================================
import { generateKnowledgeCheck, type BloomsTier } from '../../knowledge-check/generate-knowledge-check';
import { generateFastFact } from '../../core/generate-fast-fact';
import { generateFactFile } from '../../core/generate-fact-file';
import { generateHowItWorks } from '../../core/generate-how-it-works';
import { generateTimelineExplorer } from '../../core/generate-timeline-explorer';
import { generateVocabularyExplorer } from '../../core/generate-vocabulary-explorer';
import { generateDigitalSkillsSim } from '../../core/generate-digital-skills-sim';
import { generateDeepDiveEntry } from '../../core/deep-dive-agent/generate-deep-dive';
import { generateWonderWalk } from '../../core/wonder-walk/agent-wonder-walk';
import { generatePracticeStudio } from '../../core/practice-studio/agent-practice-studio';
import { generateAgentCanvas } from '../../core/agent-canvas/agent-canvas';
import { generatePassageStudio } from '../../core/generate-passage-studio';


// ============================================================================
// Helper Types and Functions
// ============================================================================

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyConfig = Record<string, any>;

/**
 * Extract subject from topic keywords
 */
const inferSubject = (topic: string): string => {
  const topicLower = topic.toLowerCase();
  if (topicLower.includes('math') || topicLower.includes('fraction') || topicLower.includes('algebra') ||
      topicLower.includes('geometry') || topicLower.includes('number') || topicLower.includes('counting')) {
    return 'Mathematics';
  } else if (topicLower.includes('science') || topicLower.includes('biology') || topicLower.includes('chemistry') ||
             topicLower.includes('physics') || topicLower.includes('plant') || topicLower.includes('animal')) {
    return 'Science';
  } else if (topicLower.includes('reading') || topicLower.includes('writing') || topicLower.includes('grammar') ||
             topicLower.includes('sentence') || topicLower.includes('vocabulary') || topicLower.includes('language')) {
    return 'Language Arts';
  } else if (topicLower.includes('history') || topicLower.includes('historical') || topicLower.includes('ancient') ||
             topicLower.includes('civilization') || topicLower.includes('revolution') || topicLower.includes('war')) {
    return 'History';
  } else if (topicLower.includes('geography') || topicLower.includes('map') || topicLower.includes('continent') ||
             topicLower.includes('country') || topicLower.includes('climate')) {
    return 'Geography';
  }
  return 'General';
};

/**
 * Extract grade level from context string
 */
const inferGradeLevel = (gradeContext: string): string => {
  if (gradeContext.includes('toddler')) return 'Toddler';
  if (gradeContext.includes('preschool')) return 'Preschool';
  if (gradeContext.includes('kindergarten')) return 'Kindergarten';
  if (gradeContext.includes('elementary') || gradeContext.includes('grades 1-5')) return 'Elementary';
  if (gradeContext.includes('middle') || gradeContext.includes('grades 6-8')) return 'Middle School';
  if (gradeContext.includes('high') || gradeContext.includes('grades 9-12')) return 'High School';
  if (gradeContext.includes('undergraduate')) return 'Undergraduate';
  if (gradeContext.includes('graduate')) return 'Graduate';
  if (gradeContext.includes('phd')) return 'PhD';
  return 'Elementary';
};

// ============================================================================
// Core Narrative Components Registration
// ============================================================================

// Curator Brief (intro/hook)
registerContextGenerator('curator-brief', async (ctx) => {
  const subject = inferSubject(ctx.topic);
  const gradeLevel = inferGradeLevel(ctx.gradeContext);
  const data = await generateIntroBriefing(
    ctx.topic,
    subject,
    gradeLevel,
    undefined,
    undefined,
    ctx.intent,
  );
  return {
    type: 'curator-brief',
    instanceId: ctx.instanceId,
    data
  };
});

// Concept Card Grid (3-card layout) — context-native (reader-fit 9b: stamps
// gradeLevel + a flat cardEmoji per card so the component band-gates to the
// pre-reader emoji-face + read-aloud-on-flip at K)
registerContextGenerator('concept-card-grid', async (ctx) => {
  const data = await generateConceptCards(ctx);
  return {
    type: 'concept-card-grid',
    instanceId: ctx.instanceId,
    data
  };
});

// Feature Exhibit (deep dive editorial)
registerContextGenerator('feature-exhibit', async (ctx) => {
  const data = await generateFeatureExhibit(ctx.topic, ctx.gradeContext, {
    intent: ctx.intent,
    objectiveText: ctx.objective.text,
    objectiveVerb: ctx.objective.verb
  });
  return {
    type: 'feature-exhibit',
    instanceId: ctx.instanceId,
    data
  };
});

// Comparison Panel (A vs B) — context-native (reader-fit 9c: stamps gradeLevel
// so the component band-gates to the pre-reader picture true/false gate at K)
registerContextGenerator('comparison-panel', async (ctx) => {
  const data = await generateComparisonPanel(ctx);
  return {
    type: 'comparison-panel',
    instanceId: ctx.instanceId,
    data
  };
});

// Generative Table (structured data)
registerContextGenerator('generative-table', async (ctx) => {
  const data = await generateGenerativeTable(ctx.topic, ctx.gradeContext, {
    intent: ctx.intent
  });
  return {
    type: 'generative-table',
    instanceId: ctx.instanceId,
    data
  };
});


// ============================================================================
// Interactive Components Registration
// ============================================================================

// Graph Board (interactive polynomial graphing)
registerContextGenerator('graph-board', async (ctx) => {
  const data = await generateGraphBoard(ctx.topic, {
    title: ctx.title,
    intent: ctx.intent
  });
  return {
    type: 'graph-board',
    instanceId: ctx.instanceId,
    data
  };
});

// Scale Spectrum (nuanced judgments)
registerContextGenerator('scale-spectrum', async (ctx) => {
  const data = await generateScaleSpectrum(ctx.topic, ctx.gradeContext, {
    intent: ctx.intent
  });
  return {
    type: 'scale-spectrum',
    instanceId: ctx.instanceId,
    data
  };
});

// Annotated Example (worked examples with annotations). Watch-only —
// practice on a sibling problem is handled by the standalone
// `practice-problem` primitive.
registerContextGenerator('annotated-example', async (ctx) => {
  const data = await generateWorkedExample({
    topic: ctx.topic,
    gradeContext: ctx.gradeContext,
    intent: ctx.intent,
    canonicalGrade: ctx.grade,
  });
  return {
    type: 'annotated-example',
    instanceId: ctx.instanceId,
    data
  };
});

// Drawers: ungraded displays checked in code (drawerSpecs.ts and siblings)
for (const [id, generate] of Object.entries(DRAWER_GENERATORS)) {
  registerContextGenerator(id as ComponentId, async (ctx) => ({
    type: id as ComponentId, instanceId: ctx.instanceId,
    data: await generate({ topic: ctx.topic, gradeContext: ctx.gradeContext, intent: ctx.intent, title: ctx.title }),
  }));
}

// Formula Card (LaTeX/Math display)
registerContextGenerator('formula-card', async (ctx) => {
  const data = await generateFormulaCard(ctx.topic, ctx.gradeContext, {
    intent: ctx.intent
  });
  return {
    type: 'formula-card',
    instanceId: ctx.instanceId,
    data
  };
});

// ============================================================================
// Media/Visual Components Registration
// ============================================================================

// Image Panel (AI-generated images)
registerContextGenerator('image-panel', async (ctx) => {
  const data = await generateImagePanel(ctx.topic, ctx.gradeContext, {
    intent: ctx.intent,
    interactionMode: 'identify' // Always enable annotation mode with evaluation
  });
  return {
    type: 'image-panel',
    instanceId: ctx.instanceId,
    data
  };
});

// NOTE: flashcard-deck, image-comparison, and media-player are registered in mediaGenerators.ts

// ============================================================================
// Learning Tool Components Registration
// ============================================================================

// Take Home Activity (hands-on activities)
registerContextGenerator('take-home-activity', async (ctx) => {
  const data = await generateTakeHomeActivity(ctx.topic, ctx.gradeContext, {
    intent: ctx.intent
  });
  return {
    type: 'take-home-activity',
    instanceId: ctx.instanceId,
    data
  };
});

// Interactive Passage (reading comprehension)
registerContextGenerator('interactive-passage', async (ctx) => {
  const data = await generateInteractivePassage(ctx.topic, ctx.gradeContext, {
    intent: ctx.intent
  });
  return {
    type: 'interactive-passage',
    instanceId: ctx.instanceId,
    data
  };
});

// Word Builder (vocabulary & morphology)
registerContextGenerator('word-builder', async (ctx) => {
  const data = await generateWordBuilder(ctx.topic, ctx.gradeContext, {
    ...(ctx.raw as AnyConfig),
    intent: ctx.intent,
    grade: ctx.grade,
  });
  return {
    type: 'word-builder',
    instanceId: ctx.instanceId,
    data
  };
});

// ============================================================================
// Specialized Visual/Interactive Components Registration
// ============================================================================

// Math Visual (dynamic math visualization based on visual type)
registerContextGenerator('math-visual', async (ctx) => {
  const config = ctx.raw as AnyConfig;
  const data = await generateMathVisual(ctx.topic, ctx.gradeContext, {
    visualType: config.visualType,
    intent: ctx.intent,
    title: ctx.title
  });
  return {
    type: 'math-visual',
    instanceId: ctx.instanceId,
    data
  };
});

// Sentence Analyzer (grammar/sentence structure analysis)
registerContextGenerator('sentence-analyzer', async (ctx) => {
  // Context-native since 2026-08-21: the hand-threading that used to live here
  // (raw spread + intent + the canonical grade) is now read off the context
  // inside the generator, like every other registered generator.
  const data = await generateSentenceAnalyzer(ctx);
  return {
    type: 'sentence-analyzer',
    instanceId: ctx.instanceId,
    data
  };
});

// ============================================================================
// Assessment Components Registration
// ============================================================================

// Knowledge Check (multiple problem types: MC, T/F, Fill-in, Matching, Sequencing, Categorization)
// Always uses the KC orchestrator — it plans optimal problem type mix, insets,
// and difficulty progression autonomously.
registerContextGenerator('knowledge-check', async (ctx) => {
  const config = ctx.raw as AnyConfig;

  const problems = await generateKnowledgeCheck(ctx.topic, ctx.gradeLevel, {
    useOrchestrator: true,
    // Grade 1-5 share the `elementary` band. The canonical objective grade is
    // what lets KC calibrate reading load without widening the K pre-reader UI.
    preciseGrade: ctx.grade,
    count: config.count || config.problemCount || 1,
    context: config.context,
    // Fall back to this instance's manifest intent so the per-component
    // objective reaches the orchestrator + every problem prompt (ADDITIONAL CONTEXT).
    objectiveText: config.objectiveText || ctx.intent,
    bloomsTier: config.targetEvalMode as BloomsTier | undefined,
    // Lesson or Pulse tier (easy / medium / hard): an objective that is an item-space strand gets
    // its problems picked by code at this difficulty (service/itemSpace).
    difficulty: config.difficulty as string | undefined,
    // Lesson objectives with curriculum IDs (stamped by flattenManifestToLayout
    // on the final assessment) — the orchestrator tags each problem with the
    // objective it assesses so its evaluation attributes to THAT subskill.
    objectives: config.lessonObjectives as
      | Array<{ id: string; text: string; subskillId?: string; skillId?: string }>
      | undefined,
  });
  return {
    type: 'knowledge-check',
    instanceId: ctx.instanceId,
    data: {
      problems,
      problemType: 'orchestrated',
      topic: ctx.topic,
      gradeContext: ctx.gradeContext
    }
  };
});

// Fast Fact (timed fluency drill across all subjects)
registerContextGenerator('fast-fact', async (ctx) => ({
  type: 'fast-fact',
  instanceId: ctx.instanceId,
  data: await generateFastFact(ctx),
}));

// Fact File (magazine-style profile card with self-check questions)
registerContextGenerator('fact-file', async (ctx) => ({
  type: 'fact-file',
  instanceId: ctx.instanceId,
  data: await generateFactFile(ctx),
}));

// How It Works (step-by-step process breakdown with comprehension challenges)
registerContextGenerator('how-it-works', async (ctx) => ({
  type: 'how-it-works',
  instanceId: ctx.instanceId,
  data: await generateHowItWorks(ctx),
}));

// Timeline Explorer (chronological event exploration with comprehension challenges)
registerContextGenerator('timeline-explorer', async (ctx) => ({
  type: 'timeline-explorer',
  instanceId: ctx.instanceId,
  data: await generateTimelineExplorer(ctx),
}));

// Vocabulary Explorer (topic-specific vocabulary with contextual definitions and challenges)
registerContextGenerator('vocabulary-explorer', async (ctx) => ({
  type: 'vocabulary-explorer',
  instanceId: ctx.instanceId,
  data: await generateVocabularyExplorer(ctx),
}));

// Picture Card (a library drawing, a line about it, and a quick "label it"; code-only, no model call)
registerContextGenerator('picture-card', async (ctx) => ({
  type: 'picture-card',
  instanceId: ctx.instanceId,
  data: generatePictureCard(ctx),
}));

// Digital Skills Sim (click, drag, type practice for K-1)
registerContextGenerator('digital-skills-sim', async (ctx) => ({
  type: 'digital-skills-sim',
  instanceId: ctx.instanceId,
  data: await generateDigitalSkillsSim(ctx),
}));

// DeepDive (orchestrated multi-block learning experience)
registerContextGenerator('deep-dive', async (ctx) => ({
  type: 'deep-dive',
  instanceId: ctx.instanceId,
  data: await generateDeepDiveEntry(ctx),
}));

// WonderWalk (agent-authored Kindergarten picture walk)
// Agent Canvas - a program the author agent writes, plays in a browser and ships when its own playthrough passes
// (service/agent-kit/canvas/canvasAuthor.ts).
registerContextGenerator('agent-canvas', async (ctx) => ({
  type: 'agent-canvas',
  instanceId: ctx.instanceId,
  data: await generateAgentCanvas(ctx),
}));

// Practice Studio - the general agent primitive: an author assembles each item from the kit's surfaces and displays,
// looks at it as the child would, and revises it (service/agent-kit/itemLoop.ts).
registerContextGenerator('practice-studio', async (ctx) => ({
  type: 'practice-studio',
  instanceId: ctx.instanceId,
  data: await generatePracticeStudio(ctx),
}));

registerContextGenerator('wonder-walk', async (ctx) => ({
  type: 'wonder-walk',
  instanceId: ctx.instanceId,
  data: await generateWonderWalk(ctx),
}));

// PassageStudio (multi-block close-reading experience anchored to a stimulus)
registerContextGenerator('passage-studio', async (ctx) => ({
  type: 'passage-studio',
  instanceId: ctx.instanceId,
  data: await generatePassageStudio(ctx),
}));

// ============================================================================
// Migration status: 27 core components registered from dedicated service files
// Math primitives (bar-model, number-line, etc.) moved to mathGenerators.ts
// NO IMPORTS FROM lessonService.ts - all generators use dedicated files
// ============================================================================
