'use client';

import type { GradeLevel } from '../components/GradeLevelSelector';
import React, { useCallback, useEffect, useState } from 'react';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';
import { EvaluationProvider, useEvaluationContext } from '../evaluation/contexts/EvaluationContext';
import { ExhibitProvider } from '../contexts/ExhibitContext';
import { LessonWorkspaceProvider } from '../components/live-activity/LessonWorkspace';
import { BetaTutorSession } from '../components/director/BetaTutorSession';
import { CuratorCompanion } from '../components/CuratorCompanion';
import { useExhibitSession } from '../hooks/useExhibitSession';
import { GameState, type ExhibitData, type ManifestItem, type OrderedComponent } from '../types';
import { StandInVoice } from './TutorSessionLab';
import { PretendChild } from './PretendChild';

/**
 * Dev-only lab for the beta tutor session: the real launch (`useExhibitSession.generate` with sessionShape 'tutor'),
 * the real tutor agent and lesson build, and a stand-in for Pip's voice (captions; nothing reaches the voice model).
 * `?topic=Counting%20to%2010` sets the topic.
 */
export default function BetaTutorLab() {
  const session = useExhibitSession();
  const [exhibit, setExhibit] = useState<ExhibitData | null>(null);
  useEffect(() => {
    const topic = new URLSearchParams(window.location.search).get('topic') || 'Counting from 5 to 10';
    void session.generate({ topic, gradeLevel: (new URLSearchParams(window.location.search).get('grade') || 'kindergarten') as GradeLevel, sessionShape: 'tutor' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (session.exhibit) setExhibit(session.exhibit); }, [session.exhibit]);
  // For lab drive scripts: the lesson as it grows.
  useEffect(() => { (window as unknown as { __betaExhibit?: ExhibitData | null }).__betaExhibit = exhibit; }, [exhibit]);
  const addPiece = useCallback((section: OrderedComponent, item: ManifestItem) => setExhibit(prev => prev && ({
    ...prev, orderedComponents: [...(prev.orderedComponents ?? []), section],
    manifest: prev.manifest ? { ...prev.manifest, layout: [...(prev.manifest.layout ?? []), item] } : prev.manifest,
  })), []);
  if (session.phase === GameState.ERROR) return <p className="p-8 text-rose-300">The lesson did not open.</p>;
  if (!exhibit?.introBriefing || !exhibit.tutorBeta) return <p className="p-8 text-slate-300" data-lab-status>{session.progress.message || 'Opening the lesson…'}</p>;
  return (
    <LuminaAIProvider>
      <EvaluationProvider sessionId="lab-beta" exhibitId={exhibit.topic} topic={exhibit.topic} gradeLevel="kindergarten" localOnly>
        <ExhibitProvider topic={exhibit.topic} objectives={exhibit.introBriefing.objectives || []} manifestItems={exhibit.manifest?.layout || []} sections={exhibit.orderedComponents}>
          <LessonWorkspaceProvider exhibit={exhibit} growing voice={StandInVoice}>
              <BetaTutorSession sections={exhibit.orderedComponents || []} topic={exhibit.topic} gradeLevel="kindergarten"
                subject={exhibit.manifest?.subject} brief={exhibit.introBriefing} objectives={exhibit.tutorBeta.objectives} plan={exhibit.tutorBeta.plan} onPiece={addPiece} />
              <FinishPiece />
              {/* For scripts/pretend-child.mjs: plays the lesson as a child would and logs what happened. */}
              <PretendChild sections={exhibit.orderedComponents || []} />
              {/* As in the lesson: she is drawn here when an activity has her in its own scene. */}
              <CuratorCompanion barOnly />
          </LessonWorkspaceProvider>
        </ExhibitProvider>
      </EvaluationProvider>
    </LuminaAIProvider>
  );
}

/** Lab only: finish the piece on the board as passed or missed, as its own evaluation would, to drive the tutor's decisions. */
function FinishPiece() {
  const evaluation = useEvaluationContext();
  const finish = (score: number) => {
    const shown = Array.from(document.querySelectorAll<HTMLElement>('[data-piece]')).find(e => !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true, opacityProperty: false }));
    const instanceId = shown?.dataset.piece;
    if (!instanceId || !evaluation) return;
    void evaluation.submitEvaluation({ instanceId, attemptId: `lab-${instanceId}-${Date.now()}`, primitiveType: 'ten-frame', success: score >= 80, score,
      completedAt: new Date().toISOString(), startedAt: new Date().toISOString(), durationMs: 1000, metrics: {} } as never);
  };
  return (
    <div className="fixed bottom-4 right-4 z-[70] flex gap-2 rounded-2xl border border-white/10 bg-slate-900/90 p-2 text-sm">
      <button type="button" data-lab-pass onClick={() => finish(100)} className="rounded-lg bg-emerald-500/20 px-3 py-1 text-emerald-100">Lab: pass piece</button>
      <button type="button" data-lab-miss onClick={() => finish(40)} className="rounded-lg bg-rose-500/20 px-3 py-1 text-rose-100">Lab: miss piece</button>
    </div>
  );
}
