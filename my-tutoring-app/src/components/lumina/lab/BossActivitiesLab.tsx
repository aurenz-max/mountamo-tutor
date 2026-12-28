'use client';
/**
 * Boss activities in a lesson's shared workspace, with a stand-in voice and the runtime's state printed:
 * /lumina/lab/boss-activities?which=comparison-panel or ?which=concept-card-grid (their saved payloads).
 */
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import compare from '../components/live-activity/runtime/testing/w1-payloads/comparison-panel.compare.json';
import cards from '../components/live-activity/runtime/testing/w1-payloads/concept-card-grid.which_card.json';
import { LuminaAIProvider } from '@/contexts/LuminaAIContext';
import { EvaluationProvider } from '../evaluation/contexts/EvaluationContext';
import { ExhibitProvider } from '../contexts/ExhibitContext';
import { LessonWorkspaceProvider, useLessonWorkspace } from '../components/live-activity/LessonWorkspace';
import { OrderedSection } from '../components/ManifestOrderRenderer';
import type { ExhibitData } from '../types';
import { StandInVoice } from './TutorSessionLab';

const PAYLOADS = { 'comparison-panel': compare, 'concept-card-grid': cards } as const;

function RuntimeState() {
  const host = useLessonWorkspace();
  const snap = useSyncExternalStore(host?.runtime.subscribe ?? (() => () => {}), () => host?.runtime.getSnapshot() ?? null, () => null);
  const t = snap?.task;
  return (
    <pre className="fixed right-4 top-4 z-[70] max-w-sm whitespace-pre-wrap rounded-xl bg-slate-900/90 p-3 text-xs text-slate-300" data-lab-runtime
      data-item={t?.itemId ?? ''} data-phase={t?.phase ?? ''} data-attempts={t?.workspace?.attempts.length ?? 0} data-status={snap?.status ?? ''}>
      {JSON.stringify({ status: snap?.status, item: t?.itemId, phase: t?.phase, task: t?.task, attempts: t?.workspace?.attempts.map(a => [a.response, a.correct, a.miss]),
        expectedAnswer: t?.workspace?.expectedAnswer ?? null, affordances: snap?.affordances.map(a => a.action.type) }, null, 1)}
    </pre>
  );
}

export default function BossActivitiesLab() {
  const [which, setWhich] = useState<keyof typeof PAYLOADS | null>(null);
  useEffect(() => { setWhich((new URLSearchParams(window.location.search).get('which') as keyof typeof PAYLOADS) || 'comparison-panel'); }, []);
  if (!which) return null;
  const p = PAYLOADS[which];
  const section = { componentId: which, instanceId: `lab-${which}`, title: which, objectiveIds: ['obj1'], data: { ...p.data, instanceId: `lab-${which}` } };
  const exhibit = { topic: 'Lab', orderedComponents: [section], manifest: { layout: [{ componentId: which, instanceId: section.instanceId, config: { targetEvalMode: p.evalMode } }] } } as unknown as ExhibitData;
  return (
    <LuminaAIProvider>
      <EvaluationProvider sessionId="lab" exhibitId="lab" topic="Lab" gradeLevel="kindergarten" localOnly>
        <ExhibitProvider objectives={[]} manifestItems={exhibit.manifest!.layout as never} sections={exhibit.orderedComponents}>
          <LessonWorkspaceProvider exhibit={exhibit}>
            <StandInVoice>
              <div className="mx-auto max-w-5xl p-6"><OrderedSection item={section as never} index={0} hideChrome /></div>
              <RuntimeState />
            </StandInVoice>
          </LessonWorkspaceProvider>
        </ExhibitProvider>
      </EvaluationProvider>
    </LuminaAIProvider>
  );
}
