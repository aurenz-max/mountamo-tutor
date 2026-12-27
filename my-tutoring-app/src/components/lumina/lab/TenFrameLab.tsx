'use client';
import { useState } from 'react';
import TenFrame, { type TenFrameChallenge, type TenFrameData } from '@/components/lumina/primitives/visual-primitives/math/TenFrame';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';
import { LiveLessonRuntime } from '@/components/lumina/components/live-activity/runtime/LiveLessonRuntime';
import { LiveRuntimeContext, useRuntimeSnapshot } from '@/components/lumina/components/live-activity/runtime/LiveRuntimeContext';
import { LiveRuntimeSurface } from '@/components/lumina/components/live-activity/runtime/LiveRuntimeSurface';

const ch = (id: string, type: TenFrameChallenge['type'], targetCount: number, extra: Partial<TenFrameChallenge> = {}): TenFrameChallenge =>
  ({ id, type, targetCount, instruction: '', hint: 'Count them one at a time.', narration: '', ...extra });

/**
 * Try the ten frame's scenes and Pip's tries without a lesson (USER 2026-12-27): /lumina/lab/ten-frame?scene=eggs.
 * No tutor: the frame checks each build itself after the child stops; Next and Try again are on the frame.
 */
export default function TenFrameLab() {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const scene = params.get('scene') ?? 'eggs';
  const [runtime] = useState(() => new LiveLessonRuntime('ten-frame-lab', { maxSupportLevel: 3, allowAnswerExposure: true, allowSupportArtifacts: true }));
  const data: TenFrameData = {
    instanceId: 'lab', title: 'Ten frame', gradeBand: 'K', mode: 'single', scene: scene === 'none' ? undefined : scene, askHow: params.get('how') !== 'off',
    counters: { count: 0, color: 'red', positions: [] },
    challenges: [ch('b1', 'build', 4), ch('b2', 'build', 6), ch('b3', 'build', 7, { pipStart: 5 }), ch('b4', 'build', 3), ch('b5', 'build', 5, { pipStart: 7 })],
  };
  return <div className="py-8"><LuminaAIProvider><LiveRuntimeContext.Provider value={runtime}>
    <LiveRuntimeSurface runtime={runtime}><TenFrame data={data} runtimePlanItemId="lab-frame" runtimeEvalMode="build" /></LiveRuntimeSurface>
    <TutorButtons runtime={runtime} />
  </LiveRuntimeContext.Provider></LuminaAIProvider></div>;
}

/** The tutor's moves (next item, try again), as buttons, since no tutor is here. The ask it would say is shown above. */
function TutorButtons({ runtime }: { runtime: LiveLessonRuntime }) {
  const state = useRuntimeSnapshot(runtime);
  const moves = state.affordances.filter(a => ['advance', 'retry'].includes((a.action as { operation?: string }).operation ?? a.action.type));
  return <div className="mx-auto mt-4 max-w-3xl space-y-3 text-slate-200">
    <p data-lab="ask" className="text-lg">Tutor says: {state.task?.task}</p>
    <div className="flex gap-3">{moves.map(a => <button key={JSON.stringify(a.action)} className="rounded border border-white/20 px-3 py-2"
      onClick={() => runtime.dispatch({ sessionEpoch: state.sessionEpoch, commandId: crypto.randomUUID(), instanceId: state.instanceId,
        itemId: state.task?.itemId, expectedRevision: state.revision, action: a.action })}>{((a.action as { operation?: string }).operation ?? a.action.type) === "advance" ? "Next" : "Try again"}</button>)}</div>
  </div>;
}
