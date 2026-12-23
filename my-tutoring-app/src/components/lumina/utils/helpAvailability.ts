/**
 * Whether the live tutor and the answer checks are off for this account. A server that may not send a child's voice or
 * answers to OpenAI refuses both (`aiProvider/router.ts`, `ai_provider.py`). The child is then told in one line, can go on
 * without a score, and is never told an answer is wrong because nobody could check it. No React here: the server reads the
 * words too. `useHelpOff.ts` is the hook.
 */

/** The WebSocket close code of a refused tutor. Same value as `LIVE_NOT_ALLOWED_CODE` in backend `ai_provider.py`. */
export const TUTOR_NOT_ALLOWED_CODE = 4030;
/** The `code` a refused request carries in its 403 body. */
export const CHECK_NOT_ALLOWED = 'learner_data_not_allowed';

export const TUTOR_OFF_LINE = 'Your talking tutor isn’t ready yet. You can still play and learn!';
export const CHECK_OFF_LINE = 'We can’t check this one yet. You can go on!';

export interface HelpOff { tutor: boolean; checks: boolean }
export const HELP_ON: HelpOff = { tutor: false, checks: false };
let state = HELP_ON;
const listeners = new Set<() => void>();

export function setHelpOff(next: Partial<HelpOff>): void {
  const merged = { ...state, ...next };
  if (merged.tutor === state.tutor && merged.checks === state.checks) return;
  state = merged;
  listeners.forEach(l => l());
}
export const helpOff = (): HelpOff => state;
export const subscribeHelpOff = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** POST an answer check to `/api/lumina`. A refusal is remembered, so the screen can say so and let the child go on. */
export async function checkFetch(init: RequestInit): Promise<Response> {
  const response = await fetch('/api/lumina', init);
  if (response.status === 403) {
    const body = await response.clone().json().catch(() => null) as { code?: string } | null;
    if (body?.code === CHECK_NOT_ALLOWED) setHelpOff({ checks: true });
  } else if (response.ok) setHelpOff({ checks: false });
  return response;
}

/** What to say when a check gave no verdict: the off line after a refusal, else the caller's "try again". */
export const checkNotice = (tryAgain: string): string => state.checks ? CHECK_OFF_LINE : tryAgain;
