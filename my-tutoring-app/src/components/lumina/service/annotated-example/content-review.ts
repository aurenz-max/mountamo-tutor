import { Type, ThinkingLevel } from '../aiProvider/aiTypes';
import { ai } from '../aiClient';
import { chemSummary } from '../../primitives/annotated-example/chemFigure';
import type { GeneratedStep, StepGeneratorContext } from './generators/_shared';

/** Semantic checks use the same thinking model as the solver/judge, not the
 * lightweight renderer. A review is supporting evidence, not a math oracle. */
export async function reviewStepContent(ctx: StepGeneratorContext, candidate: GeneratedStep): Promise<string[]> {
  const response = await ai.models.generateContent({
    model: 'smart',
    contents: `Check this worked-example step independently against the problem and solved grounding.
Problem: ${ctx.problemStatement}
Reader: ${ctx.gradeContext}
Intended move: ${ctx.pedagogicalGoal}
Grounding: ${ctx.groundingProse}
Constraints: ${ctx.authoringGuidance || 'none'}
Candidate: ${JSON.stringify(candidate)}${candidate.content.type === 'chemistry' ? `
Code facts: ${chemSummary(candidate.content.figure)}` : ''}
Return only concrete errors in issues; an empty array means valid.
The student WATCHES this example. The page hides a step until the student has predicted it where a prediction is wanted, so a step is supposed to show its move and its answer. Never flag a step for giving the answer away, for naming or ordering things the student could have worked out, or for not asking the student to do something, even when the constraints describe a task for students.
For EVERY table, check EVERY cell's meaning against its column header, source quantities, units, and row labels. Recompute arithmetic, sums, running totals, comparisons, signs, and substitutions independently. An added amount is not a cumulative amount. Check that all requested rows/groups are covered. Do not demand a running total for a comparison, sign chart, or other valid table.
For diagrams, structured visual is the actual figure: check bounds, jump start/direction/end, group counts, shaded fraction parts, and geometry against the source. Text/alt text cannot excuse an incorrect figure. The code derives dot counts and number-line landing positions from that data. Every group automatically receives its group-number label; scales and fractions also generate their own numeric labels. The legacy labels array may be empty because it is not needed for these structured visuals. Do not demand an image URL or a total label.
For geometry, code has already checked every numeric label against the coordinates, and the figure is drawn to scale from them. Check that the figure is the problem's shape with the problem's givens, that the labeled lengths are enough to find every number the grounding uses (an unlabeled side the work needs is an error unless the work derives it from labeled sides), and that no value found in a later move is labeled yet. Do not demand labels on every side.
For chemistry, code computed every count from the element and charge (protons, neutrons, electrons, shells, lone pairs) and has checked that each Lewis atom has a full outer shell; the Code facts line lists those numbers and they are correct. Check that the drawn species and bonds are the ones this move needs, that the caption and annotations agree with the Code facts, and that the figure does not show a value a later move finds (e.g. drawing the ions before the move that transfers the electron).
Check annotations and the result agree with the content. Do not flag harmless paraphrases, equivalent math, or style. Do not invent errors. Explain each concrete error sufficiently to regenerate this same move.`,
    config: {
      ...(ctx.reviewTimeoutMs ? { abortSignal: AbortSignal.timeout(ctx.reviewTimeoutMs) } : {}),
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: { type: Type.OBJECT, properties: { issues: { type: Type.ARRAY, items: { type: Type.STRING } } }, required: ['issues'] },
    },
  });
  const parsed = JSON.parse(response.text || '{}');
  if (!Array.isArray(parsed.issues) || !parsed.issues.every((s: unknown) => typeof s === 'string')) throw new Error('Malformed content review');
  return parsed.issues.filter((s: string) => s.trim());
}

export async function generateVerifiedStep(
  ctx: StepGeneratorContext,
  generate: (ctx: StepGeneratorContext) => Promise<GeneratedStep>,
  opts: { keepOnReviewTimeout?: boolean } = {},
): Promise<GeneratedStep> {
  const rejections: string[][] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    let issues: string[];
    let candidate: GeneratedStep | undefined;
    try {
      candidate = await generate({ ...ctx, repairFeedback: rejections.flat().join('\n') });
      issues = await reviewStepContent(ctx, candidate);
      if (!issues.length) return { ...candidate, generationReview: { attempts: attempt + 1, rejections } };
    } catch (error) {
      // A timed-out review is not a rejection to repair; fail now so the caller can choose.
      if (ctx.reviewTimeoutMs && error instanceof Error && /abort|timeout/i.test(`${error.name} ${error.message}`)) {
        // A step whose content code has already validated (geometry labels against
        // coordinates) keeps that candidate; the review was the extra check.
        if (opts.keepOnReviewTimeout && candidate) return { ...candidate, generationReview: { attempts: attempt + 1, rejections: [...rejections, ['review timed out; kept the code-checked candidate']] } };
        throw new Error(`Worked step review exceeded ${ctx.reviewTimeoutMs} ms`);
      }
      issues = [error instanceof Error ? error.message : String(error)];
    }
    rejections.push(issues);
    console.warn('[AnnotatedExample] Step rejected', { attempt: attempt + 1, issues });
  }
  // Never silently omit a required move or publish an unreviewed table/figure.
  throw new Error(`Worked step failed both validation attempts: ${rejections.flat().join('; ')}`);
}
