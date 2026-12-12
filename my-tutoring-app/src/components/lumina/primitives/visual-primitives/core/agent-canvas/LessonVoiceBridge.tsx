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
  useEffect(() => subscribeMicLevel?.(rms => feed.level(voiceLoudness(rms))), [subscribeMicLevel, feed]);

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
