'use client';

/**
 * Carries the live lesson's voice into a canvas feed (`service/agent-kit/canvas/canvasVoice.ts`): the mic level as
 * loudness, and the learner's transcript as heard words. A component of its own, so the transcript's updates re-render
 * only this, never the canvas host. Renders nothing; outside a live lesson it does nothing.
 */
import { useEffect, useRef } from 'react';
import { useOptionalLuminaAIContext } from '@/contexts/LuminaAIContext';
import { learnerUtterances, voiceLoudness, type voiceFeed } from '../../../../service/agent-kit/canvas/canvasVoice';

export const LessonVoiceBridge: React.FC<{ feed: ReturnType<typeof voiceFeed> }> = ({ feed }) => {
  const ctx = useOptionalLuminaAIContext();
  const subscribeMicLevel = ctx?.subscribeMicLevel;
  useEffect(() => {
    if (!subscribeMicLevel) return;
    // One console line per stretch of voice, so a real play shows the levels a child's soft and loud voices reach on
    // this mic (the canvas bands are soft 0.12 and loud 0.6 of this scale; `canvasVoice.ts`).
    let run: { start: number; last: number; peak: number; sum: number; n: number } | null = null;
    const report = () => {
      if (run && run.n > 3) console.info(`[canvas-voice] ${((run.last - run.start) / 1000).toFixed(1)}s of voice: average ${(run.sum / run.n).toFixed(2)}, peak ${run.peak.toFixed(2)} (soft from 0.12, loud from 0.60)`);
      run = null;
    };
    const off = subscribeMicLevel(rms => {
      const v = voiceLoudness(rms), now = Date.now();
      if (run && now - run.last > 600) report();
      if (v > 0) {
        run ??= { start: now, last: now, peak: 0, sum: 0, n: 0 };
        run.last = now; run.peak = Math.max(run.peak, v); run.sum += v; run.n += 1;
      }
      feed.level(v);
    });
    return () => { off(); report(); };
  }, [subscribeMicLevel, feed]);

  const conversation = ctx?.conversation;
  /** Messages before this index were there before the canvas opened, or were already passed on. */
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (!conversation) return;
    if (seen.current === null) { seen.current = conversation.length; return; }
    if (conversation.length < seen.current) seen.current = 0;
    for (const u of learnerUtterances(conversation, seen.current)) feed.heard(u);
    seen.current = conversation.length;
  }, [conversation, feed]);
  return null;
};
