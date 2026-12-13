'use client';

/**
 * Carries the live lesson's voice into a canvas feed (`service/agent-kit/canvas/canvasVoice.ts`): the mic level as
 * loudness, and the learner's transcript as heard words. A component of its own, so the transcript's updates re-render
 * only this, never the canvas host. Renders nothing; outside a live lesson it does nothing.
 */
import { useEffect, useRef } from 'react';
import { useOptionalLuminaAIContext } from '@/contexts/LuminaAIContext';
import { learnerUtterances, voiceLoudness, type voiceFeed } from '../../../../service/agent-kit/canvas/canvasVoice';
import { postObservation, type ItemScope } from '../../../../components/live-activity/runtime/observationContract';
import { abstainSpokenVoice, type SpokenVoiceDecision, type SpokenVoiceRequest } from '../../../../components/live-activity/runtime/spokenVoiceContract';
import { latestLearnerClip } from '../../../../utils/learnerClip';

const hearVoice = postObservation<SpokenVoiceRequest, SpokenVoiceDecision>('/api/lumina/observe-spoken-voice', abstainSpokenVoice);
/** The decisions read takes 0.5-2 s; a later one no longer answers the turn the child just took. */
const VOICE_TIMEOUT_MS = 6000;

/**
 * `hearing`: the page listens and the child may act. Only then does a finished turn's clip go to the decisions model
 * (`spoken_voice`), so a canvas that does not listen costs nothing. `scope` names the open item for the request.
 */
export const LessonVoiceBridge: React.FC<{ feed: ReturnType<typeof voiceFeed>; hearing?: boolean; scope?: ItemScope }> = ({ feed, hearing = false, scope }) => {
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
    for (const u of learnerUtterances(conversation, seen.current)) {
      feed.heard(u);
      if (u.done && !judged.current.has(u.stream)) { judged.current.add(u.stream); judgeVoice(u.stream); }
    }
    seen.current = conversation.length;
  }, [conversation, feed]);

  // How the child used their voice on the turn that just finished: the decisions model hears the turn's clip.
  const judged = useRef(new Set<number>());
  const live = useRef({ hearing, scope });
  live.current = { hearing, scope };
  const judgeVoice = (stream: number) => {
    const { hearing: on, scope: at } = live.current;
    if (!on || !at) return;
    const clip = latestLearnerClip();
    if (!clip) { console.info('[canvas-voice] no clip of this turn was captured; the decisions read is skipped'); return; }
    const abort = new AbortController(), timer = setTimeout(() => abort.abort(), VOICE_TIMEOUT_MS);
    void hearVoice({ scope: at, audioBase64: clip.base64 }, abort.signal)
      .catch(() => abstainSpokenVoice(abort.signal.aborted ? 'timeout' : 'unavailable'))
      .then(d => {
        console.info(`[canvas-voice] turn ${stream}, ${(clip.ms / 1000).toFixed(1)} s clip: heard ${d.reading ?? 'nothing'}`
          + `${d.p != null ? ` (${d.p.toFixed(2)})` : ''}${d.voice ? '' : `, not settled: ${d.reason}`}`);
        // Only a turn still on the same item, while the page still listens.
        if (d.voice && live.current.hearing && live.current.scope?.itemId === at.itemId) feed.voiceHeard({ voice: d.voice, p: d.p ?? 1 });
      })
      .finally(() => clearTimeout(timer));
  };
  return null;
};
