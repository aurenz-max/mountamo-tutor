/**
 * How long the child waits for Pip, written into the session log so a Live run can be measured (`scripts/tutor-talk.mjs`):
 * `voice-on` whenever her sound starts, and `reaction` with the time from a tap to it. The limit is in DESIGN_PRINCIPLES.md D7.
 */
import { useEffect, useRef } from 'react';

/** A reply later than this answers something else. */
const LATE_MS = 12_000;
/** The tap an answer came from is this recent; a longer one was a drag or a set-up. */
const FROM_TAP_MS = 1500;

export function useReactionLog(playing: boolean, log: (event: string, fields: Record<string, unknown>) => void) {
  const latest = useRef(log); latest.current = log;
  const tappedAt = useRef(0), waiting = useRef(0);
  useEffect(() => {
    const press = () => { tappedAt.current = Date.now(); };
    window.addEventListener('pointerdown', press, true);
    return () => window.removeEventListener('pointerdown', press, true);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const from = waiting.current; waiting.current = 0;
    const ms = from ? Date.now() - from : null;
    latest.current('voice-on', {});
    if (ms !== null && ms < LATE_MS) latest.current('reaction', { ms });
  }, [playing]);
  return useRef({
    /** A press that Pip owes a reply: an answer the activity judged, or a part tapped. */
    owed: () => { const now = Date.now(); waiting.current = now - tappedAt.current < FROM_TAP_MS ? tappedAt.current : now; },
  }).current;
}
