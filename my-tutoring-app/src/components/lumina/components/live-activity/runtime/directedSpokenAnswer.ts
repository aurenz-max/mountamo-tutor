/**
 * A spoken answer under the lesson director. Pip answers nothing on her own there, so the director writes her reply
 * (`/api/lumina/director` kind `spoken`) and she says it word for word. The item's own judge then reads that reply as it
 * reads the free tutor's (DialogueObserver → apply_tutor_verdict, USER RULING 2026-11-13): the boss path is unchanged.
 */
export interface DirectedSpokenAnswer { task: string; expectedAnswer?: string; heard: string }

export const DIRECTED_REPLY_TIMEOUT_MS = 12_000;
/** Said when the director has no reply: no verdict, so the item stays open and the child can answer again. */
export const DIRECTED_REPLY_FALLBACK = 'Can you say that one more time?';

export async function directedSpokenReply(answer: DirectedSpokenAnswer, signal: AbortSignal): Promise<string> {
  try {
    const res = await fetch('/api/lumina/director', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
      body: JSON.stringify({ kind: 'spoken', task: answer.task.slice(0, 1500), heard: answer.heard.slice(-2000),
        ...(answer.expectedAnswer !== undefined ? { expectedAnswer: answer.expectedAnswer.slice(0, 2000) } : {}) }) });
    const reply = res.ok ? await res.json() as { result?: { line?: unknown } | null } : null;
    const line = reply?.result?.line;
    return typeof line === 'string' && line.trim() ? line.trim() : DIRECTED_REPLY_FALLBACK;
  } catch { return DIRECTED_REPLY_FALLBACK; }
}
