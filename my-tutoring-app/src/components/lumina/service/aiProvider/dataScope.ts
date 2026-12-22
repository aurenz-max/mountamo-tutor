/**
 * What an AI call may carry: `content` (nothing about a real child) or `learner` (a child's voice, answers, name, records, or
 * anything written from them). OpenAI may not receive personal data of a child under 13 until it has approved zero data
 * retention for the account, so the router (`router.ts`) picks the company by this scope.
 *
 * It fails closed: a call nobody marked is `learner`, and `learner` cannot be turned back into `content` further in.
 */
import { AsyncLocalStorage } from 'node:async_hooks';
import type { StudentGenerationContext } from '../studentContext/types';

export type DataScope = 'content' | 'learner';

const scopes = new AsyncLocalStorage<DataScope>();

export const currentDataScope = (): DataScope => scopes.getStore() ?? 'learner';

/** Run `fn` with its AI calls marked as `scope`. Inside a learner scope, `content` changes nothing. */
export function withDataScope<T>(scope: DataScope, fn: () => T): T {
  return scopes.run(scopes.getStore() === 'learner' ? 'learner' : scope, fn);
}

/** Whether a lesson's student context would put anything about the child in a prompt. */
export const carriesLearner = (ctx: StudentGenerationContext | null | undefined): boolean =>
  !!ctx && (ctx.available || !!ctx.studentProfile || !!ctx.activeMisconceptions?.length);

/** Item config fields that hold something learned about a child. */
const LEARNER_FIELDS = ['remediationFocus', 'learningObservations', 'learnerNotes'] as const;
export const itemCarriesLearner = (item: { config?: Record<string, unknown> } | null | undefined): boolean =>
  LEARNER_FIELDS.some(k => {
    const v = item?.config?.[k];
    return Array.isArray(v) ? v.length > 0 : !!v;
  });

/** `/api/lumina` actions whose prompt is built only from a topic, a grade or authored text. Every other action (judges,
 *  handwriting, audio, notes, the child's own questions) stays `learner`. */
const CONTENT_ACTIONS = new Set([
  'generateItemDetail', 'generateConceptImage', 'generateComponentContent', 'generateExhibitManifest',
  'generateExhibitManifestWithObjectives', 'buildCompleteExhibitFromManifest', 'generateIntroBriefing', 'generateCuratorBrief',
  'generateKnowledgeCheckProblems', 'generateScratchPadProblem', 'generateAnnotatedExample',
  'generatePracticeProblem', 'generateDistributionExplorer', 'generateSpeciesImage', 'generateMachineImage', 'generateMediaImage',
]);

/** The scope of one `/api/lumina` request. `child` is the child-who-is-playing header: with it set, text the page sends back
 *  may come from a lesson written for that child, so only a lesson build with a clean stamp is `content`. */
export function requestScope(action: unknown, params: Record<string, any> | null | undefined, child: string | null): DataScope {
  if (typeof action !== 'string' || !CONTENT_ACTIONS.has(action)) return 'learner';
  if (action === 'buildCompleteExhibitFromManifest') return manifestScope(params?.manifest);
  if (child || params?.persona || params?.sessionHandoff || itemCarriesLearner(params as { config?: Record<string, unknown> })) return 'learner';
  return 'content';
}

/** `learnerFree` is stamped by the server on a manifest written with nothing about a child; a manifest without it is `learner`. */
export const manifestScope = (manifest: { learnerFree?: unknown } | null | undefined): DataScope =>
  manifest?.learnerFree === true ? 'content' : 'learner';
