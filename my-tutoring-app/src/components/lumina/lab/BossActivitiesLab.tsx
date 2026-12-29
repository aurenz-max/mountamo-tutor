'use client';
/**
 * Boss activities in a lesson's shared workspace, with a stand-in voice and the runtime's state printed:
 * /lumina/lab/boss-activities?which=comparison-panel, ?which=concept-card-grid or ?which=deep-dive (a pre-reader's walk on the
 * excavator and the backhoe; their saved payloads), ?which=deep-dive-reader (a grade 2 deep dive on library drawings: Pip
 * says each section's line and the lesson moves on when she stops), ?which=wonder-walk (which-one stops on library drawings).
 * ?which=part-cards (also reader-part-cards, animal-part-cards): concept cards about the parts of a thing we have drawn.
 * ?which=part-sorting, part-comparison, part-groups or part-question: labels such as "Bucket" in a lesson about excavators.
 * ?which=board: the board changing in place, as the beta tutor moves it: the waiting board's excavator, then the
 * picture card, then the comparison (the "Next board" button stands in for the tutor's move).
 * ?payload=<name>: any saved payload of the journey sweep (testing/w1-payloads/<name>.json), with the pretend child's
 * hooks, so scripts/pretend-child.mjs can check for free that a child can play it and that its wrong tries count.
 */
import React, { useEffect, useState, useSyncExternalStore } from 'react';
import compare from '../components/live-activity/runtime/testing/w1-payloads/comparison-panel.compare.json';
import cards from '../components/live-activity/runtime/testing/w1-payloads/concept-card-grid.which_card.json';
import partCards from './partCards.json';
import partNames from './partNames.json';
import { LuminaAIProvider, useLuminaAIContext } from '@/contexts/LuminaAIContext';
import { EvaluationProvider } from '../evaluation/contexts/EvaluationContext';
import { ExhibitProvider } from '../contexts/ExhibitContext';
import { LessonWorkspaceProvider, useLessonWorkspace } from '../components/live-activity/LessonWorkspace';
import { OrderedSection } from '../components/ManifestOrderRenderer';
import type { ExhibitData } from '../types';
import { StandInVoice } from './TutorSessionLab';
import walk from '../components/live-activity/runtime/testing/w1-payloads/deep-dive.walk.json';
import reader from '../components/live-activity/runtime/testing/w1-payloads/deep-dive.reader.json';
import whichOne from '../components/live-activity/runtime/testing/w1-payloads/wonder-walk.which-one.json';
import pictureCard from '../components/live-activity/runtime/testing/w1-payloads/picture-card.find_part.json';
import { BoardLayers } from '../components/director/BoardLayers';
import { WaitingBoard } from '../components/director/WaitingBoard';
import { PretendChild } from './PretendChild';

const conceptCards = (list: unknown[]) => ({ componentId: 'concept-card-grid', p: { data: { cards: list }, evalMode: 'which_card' } });
/** Activities of a lesson about excavators whose labels say only "Bucket" or "Cab". */
const partNamed = (it: { componentId: string; evalMode: string; data: object }) => ({ componentId: it.componentId, p: it, topic: 'Excavators' });
/** The section in front of the child, as the tutor session tells the voice (TutorSession switchPrimitive). */
function Focused({ instanceId }: { instanceId: string }) {
  const { switchPrimitive } = useLuminaAIContext();
  useEffect(() => { switchPrimitive({ instance_id: instanceId } as never); }, [switchPrimitive, instanceId]);
  return null;
}

const SHOWN = {
  'comparison-panel': { componentId: 'comparison-panel', p: compare },
  'concept-card-grid': { componentId: 'concept-card-grid', p: cards },
  'deep-dive': { componentId: 'deep-dive', p: walk },
  'deep-dive-reader': { componentId: 'deep-dive', p: reader },
  'wonder-walk': { componentId: 'wonder-walk', p: whichOne },
  'part-cards': conceptCards(partCards.cards),
  'reader-part-cards': conceptCards(partCards.readerCards),
  'animal-part-cards': conceptCards(partCards.animalCards),
  'part-sorting': partNamed(partNames.sorting),
  'part-comparison': partNamed(partNames.comparison),
  'part-groups': partNamed(partNames.groups),
  'part-question': partNamed(partNames.question),
} as const;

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

const BOARD = [
  { componentId: 'picture-card', p: pictureCard },
  { componentId: 'comparison-panel', p: compare },
] as const;

/** The board as the beta shows it: one layer at a time, moved on by the button. */
function BoardSteps({ sections }: { sections: Array<{ instanceId: string }> }) {
  const host = useLessonWorkspace();
  const [step, setStep] = useState(0);
  const current = step === 0 ? 'waiting' : sections[step - 1]?.instanceId ?? 'waiting';
  useEffect(() => { host?.focus(step === 0 ? null : current); }, [host, step, current]);
  return (
    <div className="mx-auto max-w-6xl p-6">
      <button type="button" data-lab-next className="mb-3 rounded-full border border-cyan-300/50 px-4 py-2 text-cyan-100" onClick={() => setStep(s => (s + 1) % (sections.length + 1))}>Next board</button>
      <div className="relative min-h-[70vh] overflow-hidden rounded-3xl border border-white/10 bg-slate-950/40 p-4">
        <BoardLayers current={current} layers={[
          { key: 'waiting', node: <WaitingBoard board={{ show: 'parts', thing: 'excavator', parts: [] }} about={null} onTap={() => {}} /> },
          ...sections.map((section, i) => ({ key: section.instanceId, keep: true, node: <OrderedSection item={section as never} index={i} hideChrome /> })),
        ]} />
      </div>
    </div>
  );
}

export default function BossActivitiesLab() {
  const [which, setWhich] = useState<keyof typeof SHOWN | 'board' | 'payload' | null>(null);
  const [saved, setSaved] = useState<{ componentId: string; p: { data: object; evalMode: string } } | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const payload = q.get('payload');
    if (!payload) { setWhich((q.get('which') as keyof typeof SHOWN) || 'comparison-panel'); return; }
    fetch(`/api/lumina/lab/payload?name=${encodeURIComponent(payload)}`).then(r => r.json()).then(r => {
      if (r.primitiveId) { setSaved({ componentId: r.primitiveId, p: { data: r.data, evalMode: r.evalMode } }); setWhich('payload'); }
    });
  }, []);
  if (!which || (which === 'payload' && !saved)) return null;
  const parts = which === 'board' ? BOARD : which === 'payload' ? [saved!] : [SHOWN[which]];
  const all = parts.map(({ componentId, p }) => ({ componentId, instanceId: `lab-${componentId}`, title: componentId, objectiveIds: ['obj1'], data: { ...p.data, instanceId: `lab-${componentId}` } }));
  const section = all[0], shown = which === 'board' || which === 'payload' ? null : SHOWN[which], topic = shown && 'topic' in shown ? shown.topic : undefined;
  const exhibit = { topic: 'Lab', orderedComponents: all, manifest: { layout: parts.map(({ componentId, p }) => ({ componentId, instanceId: `lab-${componentId}`, config: { targetEvalMode: p.evalMode } })) } } as unknown as ExhibitData;
  return (
    <LuminaAIProvider>
      <EvaluationProvider sessionId="lab" exhibitId="lab" topic="Lab" gradeLevel="kindergarten" localOnly>
        <ExhibitProvider topic={topic} objectives={[]} manifestItems={exhibit.manifest!.layout as never} sections={exhibit.orderedComponents}>
          <LessonWorkspaceProvider exhibit={exhibit}>
            <StandInVoice>
              {which === 'board' ? <BoardSteps sections={all} />
                : <div className="mx-auto max-w-5xl p-6"><Focused instanceId={section.instanceId} /><OrderedSection item={section as never} index={0} hideChrome /></div>}
              <RuntimeState />
              <PretendChild sections={all} />
            </StandInVoice>
          </LessonWorkspaceProvider>
        </ExhibitProvider>
      </EvaluationProvider>
    </LuminaAIProvider>
  );
}
