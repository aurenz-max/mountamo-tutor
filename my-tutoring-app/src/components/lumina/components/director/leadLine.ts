/**
 * An activity that teaches aloud by itself (a deep dive's sections). Under the lesson director its lines take their turn with the
 * lesson's own. Sent straight to Pip, they cut into her answer to a child who had said "I don't know", and the activity took any
 * line of hers for its own and moved on (the weight lesson, 2026-12-29).
 */
import { useEffect, useRef } from 'react';
import { useTutorSayingOn } from '../../pip/WorkspacePip';

/** Says the line when its turn comes. Resolves once Pip has said it: false when the activity left the board first. */
type Speaker = (instanceId: string, line: string) => Promise<boolean>;
let speaker: Speaker | null = null;

/** The running session says its activities' lines. Returns the call that stops it, for an effect's cleanup. */
export function speakLeadLines(as: Speaker): () => void {
  speaker = as;
  return () => { if (speaker === as) speaker = null; };
}

/**
 * Pip says `line` for the part `id` of an activity, and `onSaid` runs `afterMs` later. With no session to say it, `hear` sends it, and
 * the line is over when her voice has started and stopped on this part (a lab or a muted tab never hears it: the part's Next stays).
 */
export function useLeadLine({ instanceId, id, line, hear, onSaid, afterMs }: {
  instanceId: string; id: string | null; line: string; hear: (line: string) => void; onSaid: (id: string) => void; afterMs: number;
}): void {
  const speaking = useTutorSayingOn(instanceId, id);
  const latest = useRef({ id, hear, onSaid }); latest.current = { id, hear, onSaid };
  const asked = useRef<string | null>(null), heard = useRef<string | null>(null), queued = useRef<string | null>(null);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  useEffect(() => {
    if (!id || asked.current === id) return;
    asked.current = id;
    heard.current = null;
    if (!speaker) { latest.current.hear(line); return; }
    queued.current = id;
    void speaker(instanceId, line).then(said => said && setTimeout(() => {
      if (live.current && latest.current.id === id) latest.current.onSaid(id);
    }, afterMs));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => {
    if (!id || queued.current === id) return;
    if (speaking) { heard.current = id; return; }
    if (heard.current !== id) return;
    const moveOn = setTimeout(() => latest.current.onSaid(id), afterMs);
    return () => clearTimeout(moveOn);
  }, [speaking, id, afterMs]);
}
