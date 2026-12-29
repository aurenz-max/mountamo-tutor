/**
 * Every question to the lesson director (the tutor agent) goes through here: the lesson's pieces, Pip's lines, stay-or-go,
 * what comes next, a child's words, prepared lines for a task, notes from an activity, replies to spoken answers. When a
 * session is running it logs what the agent was shown and what it answered (`asked` and `answered`, one `ask` id per attempt),
 * so a lesson can be read with what the agent knew beside what Pip said (scripts/lesson-timeline.mjs).
 *
 * The log goes to the session's own lesson log only (the tutor socket's `director_event`, written to the local session
 * ledger and never to the model). The requests hold the child's words: send them nowhere else.
 */

export type DirectorLog = (event: string, fields: Record<string, unknown>) => void;

let sink: DirectorLog | null = null;
let asks = 0;

/** The running session's log. Returns the call that stops it, for an effect's cleanup. */
export function logDirectorAsks(to: DirectorLog): () => void {
  sink = to;
  return () => { if (sink === to) sink = null; };
}

/**
 * A request or reply as the lesson log keeps it: long text and long lists cut, so one record stays well under the backend's
 * 12,000-character limit for a logged step.
 */
export function forTheLog(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return value.length > 600 ? `${value.slice(0, 600)}…` : value;
  if (Array.isArray(value)) return value.slice(-24).map(v => forTheLog(v, depth + 1));
  if (value && typeof value === 'object') {
    if (depth > 5) return '…';
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, forTheLog(v, depth + 1)]));
  }
  return value;
}

/** Posts one request to /api/lumina/director. The reply's JSON, or null when it failed. Never throws, except an abort. */
export async function askDirector<T>(body: { kind: string } & Record<string, unknown>, signal?: AbortSignal): Promise<T | null> {
  const ask = ++asks, log = sink, t0 = Date.now();
  log?.('asked', { ask, kind: body.kind, shown: forTheLog(body) });
  let reply: T | null = null, failed: string | null = null;
  try {
    const res = await fetch('/api/lumina/director', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
    if (res.ok) reply = await res.json() as T; else failed = `HTTP ${res.status}`;
  } catch (e) {
    failed = e instanceof Error ? e.name : 'error';
    if (signal?.aborted) { log?.('answered', { ask, kind: body.kind, reply: null, failed: 'aborted', ms: Date.now() - t0 }); throw e; }
  }
  log?.('answered', { ask, kind: body.kind, reply: forTheLog(reply), ...(failed ? { failed } : {}), ms: Date.now() - t0 });
  return reply;
}
