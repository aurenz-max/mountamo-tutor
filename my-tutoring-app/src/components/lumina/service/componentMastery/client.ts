/**
 * The submit paths' call to `/api/lumina/component-evidence` (`contract.ts`): a session's tallies in, evidence rows
 * out. Client-safe. Best-effort: with no tallies, a slow route or an error, the submission goes without them.
 */
import type { ComponentEvidence, ComponentTally } from './contract';

/** Long enough for a dev server that compiles the route first: 4 seconds lost a test run's letters (2026-12-22). */
export const EVIDENCE_WAIT_MS = 20_000;

export async function componentEvidenceFor(tallies: ComponentTally[] | undefined): Promise<ComponentEvidence[]> {
  if (!tallies?.length) return [];
  const abort = new AbortController(), timer = setTimeout(() => abort.abort(), EVIDENCE_WAIT_MS);
  try {
    const response = await fetch('/api/lumina/component-evidence', { method: 'POST', signal: abort.signal,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tallies }) });
    const body = response.ok ? await response.json() : null;
    return Array.isArray(body?.evidence) ? body.evidence : [];
  } catch {
    return [];
  } finally { clearTimeout(timer); }
}
