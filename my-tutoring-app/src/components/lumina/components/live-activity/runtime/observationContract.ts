/**
 * What every observation kind shares on the wire: the item an observation is scoped
 * to, and the bounds a request or a model answer is rechecked against. Client-safe —
 * the routes, the client observers and the server kinds all import it.
 */
import { setHelpOff } from '../../../utils/helpAvailability';
import type { RuntimeSnapshot } from './contract';

export interface ItemScope { sessionEpoch: string; instanceId: string; itemId: string }

/** ONE spelling of an item's identity. The tracker, the transport and both observers
 *  compare these strings, so a second template would drop observations silently. */
export const itemScopeKey = (scope: { sessionEpoch: string; instanceId?: string | null; itemId?: string }) =>
  `${scope.sessionEpoch}/${scope.instanceId}/${scope.itemId}`;
export const snapshotScopeKey = (state: RuntimeSnapshot) =>
  itemScopeKey({ sessionEpoch: state.sessionEpoch, instanceId: state.instanceId, itemId: state.task?.itemId });
/** Is the runtime still on the item this observation was made about? */
export const sameItemScope = (state: RuntimeSnapshot, scope: ItemScope) => state.sessionEpoch === scope.sessionEpoch
  && state.instanceId === scope.instanceId && state.task?.itemId === scope.itemId;

/** A model's observation must not outlive the turn it was about. */
export const OBSERVATION_TIMEOUT_MS = 4000;
/** The one re-ask of a timed-out tutor-reply reading waits longer. A reading that never answered in 4 s is most often a
 *  route that did not answer at all (a dev server recompiling or a busy machine), not a slow model: the server cuts the
 *  model at 3 s and answers with its own timing. 2026-12-13 knowledge-check: "big wheel" was praised and both 4 s
 *  readings of each reply timed out with no answer from the route, so a right answer was never credited. */
export const OBSERVATION_RETRY_TIMEOUT_MS = 15000;

/** The client half of an observation route. A refused or failed request abstains. */
export const postObservation = <Request, Decision>(path: string, abstain: (reason: string) => Decision) =>
  async (request: Request, signal: AbortSignal): Promise<Decision> => {
    const response = await fetch(path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request), signal,
    });
    if (!response.ok) return abstain('unavailable');
    const decision = await response.json();
    // No reader is set up for this server, so a spoken answer gets no verdict: the lesson lets the child go on.
    if (decision?.reason === 'not_configured') setHelpOff({ checks: true });
    return decision;
  };

/** The observation routes a lesson reads. */
const OBSERVATION_ROUTES = ['/api/lumina/observe-dialogue', '/api/lumina/observe-learner', '/api/lumina/observe-spoken-miss', '/api/lumina/observe-spoken-way'];
let warmed = false;
/** Touch each route once per page with an invalid body (answered 400, no model call), so the first real reading of
 *  a session does not wait on the route loading. 2026-10-13 pulse check: the first reading timed out at 4 s; every
 *  later one took 130-300 ms. */
export function warmObservationRoutes() {
  // Not under test: a mocked fetch would count the warm-up as a lesson request.
  if (warmed || typeof fetch !== 'function' || process.env.NODE_ENV === 'test') return;
  warmed = true;
  for (const path of OBSERVATION_ROUTES)
    void Promise.resolve().then(() => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).catch(() => {});
}

export const probability = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
export const boundedText = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
export const validItemScope = (v: any): v is ItemScope =>
  !!v && ['sessionEpoch', 'instanceId', 'itemId'].every(k => boundedText(v[k], 200) && !!v[k]);

/** The exact model input and answers, kept inspectable on every decision. */
export interface ObservationAssessment { state?: unknown; questions: unknown; answers: unknown }
