/**
 * Direct Instruction Generators — self-registering module for the DI primitive
 * family (live-judged spoken call-response over Live voice).
 *
 * Import this file for side-effects to register the generators.
 * Usage: import './registry/generators/diGenerators';
 */

import { registerContextGenerator } from '../contentRegistry';
import { generateDiLetterSounds } from '../../direct-instruction/generate-di-letter-sounds';
import { generateDiWordReading } from '../../direct-instruction/generate-di-word-reading';
import { generateDiMathFacts } from '../../direct-instruction/generate-di-math-facts';
import { generateDiShapes } from '../../direct-instruction/generate-di-shapes';
import { generateDiSentenceReading } from '../../direct-instruction/generate-di-sentence-reading';
import { generateDiSpokenPractice } from '../../direct-instruction/generate-di-spoken-practice';
import { generateDiDiceRoll } from '../../direct-instruction/generate-di-dice-roll';
import { generateDiWorkedProcedure } from '../../direct-instruction/generate-di-worked-procedure';
import { generateDiDeduction } from '../../direct-instruction/generate-di-deduction';
import { generateDiWordProblemSetup } from '../../direct-instruction/generate-di-word-problem-setup';

// di-letter-sounds — continuous letter sounds, menu-scoped to the objective.
registerContextGenerator('di-letter-sounds', async (ctx) => ({
  type: 'di-letter-sounds',
  instanceId: ctx.instanceId,
  data: await generateDiLetterSounds(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective?.text,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
    difficulty: ctx.supportTier ?? (ctx.raw.difficulty as string | undefined),
  }),
}));

// di-word-reading — printed CVC + sight words, menu-scoped to the objective.
registerContextGenerator('di-word-reading', async (ctx) => ({
  type: 'di-word-reading',
  instanceId: ctx.instanceId,
  data: await generateDiWordReading(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective?.text,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
    difficulty: ctx.supportTier ?? (ctx.raw.difficulty as string | undefined),
    grade: ctx.grade,
    remediationFocus: ctx.remediationFocus ?? (ctx.raw.remediationFocus as string | undefined),
  }),
}));

// di-math-facts — printed addition/subtraction facts + the next-number step,
// pool-scoped to the objective (skill chosen by the L1 eval-mode resolution).
registerContextGenerator('di-math-facts', async (ctx) => ({
  type: 'di-math-facts',
  instanceId: ctx.instanceId,
  data: await generateDiMathFacts(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective?.text,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
    difficulty: ctx.supportTier ?? (ctx.raw.difficulty as string | undefined),
  }),
}));

// di-shapes — drawn 2D shapes, menu-scoped to the objective (named shapes win,
// then the model's hint filtered to the grade menu, then the K.G.2 core five).
registerContextGenerator('di-shapes', async (ctx) => ({
  type: 'di-shapes',
  instanceId: ctx.instanceId,
  data: await generateDiShapes(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective.text,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
    difficulty: ctx.supportTier ?? (ctx.raw.difficulty as string | undefined),
  }),
}));

// di-sentence-reading — printed short sentences (3-8 words), menu-scoped to the
// objective's phonics pattern / sight-word focus and the grade word ceiling.
registerContextGenerator('di-sentence-reading', async (ctx) => ({
  type: 'di-sentence-reading',
  instanceId: ctx.instanceId,
  data: await generateDiSentenceReading(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective?.text,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
    difficulty: ctx.supportTier ?? (ctx.raw.difficulty as string | undefined),
    grade: ctx.grade,
    remediationFocus: ctx.remediationFocus ?? (ctx.raw.remediationFocus as string | undefined),
  }),
}));

// di-spoken-practice — the content-generic pack: the model writes the items AND
// their per-skill judging clauses, code holds the gates (benched response
// class, answer-leak scan, code-computed counting answers).
registerContextGenerator('di-spoken-practice', async (ctx) => ({
  type: 'di-spoken-practice',
  instanceId: ctx.instanceId,
  data: await generateDiSpokenPractice(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective?.text,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
  }),
}));

// di-dice-roll -- code-owned six-sided die values and spoken answers; the model
// writes only answer-free session chrome.
registerContextGenerator('di-dice-roll', async (ctx) => ({
  type: 'di-dice-roll',
  instanceId: ctx.instanceId,
  data: await generateDiDiceRoll(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective?.text,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
    difficulty: ctx.supportTier ?? (ctx.raw.difficulty as string | undefined),
  }),
}));

// di-worked-procedure -- talk-through subtraction, the first "DI for Older
// Learners" pack. The step chain is planned in code; the model writes only the
// answer-free wrapper and a number-range hint. The canonical grade rides
// explicitly (the generator never parses grade out of the prose context).
registerContextGenerator('di-worked-procedure', async (ctx) => ({
  type: 'di-worked-procedure',
  instanceId: ctx.instanceId,
  data: await generateDiWorkedProcedure(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective?.text,
    grade: ctx.grade ?? ctx.gradeLevel,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
    supportTier: ctx.supportTier,
  }),
}));

// di-deduction -- a rule and a case, the second "DI for Older Learners" pack.
// The model emits the scope (a category, a property, entity lists); code builds
// every case, ask and answer, and a separate review call gates truth.
registerContextGenerator('di-deduction', async (ctx) => ({
  type: 'di-deduction',
  instanceId: ctx.instanceId,
  data: await generateDiDeduction(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective?.text,
    grade: ctx.grade ?? ctx.gradeLevel,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
    supportTier: ctx.supportTier,
  }),
}));

// di-word-problem-setup -- name the problem, build the family, the third "DI
// for Older Learners" pack and the family's first hands+voice math pack. Code
// owns every story, number, family and answer; the model supplies only the
// themes (names, a noun, a verb pair) and the answer-free wrapper.
registerContextGenerator('di-word-problem-setup', async (ctx) => ({
  type: 'di-word-problem-setup',
  instanceId: ctx.instanceId,
  data: await generateDiWordProblemSetup(ctx.topic, ctx.gradeContext, {
    ...ctx.raw,
    intent: ctx.intent,
    objectiveText: ctx.objective?.text,
    grade: ctx.grade ?? ctx.gradeLevel,
    targetEvalMode: ctx.targetEvalMode ?? (ctx.raw.targetEvalMode as string | undefined),
    supportTier: ctx.supportTier,
  }),
}));
