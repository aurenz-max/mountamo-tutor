/**
 * Whether the live tutor and the answer checks are off for this account. A server that may not send a child's voice or
 * answers to OpenAI refuses both (`aiProvider/router.ts`, `ai_provider.py`). The child is then told in one line, can go on
 * without a score, and is never told an answer is wrong because nobody could check it. No React here: the server reads the
 * words too. `useHelpOff.ts` is the hook.
 */

/** The WebSocket close code of a refused tutor. Same value as `LIVE_NOT_ALLOWED_CODE` in backend `ai_provider.py`. */
export const TUTOR_NOT_ALLOWED_CODE = 4030;
/** The close code of a sign-in the server won't take. Same value as `LIVE_SIGN_IN_CODE` in backend `ai_provider.py`. */
export const TUTOR_SIGN_IN_CODE = 4001;
/** The `code` a refused request carries in its 403 body. */
export const CHECK_NOT_ALLOWED = 'learner_data_not_allowed';

export const TUTOR_OFF_LINE = 'Your talking tutor isn’t ready yet. You can still play and learn!';
/** After a wrong tap, where the tutor's spoken hint is otherwise the only thing that says so. */
export const TRY_AGAIN_LINE = 'Try again!';
export const CHECK_OFF_LINE = 'We can’t check this one yet. You can go on!';

/** `tutor`: off, and trying again can't help. `lost`: the tutor's connection ended, and waking Pip may bring it back. Touch
 *  activities go on either way. `checks`: answer checks are off. */
export interface HelpOff { tutor: boolean; lost: boolean; checks: boolean }
export const HELP_ON: HelpOff = { tutor: false, lost: false, checks: false };
let state = HELP_ON;
const listeners = new Set<() => void>();

export function setHelpOff(next: Partial<HelpOff>): void {
  const merged = { ...state, ...next };
  if (merged.tutor === state.tutor && merged.lost === state.lost && merged.checks === state.checks) return;
  state = merged;
  listeners.forEach(l => l());
}
export const helpOff = (): HelpOff => state;
/** Whether a section may wait for a tutor or a check that will not come, so the child gets a way past it. */
export const mayNotFinish = (help: HelpOff): boolean => help.tutor || help.lost || help.checks;
export const subscribeHelpOff = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** The longest any answer check may hold the child. A caller's own signal wins when it gives one. */
export const CHECK_TIMEOUT_MS = 20_000;

/** POST an answer check to `/api/lumina`. A refusal is remembered, so the screen can say so and let the child go on.
 *  A check that has not answered in `CHECK_TIMEOUT_MS` is aborted (it throws, as a network failure does), so a slow judge
 *  never holds the lesson (PRINCIPLES.md 3). */
export async function checkFetch(init: RequestInit): Promise<Response> {
  const response = await fetch('/api/lumina', { ...init, signal: init.signal ?? AbortSignal.timeout(CHECK_TIMEOUT_MS) });
  if (response.status === 403) {
    const body = await response.clone().json().catch(() => null) as { code?: string } | null;
    if (body?.code === CHECK_NOT_ALLOWED) setHelpOff({ checks: true });
  } else if (response.ok) setHelpOff({ checks: false });
  return response;
}

/** What to say when a check gave no verdict: the off line after a refusal, else the caller's "try again". */
export const checkNotice = (tryAgain: string): string => state.checks ? CHECK_OFF_LINE : tryAgain;
