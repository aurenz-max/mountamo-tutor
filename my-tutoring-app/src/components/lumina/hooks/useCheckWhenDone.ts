import { useEffect, useRef } from 'react';

/** How long a finished build that is right waits, with no further change, before it checks itself. */
export const CHECK_WHEN_DONE_HOLD_MS = 600;

/**
 * No needless Check button (PRINCIPLES.md 2): when the child's act finishes the task, the activity checks itself.
 *
 * - `finished`: the work is a whole answer (a choice tapped, every card placed, every slot filled).
 * - `judgeWrong`: the act IS the answer, right or wrong (one tapped choice), so it is checked at once. Without it only a
 *   right answer checks itself, after `CHECK_WHEN_DONE_HOLD_MS` with no further change; a wrong one waits, because a
 *   wrong try is never judged automatically, and the activity keeps a Check (or "I'm done") for the child to press.
 * - `closed`: the item cannot take an answer now (checked, revealed, blocked).
 *
 * Work the child has not changed since the item opened or reopened is never checked, so a reset, a retry or a spoken
 * answer that fills the work in does not check itself. `check` reads the work from the render that finished it.
 */
export function useCheckWhenDone({ work, finished, right = false, judgeWrong = false, closed, check, holdMs }: {
  work: unknown; finished: boolean; right?: boolean; judgeWrong?: boolean; closed: boolean; check: () => void; holdMs?: number;
}): void {
  const key = typeof work === 'string' ? work : JSON.stringify(work ?? null);
  const checkNow = useRef(check);
  checkNow.current = check;
  // The work as it stood when the item opened (or reopened after a check): not the child's act.
  const baseline = useRef<string | null>(key);
  useEffect(() => {
    if (closed) baseline.current = null;
    else if (baseline.current === null) baseline.current = key;
    // Only the open/closed edge moves the baseline; `key` is read as it stands then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closed]);
  useEffect(() => {
    if (closed || !finished || key === baseline.current || (!judgeWrong && !right)) return;
    const timer = setTimeout(() => { baseline.current = key; checkNow.current(); }, holdMs ?? (judgeWrong ? 0 : CHECK_WHEN_DONE_HOLD_MS));
    return () => clearTimeout(timer);
  }, [key, finished, right, judgeWrong, closed, holdMs]);
}
