/**
 * Evidence about a named misconception from a canvas problem built to test it (USER 2026-12-11).
 *
 * A problem with a `missId` (`service/misconceptions`) was played by its author through the wrong build that idea
 * produces, and the gate kept the scene that build ends in (`missScene`). So code alone can read a child's Check:
 *   - wrong, and the scene is that same scene  -> the child showed the idea ('shown')
 *   - right on the first Check, with no help   -> evidence the child does not hold it ('passed')
 * Any other wrong build says nothing about the idea. No model call; the backend stores the id without reading it.
 */
import { MISCONCEPTIONS } from '../../../../service/misconceptions/registry';

export type NamedEvidence = 'shown' | 'passed';

/** JSON with object keys in order, so two scenes holding the same facts compare equal. */
const stable = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(stable).join(',')}]`
    : v && typeof v === 'object' ? `{${Object.keys(v as object).sort().map(k => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}`
    : JSON.stringify(v ?? null);

export function namedEvidence(
  problem: { missId?: string; missScene?: unknown },
  check: { correct: boolean; scene: unknown; earlierTries: number; helped: boolean },
): NamedEvidence | null {
  if (!problem.missId) return null;
  if (check.correct) return check.earlierTries === 0 && !check.helped ? 'passed' : null;
  return problem.missScene != null && stable(check.scene) === stable(problem.missScene) ? 'shown' : null;
}

/** Fire and forget: a dropped write costs one piece of evidence, never the child's Check. */
export function reportNamedEvidence(event: NamedEvidence, at: { missId: string; source: string; subskillId?: string }): void {
  const idea = MISCONCEPTIONS.get(at.missId)?.idea;
  // Loaded on use: the auth client starts Firebase, which the host's own tests do not have.
  void import('@/lib/authApiClient').then(({ authApi }) => authApi.post('/api/student-profile/misconceptions/named', {
    misconception_id: at.missId, event, source: at.source, primitive_type: 'agent-canvas',
    ...(idea ? { misconception_text: idea } : {}), ...(at.subskillId ? { subskill_id: at.subskillId } : {}),
  })).catch(() => {});
}
